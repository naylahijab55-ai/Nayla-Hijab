import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { securityHeaders } from "./middleware.security";

// Rate limiting sederhana di level runtime/Edge
const ipRequestCounts = new Map<string, { count: number; resetTime: number }>();

// Pola berbahaya: SQL Injection, Directory Traversal, XSS script injection
const DANGEROUS_PATTERNS = [
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|EXEC|WAITFOR|TRUNCATE|SCRIPT|ALERT|PROMPT|CONFIRM)\b)/gi,
  /(<script\b[^>]*>([\s\S]*?)<\/script>)/gi,
  /(\.\.\/|\.\.\\)/, // Path traversal
  /(javascript:\s*|data:\s*text\/html)/gi,
  /(\bOR\b\s+\d+\s*=\s*\d+|\bAND\b\s+\d+\s*=\s*\d+)/gi, // SQL injection patterns
  /(<!--[\s\S]*?-->|<\?[\s\S]*?\?>)/g, // Comment injection
];

function isSuspiciousString(input: string): boolean {
  if (!input || typeof input !== "string") return false;
  // Jangan cek karakter normal JSON
  if (input.length > 5000) return true; // Payload bomb
  return DANGEROUS_PATTERNS.some((pattern) => pattern.test(input));
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || 
            request.headers.get("x-real-ip") || 
            "anonymous";

  // 1. Periksa Query String dari serangan SQL Injection / XSS
  if (search && isSuspiciousString(decodeURIComponent(search))) {
    console.error(`🚨 Suspicious request blocked from IP: ${ip}, Path: ${pathname}${search}`);
    return new NextResponse(
      JSON.stringify({ error: "Permintaan diblokir karena terdeteksi pola berbahaya." }),
      { status: 403, headers: { "Content-Type": "application/json" } }
    );
  }

  // 2. Block common attack paths
  const blockedPaths = [
    '/wp-admin', '/wp-login', '/.env', '/.git', 
    '/config', '/admin.php', '/phpmyadmin', '/.well-known/security.txt'
  ];
  
  if (blockedPaths.some(blocked => pathname.toLowerCase().includes(blocked))) {
    console.error(`🚨 Blocked path attempt from IP: ${ip}, Path: ${pathname}`);
    return new NextResponse(null, { status: 404 });
  }

  // 3. Proteksi Halaman Admin & API Admin dari akses tanpa izin
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    const hasAdminSession = request.cookies.get("admin_session")?.value === "adminootd_authenticated";
    const hasAuthToken = request.cookies.get("sb-access-token") || request.cookies.get("supabase-auth-token");

    // Jika masuk ke folder /admin tapi tidak punya cookie admin atau auth
    if (!hasAdminSession && !hasAuthToken) {
      // Izinkan akses login admin
      const loginUrl = new URL("/auth/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 4. Rate Limiter Khusus Endpoint API Sensitif (auth & admin)
  if (pathname.startsWith("/api/auth") || pathname.startsWith("/api/admin")) {
    const now = Date.now();
    const windowMs = 60 * 1000; // Jendela 1 menit

    // Captcha punya mekanisme anti-bot sendiri — tidak perlu rate limit ketat
    const isCaptcha = pathname.startsWith("/api/auth/captcha");

    // Limit berbeda per jenis endpoint
    const maxRequests = isCaptcha
      ? 120  // captcha: longgar, di-load tiap halaman form
      : pathname.startsWith("/api/auth/login") || pathname.startsWith("/api/auth/register")
      ? 15   // login/register: ketat (brute-force protection)
      : pathname.startsWith("/api/admin")
      ? 60   // admin panel: sedang
      : 60;  // auth lainnya: sedang

    // Gunakan key per IP + path-prefix agar bucket tidak saling mempengaruhi
    const bucketKey = isCaptcha
      ? `${ip}::captcha`
      : pathname.startsWith("/api/auth/login") || pathname.startsWith("/api/auth/register")
      ? `${ip}::auth-sensitive`
      : pathname.startsWith("/api/admin")
      ? `${ip}::admin`
      : `${ip}::auth`;

    const record = ipRequestCounts.get(bucketKey);
    if (!record || now > record.resetTime) {
      ipRequestCounts.set(bucketKey, { count: 1, resetTime: now + windowMs });
    } else {
      record.count += 1;
      if (record.count > maxRequests) {
        console.warn(`⚠️ Rate limit exceeded for IP: ${ip}, Path: ${pathname}`);
        return new NextResponse(
          JSON.stringify({
            error: "Terlalu banyak permintaan. Demi keamanan sistem, silakan coba lagi dalam 1 menit.",
          }),
          {
            status: 429,
            headers: {
              "Content-Type": "application/json",
              "Retry-After": "60",
              "X-RateLimit-Limit": maxRequests.toString(),
              "X-RateLimit-Remaining": "0",
              "X-RateLimit-Reset": new Date(record.resetTime).toISOString(),
            },
          }
        );
      }
    }
  }

  // 5. Apply Security Headers
  const response = securityHeaders(request);
  
  // Tambahan Security Headers di response level
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  response.headers.set("X-Download-Options", "noopen");

  return response;
}

export const config = {
  matcher: [
    /*
     * Terapkan ke semua rute request kecuali static assets, _next, favicon
     */
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico)$).*)",
  ],
};
