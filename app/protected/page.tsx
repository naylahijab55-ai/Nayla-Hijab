import { redirect } from "next/navigation";
import { getUserProfile } from "@/lib/userServer";
import { ShieldCheck, ArrowLeft, Package, ChevronRight } from "lucide-react";
import Link from "next/link";
import ProfileEditor from "@/components/ProfileEditor";
import { cookies } from "next/headers";

export default async function ProtectedPage() {
  const cookieStore = await cookies();
  const hasAdminCookie = cookieStore.get("admin_session")?.value === "adminootd_authenticated";
  if (hasAdminCookie) {
    redirect("/admin/settings");
  }

  const profile = await getUserProfile();

  if (!profile) {
    redirect("/auth/login");
  }

  return (
    <div className="container max-w-4xl py-10 px-4 sm:px-6 space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
      </Link>

      <div className="flex items-center gap-3 rounded-2xl bg-primary/10 border border-primary/20 p-4 text-primary">
        <ShieldCheck className="h-5 w-5 shrink-0" />
        <p className="text-sm font-medium">
          Halaman Akun Pengguna — Edit profil, alamat pengiriman, dan kata sandi di bawah.
        </p>
      </div>

      {/* Shortcut Pesanan */}
      <Link
        href="/account/orders"
        className="flex items-center justify-between p-4 rounded-2xl border border-border bg-white hover:border-primary/40 hover:bg-primary/5 transition-all shadow-cartoon-sm group"
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Package className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-black text-foreground">Pesanan Saya</p>
            <p className="text-xs text-foreground/50">Lihat riwayat dan status pesanan</p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-foreground/30 group-hover:text-primary transition-colors" />
      </Link>

      <ProfileEditor
        initialUsername={profile.username}
        initialEmail={profile.email}
        initialAvatarUrl={profile.avatar_url}
        initialFullName={profile.full_name}
        initialPhone={profile.phone}
        initialAddress={profile.address}
        isAdmin={false}
      />
    </div>
  );
}
