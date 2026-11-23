import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface SendPasswordResetOptions {
  to: string;
  resetToken: string;
  userName?: string;
  requestOrigin?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly config: ConfigService) {}

  /**
   * Check if an email provider (SMTP or Resend) is configured.
   */
  isConfigured(): boolean {
    const hasSmtp =
      Boolean(this.config.get<string>('SMTP_HOST')) &&
      Boolean(this.config.get<string>('SMTP_USER')) &&
      Boolean(this.config.get<string>('SMTP_PASSWORD') || this.config.get<string>('SMTP_PASS'));

    const hasResend = Boolean(this.config.get<string>('RESEND_API_KEY'));

    return hasSmtp || hasResend;
  }

  /**
   * Send a password reset email to the user.
   */
  async sendPasswordResetEmail(options: SendPasswordResetOptions): Promise<{ success: boolean; messageId?: string }> {
    const { to, resetToken, userName, requestOrigin } = options;

    const frontendUrl =
      this.config.get<string>('FRONTEND_URL') ||
      requestOrigin ||
      'https://pro-shop-one-chi.vercel.app';

    const cleanBaseUrl = frontendUrl.replace(/\/+$/, '');
    const resetUrl = `${cleanBaseUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;

    const subject = 'PRO SHOP – Password Reset Request';
    const html = this.buildResetPasswordHtml({
      userName: userName || 'Valued User',
      resetUrl,
      expirationHours: 1,
    });

    const text = `Hello ${userName || 'User'},\n\nA password reset request was received for your PRO SHOP account.\n\nTo reset your password, visit the following secure link:\n${resetUrl}\n\nThis link is valid for 1 hour and can only be used once.\nIf you did not request a password reset, please ignore this email. Your account remains completely secure.\n\nPRO SHOP Team`;

    // 1. Try sending via Resend API if RESEND_API_KEY is provided
    const resendApiKey = this.config.get<string>('RESEND_API_KEY');
    if (resendApiKey) {
      try {
        const fromEmail = this.config.get<string>('EMAIL_FROM') || 'PRO SHOP <onboarding@resend.dev>';
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${resendApiKey}`,
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [to],
            subject,
            html,
            text,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || `Resend API error (${res.status})`);
        }

        this.logger.log(`Password reset email delivered via Resend to ${to} (ID: ${data.id})`);
        return { success: true, messageId: data.id };
      } catch (err: any) {
        this.logger.error(`Resend delivery failed: ${err.message}`, err.stack);
        throw new ServiceUnavailableException(`Email delivery failed via Resend: ${err.message}`);
      }
    }

    // 2. Try sending via SMTP (Nodemailer)
    const smtpHost = this.config.get<string>('SMTP_HOST');
    const smtpPort = parseInt(this.config.get<string>('SMTP_PORT') || '587', 10);
    const smtpUser = this.config.get<string>('SMTP_USER');
    const smtpPass = this.config.get<string>('SMTP_PASSWORD') || this.config.get<string>('SMTP_PASS');
    const smtpSecure =
      this.config.get<string>('SMTP_SECURE') === 'true' || smtpPort === 465;

    if (smtpHost && smtpUser && smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpSecure,
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
          // 15 second timeout to prevent Vercel serverless functions from hanging
          connectionTimeout: 15000,
          greetingTimeout: 10000,
          socketTimeout: 15000,
        });

        const emailFrom =
          this.config.get<string>('EMAIL_FROM') ||
          `"PRO SHOP" <${smtpUser}>`;

        const info = await transporter.sendMail({
          from: emailFrom,
          to,
          subject,
          text,
          html,
        });

        this.logger.log(`Password reset email sent via SMTP to ${to} (MessageID: ${info.messageId})`);
        return { success: true, messageId: info.messageId };
      } catch (err: any) {
        this.logger.error(`SMTP delivery failed: ${err.message}`, err.stack);
        throw new ServiceUnavailableException(
          `Failed to deliver email through SMTP (${err.message}). Please verify your SMTP credentials (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD).`,
        );
      }
    }

    // 3. Neither SMTP nor Resend is configured
    this.logger.warn(
      `Password reset requested for ${to}, but no SMTP or Resend credentials are configured in environment variables.`,
    );
    this.logger.warn(`Generated Password Reset Link: ${resetUrl}`);

    throw new ServiceUnavailableException(
      'Email service is not configured. Please add SMTP credentials (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD) or RESEND_API_KEY to your environment variables to enable email delivery.',
    );
  }

  /**
   * Professional HTML email template with PRO SHOP branding.
   */
  private buildResetPasswordHtml(params: {
    userName: string;
    resetUrl: string;
    expirationHours: number;
  }): string {
    const { userName, resetUrl, expirationHours } = params;

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your PRO SHOP Password</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #334155;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0f172a; padding: 40px 16px;">
    <tr>
      <td align="center">
        <!-- Main Card -->
        <table role="presentation" width="100%" style="max-width: 560px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.3);" cellspacing="0" cellpadding="0">
          
          <!-- Brand Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 32px 40px; text-align: center; border-bottom: 3px solid #2563eb;">
              <table role="presentation" cellspacing="0" cellpadding="0" align="center">
                <tr>
                  <td style="background: linear-gradient(135deg, #2563eb 0%, #14b8a6 100%); width: 44px; height: 44px; border-radius: 12px; text-align: center; vertical-align: middle;">
                    <span style="color: #ffffff; font-size: 22px; font-weight: bold; line-height: 44px; display: inline-block;">📱</span>
                  </td>
                  <td style="padding-left: 14px; text-align: left;">
                    <div style="color: #ffffff; font-size: 20px; font-weight: 800; letter-spacing: -0.5px; line-height: 1.1;">PRO SHOP</div>
                    <div style="color: #94a3b8; font-size: 11px; font-weight: 600; letter-spacing: 0.5px; text-transform: uppercase;">Cloud POS & Repair Management</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content Body -->
          <tr>
            <td style="padding: 40px 40px 32px 40px;">
              <h1 style="margin: 0 0 16px 0; color: #0f172a; font-size: 22px; font-weight: 800; letter-spacing: -0.3px;">
                Password Reset Request
              </h1>
              
              <p style="margin: 0 0 16px 0; color: #475569; font-size: 15px; line-height: 1.6;">
                Hello <strong>${userName}</strong>,
              </p>

              <p style="margin: 0 0 24px 0; color: #475569; font-size: 14px; line-height: 1.6;">
                We received a request to reset the password for your PRO SHOP account. Click the secure button below to choose a new password:
              </p>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" align="center" style="margin: 30px auto;">
                <tr>
                  <td align="center" style="border-radius: 12px; background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); box-shadow: 0 4px 14px rgba(37, 99, 235, 0.35);">
                    <a href="${resetUrl}" target="_blank" style="display: inline-block; padding: 14px 36px; color: #ffffff; font-size: 15px; font-weight: 700; text-decoration: none; border-radius: 12px; letter-spacing: 0.2px;">
                      Reset My Password &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Expiry & Security Notice Box -->
              <div style="margin: 28px 0 24px 0; padding: 16px 20px; background-color: #f8fafc; border-left: 4px solid #3b82f6; border-radius: 8px;">
                <p style="margin: 0 0 6px 0; color: #1e293b; font-size: 13px; font-weight: 700;">
                  ⏱️ Security Notice
                </p>
                <p style="margin: 0; color: #64748b; font-size: 12px; line-height: 1.5;">
                  This link is valid for <strong>${expirationHours} hour</strong> only and can be used once. If you did not request this password reset, please ignore this email or contact your shop administrator. Your current password remains secure.
                </p>
              </div>

              <!-- Fallback Direct Link -->
              <p style="margin: 24px 0 8px 0; color: #94a3b8; font-size: 12px;">
                If the button above does not work, copy and paste this link into your browser:
              </p>
              <p style="margin: 0; word-break: break-all;">
                <a href="${resetUrl}" style="color: #2563eb; font-size: 12px; text-decoration: underline;">${resetUrl}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 24px 40px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0 0 6px 0; color: #64748b; font-size: 12px; font-weight: 600;">
                PRO SHOP – POS & Mobile Repair Management
              </p>
              <p style="margin: 0; color: #94a3b8; font-size: 11px;">
                This is an automated security email. Please do not reply directly to this message.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;
  }
}
