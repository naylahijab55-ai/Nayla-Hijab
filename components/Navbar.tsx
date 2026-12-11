import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { AuthButton } from "./auth-button";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { isUserAdmin } from "@/lib/admin";
import NavbarClientWrapper from "./NavbarClientWrapper";
import NavbarNavLinks from "./NavbarNavLinks";
import NotificationBell from "./NotificationBell";

export default async function Navbar() {
  const cookieStore = await cookies();
  const hasAdminCookie = cookieStore.get("admin_session")?.value === "adminootd_authenticated";

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  const isAdmin = hasAdminCookie || isUserAdmin(user);
  const isLoggedIn = !!user || hasAdminCookie;

  return (
    <NavbarClientWrapper>
      <div className="container flex h-14 sm:h-20 max-w-7xl items-center justify-between gap-2 px-3 sm:px-8 min-w-0 transition-all">
        <Link href="/" className="flex shrink-0 items-center gap-1.5 sm:gap-2.5 group">
          <div className="icon-3d h-9 w-9 sm:h-12 sm:w-12 shrink-0 rounded-xl sm:rounded-2xl overflow-hidden bg-white/70 backdrop-blur-xl p-0.5 sm:p-1 [background-image:linear-gradient(135deg,rgba(224,195,252,0.9),rgba(142,197,252,0.7),rgba(251,194,235,0.8))] border border-white/70 shadow-holo transition-all duration-300 group-hover:rotate-6 group-hover:scale-105">
            <img src="/logo-icon.png" alt="Nayla Hijab Logo" className="h-full w-full rounded-lg sm:rounded-xl object-contain bg-white/80" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center text-[15px] xs:text-base sm:text-2xl font-black tracking-tight sm:tracking-tighter font-nunito leading-none text-foreground whitespace-nowrap">
              <span>Nayla</span>
              <span className="gradient-text ml-1">Hijab</span>
            </div>
            <span className="text-[9px] sm:text-[10px] tracking-widest text-muted-foreground hidden sm:block font-black uppercase mt-0.5 sm:mt-1">
              Koleksi Hijab Cantik • Tampil Anggun
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <NavbarNavLinks isLoggedIn={isLoggedIn} />

        <nav className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {isAdmin && (
            <Link
              href="/admin"
              aria-label="Admin"
              className="touch-target flex items-center justify-center gap-2 p-2 sm:px-3.5 sm:py-1.5 rounded-full border border-white/70 bg-white/60 backdrop-blur-xl text-xs font-black text-foreground shadow-holo-sm hover:scale-105 hover:bg-white/85 hover:shadow-holo transition-all"
            >
              <PlusCircle className="h-4 w-4 text-cartoon-purple shrink-0" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}

          {/* Lonceng Notifikasi */}
          {isLoggedIn && (
            <NotificationBell role={isAdmin ? "admin" : "user"} />
          )}

          <div className="h-6 w-[1.5px] bg-foreground/10 mx-0.5 hidden sm:block" />
          <AuthButton />
        </nav>
      </div>
    </NavbarClientWrapper>
  );
}
