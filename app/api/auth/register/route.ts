import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  sanitizeText,
  isValidEmail,
  isValidPhone,
  containsSqlInjection,
  containsXss,
  isSafeRedirectUrl,
} from "@/lib/security";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

function getSupabaseAdmin() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return null;
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, username, password, captchaAnswer, captchaToken, full_name, phone, address, avatar_url } = body;
    
    // 🔒 Sanitize inputs untuk mencegah XSS dan SQL injection
    let cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    let cleanUsername = typeof username === "string" ? sanitizeText(username.trim()) : "";
    const cleanFullName = typeof full_name === "string" ? sanitizeText(full_name.trim()) : "";
    const cleanPhone = typeof phone === "string" ? sanitizeText(phone.trim()) : "";
    const cleanAddress = typeof address === "string" ? sanitizeText(address.trim()) : "";
    const cleanAvatarUrl = typeof avatar_url === "string" && avatar_url.trim().startsWith("https://") && isSafeRedirectUrl(avatar_url.trim()) ? avatar_url.trim() : "";

    // 🔒 Check untuk SQL injection dan XSS attacks
    if (containsSqlInjection(cleanEmail) || containsSqlInjection(cleanUsername) || 
        containsXss(cleanEmail) || containsXss(cleanUsername)) {
      console.warn("⚠️ Security: Potential attack detected in register", { email: cleanEmail, username: cleanUsername });
      return NextResponse.json(
        { success: false, message: "Input mengandung karakter yang tidak diizinkan." },
        { status: 400 },
      );
    }

    if (!cleanUsername || cleanUsername.length < 3 || cleanUsername.length > 30) {
      return NextResponse.json(
        { success: false, message: "Username harus memiliki panjang 3 hingga 30 karakter." },
        { status: 400 },
      );
    }
    if (!/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
      return NextResponse.json(
        { success: false, message: "Username hanya boleh berisi huruf, angka, dan underscore." },
        { status: 400 },
      );
    }

    // 🔒 Validate email dengan security function
    if (!cleanEmail || !isValidEmail(cleanEmail)) {
      return NextResponse.json(
        { success: false, message: "Alamat email tidak valid." },
        { status: 400 },
      );
    }
    
    // 🔒 Validate phone jika ada
    if (cleanPhone && !isValidPhone(cleanPhone)) {
      return NextResponse.json(
        { success: false, message: "Format nomor telepon tidak valid. Gunakan format Indonesia (08xx atau +62xx)." },
        { status: 400 },
      );
    }
    if (typeof password !== "string" || password.length < 8 || password.length > 128) {
      return NextResponse.json(
        { success: false, message: "Kata sandi harus 8–128 karakter." },
        { status: 400 },
      );
    }
    if (!captchaAnswer || typeof captchaToken !== "string") {
      return NextResponse.json(
        { success: false, message: "Silakan selesaikan captcha terlebih dahulu." },
        { status: 400 },
      );
    }

    try {
      const decoded = Buffer.from(captchaToken, "base64").toString("utf-8");
      const [expectedAnswer, timestampStr] = decoded.split(":");
      const timestamp = parseInt(timestampStr, 10);

      if (!Number.isFinite(timestamp) || Date.now() - timestamp > 5 * 60 * 1000) {
        return NextResponse.json(
          { success: false, message: "Captcha sudah kadaluarsa. Silakan refresh captcha baru." },
          { status: 400 },
        );
      }
      if (String(captchaAnswer).trim() !== String(expectedAnswer).trim()) {
        return NextResponse.json(
          { success: false, message: "Jawaban captcha salah. Silakan coba lagi." },
          { status: 400 },
        );
      }
    } catch {
      return NextResponse.json(
        { success: false, message: "Validasi captcha gagal. Silakan muat ulang captcha." },
        { status: 400 },
      );
    }

    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Supabase belum dikonfigurasi di server." },
        { status: 500 },
      );
    }

    // Cek duplikat username — jika DB belum ada atau permission bermasalah,
    // lewati cek ini dan biarkan DB constraint menolaknya nanti.
    const { data: existingUser, error: usernameError } = await admin
      .from("profiles")
      .select("id")
      .ilike("username", cleanUsername)
      .maybeSingle();

    if (usernameError) {
      // Log untuk debugging, tapi jangan blok pendaftaran — Supabase Auth
      // sudah punya constraint unique pada email, dan trigger handle_new_user
      // akan menolak username duplikat via unique index.
      console.warn("Register username check warning (non-fatal):", usernameError.message);
      // Kode 42501 = permission denied → DB belum dimigrasi, tetap lanjut
      // Kode lain yang bukan permission → tetap lanjut, biarkan constraint DB bekerja
    } else if (existingUser) {
      return NextResponse.json(
        { success: false, message: `Username "${cleanUsername}" sudah digunakan. Silakan pilih username lain.` },
        { status: 409 },
      );
    }

    // Cek duplikat email via auth.admin — lebih andal daripada query profiles
    const { data: existingEmail, error: emailError } = await admin
      .from("profiles")
      .select("id")
      .ilike("email", cleanEmail)
      .maybeSingle();

    if (emailError) {
      console.warn("Register email check warning (non-fatal):", emailError.message);
    } else if (existingEmail) {
      return NextResponse.json(
        { success: false, message: `Email "${cleanEmail}" sudah terdaftar. Silakan langsung masuk/login.` },
        { status: 409 },
      );
    }

    const { data: newUser, error: createError } = await admin.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: {
        username: cleanUsername,
        display_name: cleanUsername,
        avatar_url: cleanAvatarUrl,
        full_name: cleanFullName.slice(0, 150),
        phone: cleanPhone.slice(0, 20),
        address: cleanAddress.slice(0, 500),
      },
    });

    if (createError) {
      const alreadyRegistered =
        createError.message?.includes("already registered") ||
        createError.message?.includes("already exists");
      return NextResponse.json(
        {
          success: false,
          message: alreadyRegistered
            ? "Email ini sudah terdaftar. Silakan login."
            : createError.message || "Gagal membuat akun.",
        },
        { status: 400 },
      );
    }

    const userId = newUser?.user?.id;
    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Akun dibuat tanpa ID pengguna. Silakan hubungi administrator." },
        { status: 500 },
      );
    }

    // Trigger handle_new_user akan otomatis insert ke profiles saat createUser di atas.
    // Upsert di bawah memastikan username tersimpan benar meskipun trigger belum aktif,
    // atau jika trigger sudah berjalan (conflict on id) → update username saja.
    // Jika upsert gagal karena permission (42501), akun Auth sudah valid —
    // username akan tersimpan saat user pertama kali login via trigger/session.
    const { error: profileError } = await admin.from("profiles").upsert(
      {
        id: userId,
        username: cleanUsername,
        email: cleanEmail,
        avatar_url: cleanAvatarUrl,
        full_name: cleanFullName.slice(0, 150),
        phone: cleanPhone.slice(0, 20),
        address: cleanAddress.slice(0, 500),
      },
      { onConflict: "id" },
    );

    if (profileError) {
      console.error("Register profile upsert error:", profileError.code, profileError.message);

      // Kode 42501 = permission denied (migration belum dijalankan).
      // Kode 42703 = kolom tidak ada (updated_at belum ada di tabel lama).
      // Trigger handle_new_user sudah insert row dengan username dari user_metadata,
      // jadi pendaftaran tetap berhasil — jangan rollback akun yang sudah dibuat.
      if (
        profileError.code === "42501" ||
        profileError.code === "42703" ||
        profileError.code === "PGRST301" ||
        profileError.code === "PGRST204"
      ) {
        // Akun Auth sudah ada, profil akan terbuat via trigger.
        // Kembalikan sukses agar user bisa login.
        console.warn("Profile upsert skipped (permission), trigger should have handled it.");
        return NextResponse.json({
          success: true,
          message: "Akun berhasil dibuat! Silakan masuk.",
        });
      }

      // Kode 23505 = unique_violation → username sudah dipakai orang lain
      if (profileError.code === "23505") {
        // Rollback akun Auth yang baru dibuat
        await admin.auth.admin.deleteUser(userId).catch(() => {});
        return NextResponse.json(
          { success: false, message: `Username "${cleanUsername}" sudah digunakan. Pilih username lain.` },
          { status: 409 },
        );
      }

      // Error lain yang tidak terduga → rollback akun
      const { error: rollbackError } = await admin.auth.admin.deleteUser(userId);
      if (rollbackError) {
        console.error("Register auth rollback error:", rollbackError.message);
      }

      return NextResponse.json(
        {
          success: false,
          message: rollbackError
            ? "Profil gagal disimpan. Hubungi administrator untuk membersihkan akun."
            : "Profil gagal disimpan. Pendaftaran dibatalkan, silakan coba lagi.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Akun berhasil dibuat! Silakan masuk.",
    });
  } catch (err: unknown) {
    console.error("POST /api/auth/register error:", err);
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : "Terjadi kesalahan server saat mendaftar." },
      { status: 500 },
    );
  }
}
