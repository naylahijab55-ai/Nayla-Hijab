import path from "path";

/**
 * Template email HTML profesional & responsif untuk Nayla Hijab
 * Warna: Mewah Amber/Gold (#E5A93C / #F59E0B) + Hitam Elegan (#111827 / #000000)
 * Menggunakan attachment CID agar logo Nayla Hijab tampil di semua email client (Gmail, Outlook, dll)
 */

export const NAYLA_LOGO_PATH = path.join(process.cwd(), "public", "logo-icon.png");

interface EmailTemplateOptions {
  title: string;
  subtitle: string;
  recipientGreeting?: string;
  messageContent: string;
  otpCode: string;
  footerNote?: string;
}

export function generateNaylaEmailHtml(opts: EmailTemplateOptions): string {
  const {
    title,
    subtitle,
    recipientGreeting = "Halo,",
    messageContent,
    otpCode,
    footerNote = "Kode ini hanya berlaku selama 10 menit. Jangan bagikan kode ini kepada siapa pun untuk keamanan akun Anda.",
  } = opts;

  return `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; padding: 40px 16px;">
    <tr>
      <td align="center">
        <!-- Main Container -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 520px; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.06); border: 1px solid #f1f5f9;">
          
          <!-- Top Gold Accent Bar -->
          <tr>
            <td style="height: 6px; background: linear-gradient(90deg, #F59E0B 0%, #D97706 50%, #B45309 100%);"></td>
          </tr>

          <!-- Header Section with Logo -->
          <tr>
            <td style="padding: 40px 32px 28px 32px; text-align: center; background: linear-gradient(180deg, #ffffff 0%, #fefce8 100%);">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 0 auto;">
                <tr>
                  <td align="center">
                    <!-- Logo Box dengan Shadow & Glow Effect -->
                    <div style="display: inline-block; position: relative;">
                      <!-- Glow effect outer -->
                      <div style="position: absolute; inset: -8px; border-radius: 24px; background: radial-gradient(circle, rgba(245, 158, 11, 0.3) 0%, transparent 70%); filter: blur(12px);"></div>
                      <!-- Logo container -->
                      <div style="position: relative; width: 80px; height: 80px; border-radius: 20px; background: linear-gradient(135deg, #000000 0%, #1f2937 100%); padding: 6px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18), 0 4px 12px rgba(245, 158, 11, 0.4); border: 2px solid #F59E0B;">
                        <img src="cid:naylalogo" alt="Nayla Hijab Logo" width="68" height="68" style="display: block; border-radius: 16px; object-fit: contain; background: #ffffff; padding: 2px;" />
                      </div>
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Brand Title dengan Better Typography -->
              <h1 style="margin: 20px 0 6px 0; font-size: 28px; font-weight: 900; letter-spacing: -0.8px; color: #111827; line-height: 1;">
                Nayla <span style="background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">Hijab</span>
              </h1>
              <p style="margin: 0; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2.5px; color: #94A3B8;">
                ${subtitle}
              </p>
              <!-- Decorative underline -->
              <div style="width: 60px; height: 3px; background: linear-gradient(90deg, transparent 0%, #F59E0B 50%, transparent 100%); margin: 12px auto 0; border-radius: 2px;"></div>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding: 0 32px;">
              <div style="border-top: 1px dashed #e2e8f0;"></div>
            </td>
          </tr>

          <!-- Content Body -->
          <tr>
            <td style="padding: 28px 32px 32px 32px; color: #374151;">
              <p style="margin: 0 0 12px 0; font-size: 15px; font-weight: 700; color: #111827;">
                ${recipientGreeting}
              </p>
              <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.65; color: #4B5563;">
                ${messageContent}
              </p>

              <!-- OTP Card Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 28px 0;">
                <tr>
                  <td align="center">
                    <div style="background: linear-gradient(180deg, #FFFBEB 0%, #FEF3C7 100%); border: 2px dashed #F59E0B; border-radius: 20px; padding: 20px 28px; display: inline-block;">
                      <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; color: #B45309; margin-bottom: 6px;">
                        Kode Verifikasi (OTP)
                      </div>
                      <div style="font-size: 38px; font-weight: 900; letter-spacing: 8px; color: #92400E; font-family: 'Courier New', Courier, monospace; padding-left: 8px;">
                        ${otpCode}
                      </div>
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Notice Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F8FAFC; border-radius: 14px; border: 1px solid #E2E8F0;">
                <tr>
                  <td style="padding: 12px 16px; font-size: 12px; line-height: 1.5; color: #64748B; text-align: center;">
                    ⏳ <strong>Perhatian:</strong> ${footerNote}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer Section -->
          <tr>
            <td style="padding: 24px 32px; background-color: #0F172A; text-align: center; color: #94A3B8;">
              <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 600; color: #F1F5F9;">
                Nayla Hijab • Busana Muslimah & Hijab Anggun
              </p>
              <p style="margin: 0 0 12px 0; font-size: 11px; color: #64748B; line-height: 1.5;">
                WhatsApp: 0823-2186-3369 | Email: naylahijab27@gmail.com
              </p>
              <p style="margin: 0; font-size: 10px; color: #475569;">
                &copy; ${new Date().getFullYear()} Nayla Hijab. Seluruh hak cipta dilindungi.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}
