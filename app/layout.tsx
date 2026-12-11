import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LayoutWrapper from "@/components/LayoutWrapper";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const defaultUrl = getSiteUrl();

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  metadataBase: new URL(defaultUrl),
  title: "Nayla Hijab - Toko Online Hijab & Busana Muslimah Pilihan",
  description: "Koleksi hijab cantik, pashmina, segi empat, dan busana muslimah elegan dengan kualitas terbaik di Nayla Hijab",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico?v=3", sizes: "any" },
      { url: "/favicon-32x32.png?v=3", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png?v=3", type: "image/png", sizes: "16x16" },
      { url: "/logo-icon.png?v=3", type: "image/png", sizes: "192x192" },
    ],
    apple: [
      { url: "/apple-touch-icon.png?v=3", sizes: "180x180", type: "image/png" },
    ],
  },
  verification: {
    google: "google20edaadf71d53857",
  },
};

import { Nunito, Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";

const nunito = Nunito({
  variable: "--font-nunito",
  display: "swap",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800", "900"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  display: "swap",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

// Serif elegan untuk judul bergaya holographic luxury
const playfair = Playfair_Display({
  variable: "--font-display",
  display: "swap",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
});

import InstallPwaPrompt from "@/components/InstallPwaPrompt";
import NotificationPromptModal from "@/components/NotificationPromptModal";
import SplashScreen from "@/components/SplashScreen";
import WishlistToast from "@/components/WishlistToast";
import CartToast from "@/components/CartToast";
import BottomNav from "@/components/BottomNav";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const hasAdminCookie = cookieStore.get("admin_session")?.value === "adminootd_authenticated";

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = !!data?.claims || hasAdminCookie;

  return (
    <html lang="id">
      <body className={`${nunito.variable} ${jakarta.variable} ${playfair.variable} ${jakarta.className} antialiased min-h-screen flex flex-col bg-background text-foreground`}>
        <SplashScreen />
        <LayoutWrapper
          navbar={
            <Suspense fallback={<div className="h-[72px] w-full border-b border-border bg-white/60 backdrop-blur-xl" />}>
              <Navbar />
            </Suspense>
          }
          footer={<Footer />}
        >
          {children}
        </LayoutWrapper>
        <BottomNav initialIsLoggedIn={isLoggedIn} />
        <InstallPwaPrompt />
        <NotificationPromptModal />
        <WishlistToast />
        <CartToast />
      </body>
    </html>
  );
}
