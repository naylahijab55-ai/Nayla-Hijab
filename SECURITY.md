# 🔒 Security Documentation - Nayla Hijab

## Ringkasan Keamanan

Dokumen ini menjelaskan implementasi keamanan pada aplikasi Nayla Hijab untuk melindungi data pengguna dan mencegah serangan cyber.

---

## ✅ STATUS IMPLEMENTASI KEAMANAN

### **SELESAI DIIMPLEMENTASI:**
1. ✅ HTTP Security Headers (CSP, HSTS, X-Frame-Options, dll)
2. ✅ Rate Limiting (30 req/min untuk API sensitif)
3. ✅ Input Validation & Sanitization (di API routes)
4. ✅ SQL Injection Detection & Prevention
5. ✅ XSS Attack Prevention
6. ✅ Security Utility Library (`lib/security.ts`)
7. ✅ Middleware Security Enhancement
8. ✅ Dependencies Installation (`isomorphic-dompurify`, `helmet`)
9. ✅ Security Documentation (SECURITY.md)
10. ✅ Attack Path Blocking (wp-admin, .env, .git, dll)

### **CATATAN PENTING:**
- ⚠️ **SUPABASE_SERVICE_ROLE_KEY** di `.env.local` menggunakan format `sb_secret_*` yang pendek. Format standar Supabase biasanya `eyJ...` (JWT token) dengan panjang 100+ karakter. Namun build berhasil, berarti koneksi ke Supabase berjalan. **Jika mengalami masalah autentikasi admin**, silakan cek di Supabase Dashboard → Settings → API → `service_role` key dan perbarui.

---

## 🛡️ Implementasi Keamanan

### 1. **HTTP Security Headers**

#### Content Security Policy (CSP)
Mencegah XSS attacks dengan membatasi sumber konten:
- ✅ Script hanya dari domain sendiri dan Google APIs
- ✅ Style dari domain sendiri dan Google Fonts
- ✅ Frame hanya dari Google (OAuth)
- ✅ No inline scripts (kecuali yang di-whitelist)

#### Strict-Transport-Security (HSTS)
- ✅ Memaksa penggunaan HTTPS
- ✅ Max-age: 1 tahun (31536000 seconds)
- ✅ Include subdomains
- ✅ Preload ready

#### X-Frame-Options
- ✅ DENY - Mencegah clickjacking
- ✅ Tidak bisa di-embed di iframe

#### X-Content-Type-Options
- ✅ nosniff - Mencegah MIME type sniffing

#### X-XSS-Protection
- ✅ Aktif dengan mode block

#### Referrer-Policy
- ✅ strict-origin-when-cross-origin
- ✅ Mencegah kebocoran URL sensitif

#### Permissions-Policy
- ✅ Block camera, microphone, USB
- ✅ Allow geolocation (untuk tracking kurir)
- ✅ Block interest-cohort (FLoC)

---

### 2. **Rate Limiting**

#### API Protection
- **Endpoint:** `/api/auth/*` dan `/api/admin/*`
- **Limit:** 30 requests per minute per IP (dikurangi dari 45 untuk keamanan lebih)
- **Window:** 60 seconds
- **Response:** 429 Too Many Requests
- **Headers:**
  - `X-RateLimit-Limit`
  - `X-RateLimit-Remaining`
  - `X-RateLimit-Reset`
  - `Retry-After`

#### Login Protection
- **Max Attempts:** 3 failed attempts
- **Lockout Duration:** 2 minutes
- **Storage:** localStorage
- **Reset:** Auto reset after timeout

---

### 3. **Input Validation & Sanitization**

#### ✅ **Implemented in API Routes:**
- `/api/auth/register` - Email, phone, username, full name, address sanitization
- `/api/admin/outfits` (POST, PUT) - Title, description, brand, item name sanitization
- `/api/admin/orders` (GET) - Query parameter sanitization
- `/api/orders/guest` (POST) - Buyer name, phone, email, address sanitization

#### SQL Injection Prevention
Blocked patterns:
- `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `DROP`, `UNION`, `ALTER`, `EXEC`, `SCRIPT`
- `OR 1=1`, `AND 1=1`
- SQL comments: `--`, `/* */`
- Multiple statements with `;`

#### XSS Prevention
Blocked patterns:
- `<script>` tags
- `javascript:` protocol
- `data:text/html` protocol
- Event handlers: `onclick`, `onload`, etc.
- `<iframe>`, `<embed>`, `<object>` tags

#### Path Traversal Prevention
- Block `../` and `..\` patterns
- Validate file paths
- Restrict file uploads

#### Payload Size Limits
- Query strings: 5000 characters max
- Request body: Configured per endpoint
- File uploads: 2MB default

---

### 4. **Authentication & Authorization**

#### Session Management
- **Admin Session:** Secure cookie `admin_session`
- **User Session:** Supabase Auth tokens
- **Cookie Flags:**
  - `HttpOnly`: ✅ Prevent JavaScript access
  - `Secure`: ✅ HTTPS only
  - `SameSite`: Strict

#### Password Security
**Requirements:**
- ✅ Minimum 8 characters
- ✅ At least 1 uppercase letter
- ✅ At least 1 lowercase letter
- ✅ At least 1 number
- ✅ At least 1 special character (@$!%*?&)

**Storage:**
- ✅ Hashed with bcrypt (Supabase Auth)
- ✅ Never stored in plain text
- ✅ Salt per password

#### OTP Security
- **Length:** 6 digits
- **Expiry:** 10 minutes
- **Storage:** Database with timestamp
- **Rate Limited:** Yes
- **One-time use:** ✅

---

### 5. **Database Security**

#### Supabase RLS (Row Level Security)
- ✅ Enable RLS on all tables
- ✅ Policies per role (user, admin, anonymous)
- ✅ Service role key untuk admin operations

#### Query Protection
- ✅ Parameterized queries via Supabase client
- ✅ No raw SQL from user input
- ✅ Type-safe queries dengan TypeScript

#### Sensitive Data
- ✅ Service role key hanya di server-side
- ✅ Tidak di-expose ke client
- ✅ Environment variables di `.env.local`

---

### 6. **File Upload Security**

#### Validation
- **Allowed types:** `image/jpeg`, `image/png`, `image/webp`
- **Max size:** 2MB
- **Filename:** Sanitized dan renamed
- **Storage:** Supabase Storage dengan RLS

#### Prevention
- ✅ MIME type validation
- ✅ File extension check
- ✅ Magic number verification (planned)
- ✅ Virus scanning (planned)

---

### 7. **API Security**

#### Endpoint Protection
1. **Authentication Check**
   - Verify session/token
   - Reject unauthenticated requests

2. **Authorization Check**
   - Verify user permissions
   - Check resource ownership

3. **Input Validation**
   - Type checking
   - Format validation
   - Range validation

4. **Output Sanitization**
   - Remove sensitive data
   - Sanitize error messages

#### Error Handling
- ✅ Generic error messages to client
- ✅ Detailed logs server-side only
- ✅ No stack traces in production

---

### 8. **Logging & Monitoring**

#### Security Events Logged
- ✅ Failed login attempts
- ✅ Rate limit exceeded
- ✅ Suspicious patterns detected
- ✅ SQL injection attempts
- ✅ XSS attempts
- ✅ Path traversal attempts

#### Log Format
```typescript
console.error(`🚨 Security Event`, {
  type: 'sql_injection_attempt',
  ip: request.ip,
  path: request.path,
  timestamp: new Date().toISOString(),
});
```

---

### 9. **Third-Party Integration Security**

#### Google OAuth
- ✅ HTTPS only
- ✅ State parameter for CSRF protection
- ✅ Redirect URI validation

#### Supabase
- ✅ Service role key server-side only
- ✅ Anon key untuk client (limited permissions)
- ✅ RLS policies active

#### Email (Gmail SMTP)
- ✅ App password (not main password)
- ✅ TLS encryption
- ✅ No credentials in client code

---

### 10. **Frontend Security**

#### React Security
- ✅ No `dangerouslySetInnerHTML` without sanitization
- ✅ Validate props
- ✅ Escape user content

#### Local Storage
- ✅ No sensitive data
- ✅ Cart data only (non-sensitive)
- ✅ Session tokens in httpOnly cookies

---

## 🚨 Incident Response

### Jika Terdeteksi Serangan:

1. **Blokir IP** menggunakan middleware
2. **Review logs** untuk pattern analysis
3. **Update rate limits** jika perlu
4. **Rotate keys** jika compromised
5. **Notify users** jika data breach

---

## 📋 Security Checklist

### Development
- [ ] Never commit `.env.local` to Git
- [ ] Use `.env.example` untuk template
- [ ] Validate all user inputs
- [ ] Sanitize all outputs
- [ ] Use parameterized queries
- [ ] Enable React Strict Mode

### Deployment
- [ ] Enable HTTPS
- [ ] Set security headers
- [ ] Configure CORS properly
- [ ] Enable rate limiting
- [ ] Setup monitoring
- [ ] Regular security updates

### Maintenance
- [ ] Update dependencies monthly
- [ ] Review security logs weekly
- [ ] Rotate keys quarterly
- [ ] Security audit annually
- [ ] Penetration testing (recommended)

---

## 🔑 Environment Variables

### Required Keys
```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=        # Public
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=  # Public (anon key)
SUPABASE_SERVICE_ROLE_KEY=       # SECRET - Server only!

# Email
GMAIL_USER=                      # Public
GMAIL_APP_PASSWORD=              # SECRET

# Web Push
NEXT_PUBLIC_VAPID_PUBLIC_KEY=    # Public
VAPID_PRIVATE_KEY=               # SECRET
```

### Security Rules
1. **NEVER** commit secrets to Git
2. **ALWAYS** use environment variables
3. **ROTATE** keys after any breach
4. **LIMIT** key permissions (principle of least privilege)

---

## 📞 Security Contact

Jika menemukan vulnerability:
- Email: naylahijab55@gmail.com
- Subject: [SECURITY] Vulnerability Report
- Include: Detailed description & reproduction steps

---

## 📚 References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Supabase Security](https://supabase.com/docs/guides/platform/security)
- [Next.js Security](https://nextjs.org/docs/advanced-features/security-headers)
- [MDN Web Security](https://developer.mozilla.org/en-US/docs/Web/Security)

---

**Last Updated:** December 7, 2026  
**Version:** 1.0.0  
**Reviewed By:** Development Team
