/**
 * Base URL situs untuk metadata, sitemap.xml, dan robots.txt.
 * Urutan prioritas:
 * 1. NEXT_PUBLIC_SITE_URL (isi manual, mis. domain kustom)
 * 2. VERCEL_URL (diisi otomatis oleh Vercel saat build)
 * 3. URL (diisi otomatis oleh Netlify saat build)
 * 4. DEPLOY_PRIME_URL (URL preview Netlify)
 * 5. https://nayla-hijab.vercel.app (default production)
 */
export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ||
    process.env.URL ||
    process.env.DEPLOY_PRIME_URL ||
    "https://nayla-hijab.vercel.app";

  return raw.replace(/\/+$/, "");
}
