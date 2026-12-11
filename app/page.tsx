import HomeClient from "@/components/HomeClient";
import { createClient } from "@/lib/supabase/server";
import { Outfit } from "@/components/OutfitCard";
import { cookies } from "next/headers";
import { isUserAdmin } from "@/lib/admin";
import Testimonials from "@/components/Testimonials";
import { Review, REVIEW_COLUMNS } from "@/lib/reviews";
import { normalizeOutfitItems } from "@/lib/outfitItems";
import HeroHolographic from "@/components/holo/HeroHolographic";

export default async function Home() {
  const cookieStore = await cookies();
  const hasAdminCookie = cookieStore.get("admin_session")?.value === "adminootd_authenticated";

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const user = claimsData?.claims;
  const isAdmin = hasAdminCookie || isUserAdmin(user);
  const isLoggedIn = !!user || hasAdminCookie;

  const { data: outfits } = await supabase
    .from("outfits")
    .select("*, outfit_items(*)")
    .order("created_at", { ascending: false });

  const displayOutfits: Outfit[] = (outfits ?? []).map((o: any) => ({
    ...o,
    items: normalizeOutfitItems(o.outfit_items || o.items),
  }));

  // Ulasan/testimoni
  const { data: reviewsData } = await supabase
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .order("created_at", { ascending: false });

  const reviews: Review[] = reviewsData ?? [];
  const currentUserId = (user as any)?.sub ?? null;

  return (
    <main className="container mx-auto max-w-7xl py-2 sm:py-6 px-3 sm:px-6 space-y-8 sm:space-y-12 w-full min-w-0">
      {/* ====  Hero Section — Holographic Soft Iridescent Luxury  ==== */}
      <HeroHolographic />

      {/* ====  Outfit Grid Feed with Category Filter  ==== */}
      <div id="koleksi-hijab" className="scroll-mt-24">
        <HomeClient outfits={displayOutfits} isLoggedIn={isLoggedIn} />
      </div>

      {/* ====  Testimoni & Ulasan Pengguna (bintang 1-5)  ==== */}
      <Testimonials
        initialReviews={reviews}
        currentUserId={currentUserId}
        isLoggedIn={isLoggedIn}
        isAdmin={isAdmin}
      />
    </main>
  );
}
