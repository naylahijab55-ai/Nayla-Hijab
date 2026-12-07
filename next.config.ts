import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents and partialPrefetching removed — these experimental flags
  // cause strict prerender errors with Date.now(), new Date(), cookies(), etc.
  // and are not needed for production stability.
  
  // Optimize production builds
  reactStrictMode: true,
  poweredByHeader: false, // Hide X-Powered-By header
  
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Mencegah Clickjacking (tidak bisa di-embed di iframe situs berbahaya)
          { key: "X-Frame-Options", value: "DENY" },
          // Mencegah MIME sniffing exploit
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Proteksi XSS filter pada browser
          { key: "X-XSS-Protection", value: "1; mode=block" },
          // Kebijakan Referrer yang ketat agar URL sensitif tidak bocor ke luar
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Mencegah serangan DNS rebinding & memaksa HTTPS (HSTS)
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
          // Mencegah pencurian kredensial dan manipulasi konten dengan Content Security Policy (CSP)
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://accounts.google.com https://apis.google.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: blob: https:",
              "font-src 'self' data: https://fonts.gstatic.com",
              "frame-src 'self' https://accounts.google.com https://www.google.com",
              "connect-src 'self' https: wss: https://*.supabase.co wss://*.supabase.co",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
              "upgrade-insecure-requests",
            ].join("; "),
          },
          // Kebijakan permissions: izinkan geolocation untuk fitur Lacak Lokasi mandiri, tutup hardware lain
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=(), interest-cohort=()" },
          // Additional security headers
          { key: "X-DNS-Prefetch-Control", value: "on" },
          { key: "X-Download-Options", value: "noopen" },
          { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
        ],
      },
      // Specific headers for API routes
      {
        source: "/api/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;

import('@opennextjs/cloudflare').then(m => m.initOpenNextCloudflareForDev());
