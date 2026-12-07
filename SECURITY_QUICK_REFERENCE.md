# 🔒 Security Quick Reference - Nayla Hijab

## 🎯 Quick Status Check

| Component | Status | Location |
|-----------|--------|----------|
| Security Utils | ✅ Active | `lib/security.ts` |
| Middleware Protection | ✅ Active | `middleware.ts` |
| Security Headers | ✅ Active | `middleware.security.ts` |
| Rate Limiting | ✅ 30/min | `middleware.ts` |
| Input Sanitization | ✅ 5+ APIs | Multiple routes |
| Build Status | ✅ Success | Production ready |

---

## 🚀 Usage Examples

### **In API Routes:**
```typescript
import {
  sanitizeText,
  sanitizeHtml,
  isValidEmail,
  isValidPhone,
  containsSqlInjection,
  containsXss,
  isSafeRedirectUrl,
} from "@/lib/security";

// Sanitize user input
const cleanName = sanitizeText(username);
const cleanEmail = sanitizeText(email);

// Validate formats
if (!isValidEmail(cleanEmail)) {
  return NextResponse.json({ error: "Invalid email" }, { status: 400 });
}

if (!isValidPhone(phone)) {
  return NextResponse.json({ error: "Invalid phone" }, { status: 400 });
}

// Security checks
if (containsSqlInjection(input) || containsXss(input)) {
  console.warn("⚠️ Security: Potential attack detected");
  return NextResponse.json({ error: "Blocked" }, { status: 400 });
}
```

---

## 🛡️ Protected Endpoints

### **Rate Limited (30 req/min):**
- `/api/auth/*` - All authentication
- `/api/admin/*` - All admin operations

### **Input Sanitized:**
- `/api/auth/register` - Email, phone, username, name, address
- `/api/admin/outfits` - Title, description, brands, items
- `/api/admin/orders` - Query parameters
- `/api/orders/guest` - Buyer info, order items

---

## ⚠️ Important Security Functions

| Function | Purpose | Returns |
|----------|---------|---------|
| `sanitizeText()` | Strip all HTML | Clean string |
| `sanitizeHtml()` | Remove dangerous tags | Safe HTML |
| `isValidEmail()` | Validate email format | boolean |
| `isValidPhone()` | Validate ID phone | boolean |
| `containsSqlInjection()` | Detect SQL attacks | boolean |
| `containsXss()` | Detect XSS attacks | boolean |
| `isSafeRedirectUrl()` | Validate redirect URLs | boolean |
| `maskSensitiveData()` | Mask for logging | Masked string |
| `generateSecureToken()` | Crypto-secure token | Random token |
| `hashData()` | SHA-256 hash | Promise<hash> |

---

## 🚫 Blocked Attack Patterns

### **SQL Injection:**
- `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `DROP`, `UNION`, `ALTER`
- `OR 1=1`, `AND 1=1`
- `--`, `/* */`

### **XSS:**
- `<script>`, `</script>`
- `javascript:`
- `onclick=`, `onerror=`, etc.

### **Paths:**
- `/wp-admin`, `/wp-login`
- `/.env`, `/.git`
- `/config`, `/phpmyadmin`

---

## 📊 Security Headers Active

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-eval' https://accounts.google.com https://www.gstatic.com; ...
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
X-DNS-Prefetch-Control: off
X-Download-Options: noopen
X-Permitted-Cross-Domain-Policies: none
```

---

## 🔧 Troubleshooting

### **Rate Limit Exceeded:**
```json
{
  "error": "Terlalu banyak permintaan. Silakan coba lagi dalam 1 menit."
}
```
**Solution:** Wait 60 seconds or reduce request frequency

### **Input Blocked:**
```json
{
  "success": false,
  "message": "Input mengandung karakter yang tidak diizinkan."
}
```
**Solution:** Check input for SQL/XSS patterns, sanitize before sending

### **Path Blocked:**
**Response:** 404 Not Found  
**Solution:** Remove blocked paths from requests (/wp-admin, /.env, etc.)

---

## 📝 Testing Commands

```bash
# Build check
npm run build

# Check vulnerabilities
npm audit

# Fix vulnerabilities
npm audit fix

# Check outdated packages
npm outdated

# Dev server
npm run dev
```

---

## 🎯 Key Reminders

1. ✅ Always sanitize user input with `sanitizeText()` or `sanitizeHtml()`
2. ✅ Always validate email with `isValidEmail()` and phone with `isValidPhone()`
3. ✅ Always check for attacks with `containsSqlInjection()` and `containsXss()`
4. ✅ Never trust user input - validate, sanitize, verify
5. ✅ Log security events with `console.warn("⚠️ Security: ...")` for monitoring
6. ✅ Return generic error messages (don't leak details to attackers)
7. ✅ Update `.env.local` SUPABASE_SERVICE_ROLE_KEY if authentication issues occur

---

## 📚 Full Documentation

- **Comprehensive Guide:** `SECURITY.md`
- **Implementation Details:** `SECURITY_IMPLEMENTATION_SUMMARY.md`
- **This Quick Reference:** `SECURITY_QUICK_REFERENCE.md`

---

**Last Updated:** December 7, 2026  
**Status:** ✅ Production Ready  
**Build:** ✅ Successful
