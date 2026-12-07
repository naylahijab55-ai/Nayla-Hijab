import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_VALUE,
  getAdminContext,
  getServiceClient,
} from "@/lib/adminServer";
import {
  hashAdminPassword,
  isLegacyAdminPassword,
  verifyAdminPassword,
} from "@/lib/adminCredentials";

type AdminCredentialRow = {
  username: string;
  email: string;
  password_hash: string | null;
  avatar_url: string | null;
};

type AdminDatabase = NonNullable<ReturnType<typeof getServiceClient>>;

class AdminAuthError extends Error {
  constructor(
    message: string,
    readonly status: number = 500,
    readonly code?: string,
  ) {
    super(message);
  }
}

function permissionMessage() {
  return "Izin database admin belum dikonfigurasi. Jalankan migration perbaikan autentikasi di Supabase.";
}

async function getAdminCredentials(): Promise<AdminCredentialRow> {
  const db = getServiceClient();
  if (!db) {
    throw new AdminAuthError("Supabase admin belum dikonfigurasi.");
  }

  const { data, error } = await db
    .from("admin_settings")
    .select("username, email, password_hash, avatar_url")
    .eq("id", 1)
    .single();

  if (error) {
    throw new AdminAuthError(
      error.code === "42501" ? permissionMessage() : "Gagal membaca kredensial admin.",
      503,
      error.code,
    );
  }

  if (!data) {
    throw new AdminAuthError("Data akun admin belum tersedia di database.", 503);
  }

  return data as AdminCredentialRow;
}

async function savePasswordHash(db: AdminDatabase, passwordHash: string) {
  const { error } = await db
    .from("admin_settings")
    .update({ password_hash: passwordHash })
    .eq("id", 1);

  if (error) {
    throw new AdminAuthError(
      error.code === "42501" ? permissionMessage() : "Gagal menyimpan kata sandi admin.",
      503,
      error.code,
    );
  }
}

function isValidNewPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    password.length <= 128 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[@$!%*?&]/.test(password)
  );
}

function getErrorDetails(error: unknown) {
  console.error("admin-auth error:", error);
  return {
    status: error instanceof AdminAuthError ? error.status : 500,
    message:
      error instanceof AdminAuthError ? error.message : "Terjadi kesalahan pada layanan admin.",
  };
}

function errorResponse(error: unknown) {
  const { status, message } = getErrorDetails(error);
  return NextResponse.json({ success: false, message }, { status });
}

// ─── GET /api/admin-auth ───────────────────────────────────────
export async function GET() {
  const cookieStore = await cookies();
  const isAdmin =
    cookieStore.get(ADMIN_SESSION_COOKIE)?.value === ADMIN_SESSION_VALUE;

  if (!isAdmin) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  try {
    const creds = await getAdminCredentials();
    return NextResponse.json({
      authenticated: true,
      profile: {
        username: creds.username,
        email: creds.email,
        avatar_url: creds.avatar_url || "",
      },
    });
  } catch (error) {
    const { status, message } = getErrorDetails(error);
    return NextResponse.json({ authenticated: false, message }, { status });
  }
}

// ─── POST /api/admin-auth ──────────────────────────────────────
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, username, password, avatar_url, new_password, new_username, new_email } = body;
    const cookieStore = await cookies();

    // ── LOGIN ────────────────────────────────────────────────
    if (action === "login") {
      const cleanUser = typeof username === "string" ? username.trim().toLowerCase() : "";
      const cleanPassword = typeof password === "string" ? password : "";

      if (!cleanUser || !cleanPassword) {
        return NextResponse.json(
          { success: false, message: "Username/email dan kata sandi wajib diisi." },
          { status: 400 },
        );
      }

      const db = getServiceClient();
      if (!db) {
        throw new AdminAuthError("Supabase admin belum dikonfigurasi.");
      }

      const creds = await getAdminCredentials();
      const identityMatches =
        cleanUser === creds.username.toLowerCase() ||
        cleanUser === creds.email.toLowerCase();

      let passwordHash = creds.password_hash;
      if (!passwordHash) {
        const initialPassword = process.env.ADMIN_INITIAL_PASSWORD || "admin1027";
        if (!identityMatches || !verifyAdminPassword(cleanPassword, initialPassword)) {
          return NextResponse.json(
            { success: false, message: "Username/email atau kata sandi salah." },
            { status: 401 },
          );
        }
        passwordHash = hashAdminPassword(cleanPassword);
      } else {
        if (!identityMatches || !verifyAdminPassword(cleanPassword, passwordHash)) {
          return NextResponse.json(
            { success: false, message: "Username/email atau kata sandi salah." },
            { status: 401 },
          );
        }

        if (isLegacyAdminPassword(passwordHash)) {
          passwordHash = hashAdminPassword(cleanPassword);
        }
      }

      if (passwordHash !== creds.password_hash) {
        await savePasswordHash(db, passwordHash);
      }

      cookieStore.set(ADMIN_SESSION_COOKIE, ADMIN_SESSION_VALUE, {
        path: "/",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 7,
        sameSite: "lax",
      });
      cookieStore.set(
        "admin_profile",
        JSON.stringify({ username: creds.username, email: creds.email }),
        {
          path: "/",
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          maxAge: 60 * 60 * 24 * 7,
          sameSite: "lax",
        },
      );

      return NextResponse.json({
        success: true,
        user: { username: creds.username, email: creds.email, role: "admin" },
      });
    }

    // ── LOGOUT ───────────────────────────────────────────────
    if (action === "logout") {
      cookieStore.delete(ADMIN_SESSION_COOKIE);
      cookieStore.delete("admin_profile");
      return NextResponse.json({ success: true });
    }

    // ── UPDATE PROFILE ───────────────────────────────────────
    if (action === "update_profile") {
      const { isAdmin } = await getAdminContext();
      if (!isAdmin) {
        return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
      }

      const db = getServiceClient();
      if (!db) {
        throw new AdminAuthError("Supabase admin belum dikonfigurasi.");
      }

      const current = await getAdminCredentials();
      const updatePayload: Record<string, string> = {};

      if (typeof new_username === "string" && new_username.trim()) {
        const username = new_username.trim();
        if (!/^[a-zA-Z0-9_]+$/.test(username) || username.length < 3 || username.length > 30) {
          return NextResponse.json(
            { success: false, message: "Username harus 3–30 karakter dan hanya boleh berisi huruf, angka, atau underscore." },
            { status: 400 },
          );
        }
        updatePayload.username = username;
      }

      if (typeof new_email === "string" && new_email.trim()) {
        const email = new_email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          return NextResponse.json(
            { success: false, message: "Alamat email tidak valid." },
            { status: 400 },
          );
        }
        updatePayload.email = email;
      }

      if (typeof avatar_url === "string") {
        if (avatar_url.length > 2048) {
          return NextResponse.json(
            { success: false, message: "URL avatar terlalu panjang." },
            { status: 400 },
          );
        }
        updatePayload.avatar_url = avatar_url;
      }

      const hasNewPassword = typeof new_password === "string" && new_password.length > 0;
      if (hasNewPassword && !isValidNewPassword(new_password)) {
        return NextResponse.json(
          { success: false, message: "Kata sandi baru harus minimal 8 karakter dan mengandung huruf besar, huruf kecil, angka, serta simbol (@$!%*?&)." },
          { status: 400 },
        );
      }

      if (hasNewPassword) {
        updatePayload.password_hash = hashAdminPassword(new_password);
      } else if (current.password_hash && isLegacyAdminPassword(current.password_hash)) {
        updatePayload.password_hash = hashAdminPassword(current.password_hash);
      }

      if (Object.keys(updatePayload).length === 0) {
        return NextResponse.json(
          { success: false, message: "Tidak ada perubahan untuk disimpan." },
          { status: 400 },
        );
      }

      const { data: updated, error } = await db
        .from("admin_settings")
        .update(updatePayload)
        .eq("id", 1)
        .select("username, email, avatar_url")
        .single();

      if (error) {
        throw new AdminAuthError(
          error.code === "42501" ? permissionMessage() : "Gagal menyimpan perubahan admin.",
          503,
          error.code,
        );
      }
      if (!updated) {
        throw new AdminAuthError("Data akun admin tidak ditemukan.", 503);
      }

      cookieStore.set(
        "admin_profile",
        JSON.stringify({ username: updated.username, email: updated.email }),
        {
          path: "/",
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          maxAge: 60 * 60 * 24 * 7,
          sameSite: "lax",
        },
      );

      const credentialsChanged =
        (updatePayload.username !== undefined && updatePayload.username !== current.username) ||
        (updatePayload.email !== undefined && updatePayload.email !== current.email) ||
        hasNewPassword;

      if (credentialsChanged) {
        cookieStore.delete(ADMIN_SESSION_COOKIE);
      }

      return NextResponse.json({
        success: true,
        reauthenticate: credentialsChanged,
        message: credentialsChanged
          ? "Kredensial admin berhasil diperbarui. Silakan login kembali."
          : "Profil admin berhasil diperbarui.",
      });
    }

    return NextResponse.json({ success: false, message: "Aksi tidak dikenal" }, { status: 400 });
  } catch (error) {
    return errorResponse(error);
  }
}
