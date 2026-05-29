import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.core.config import settings

logger = logging.getLogger(__name__)


def _build_confirmation_html(name: str, subject: str, message: str) -> str:
    return f"""
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#f0fdfa;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdfa;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0"
             style="background:#ffffff;border-radius:12px;overflow:hidden;
                    box-shadow:0 4px 24px rgba(0,0,0,0.08);">
        <!-- Header -->
        <tr>
          <td style="background:#0f766e;padding:28px 40px;text-align:center;">
            <span style="color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.5px;">
              Medi<span style="color:#99f6e4;">Connect</span>
            </span>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:36px 40px;">
            <p style="margin:0 0 10px;font-size:16px;color:#111827;font-weight:600;">
              Hi {name},
            </p>
            <p style="margin:0 0 24px;font-size:14px;color:#6b7280;line-height:1.7;">
              Thank you for reaching out to MediConnect! We have received your message
              and our team will get back to you within <strong>24 hours</strong>.
            </p>
            <!-- Message summary box -->
            <div style="background:#f0fdfa;border:1px solid #ccfbf1;border-radius:8px;
                        padding:20px 24px;margin-bottom:28px;">
              <p style="margin:0 0 6px;font-size:12px;font-weight:600;
                         color:#0f766e;text-transform:uppercase;letter-spacing:0.6px;">
                Your message summary
              </p>
              <p style="margin:0 0 4px;font-size:13px;color:#374151;">
                <strong>Subject:</strong> {subject}
              </p>
              <p style="margin:6px 0 0;font-size:13px;color:#374151;line-height:1.6;">
                <strong>Message:</strong><br/>{message}
              </p>
            </div>
            <p style="margin:0;font-size:14px;color:#6b7280;line-height:1.7;">
              If your query is urgent, you can also reach us at
              <a href="mailto:support@mediconnect.health"
                 style="color:#0f766e;text-decoration:none;font-weight:600;">
                support@mediconnect.health
              </a>
              or call <strong>+1 (800) 123-4567</strong>.
            </p>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#f9fafb;border-top:1px solid #e5e7eb;
                     padding:18px 40px;text-align:center;">
            <p style="margin:0;font-size:12px;color:#9ca3af;">
              &copy; 2026 MediConnect &mdash; AI-Powered Healthcare Platform<br/>
              This is an automated confirmation. Please do not reply to this email.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
"""


def send_contact_confirmation(to_email: str, name: str, subject: str, message: str) -> bool:
    """Send a confirmation email to the user who submitted the contact form.
    Returns True on success, False if email is not configured or sending fails."""
    if not settings.EMAIL_USERNAME or not settings.EMAIL_PASSWORD:
        logger.warning("Email not configured — skipping confirmation email.")
        return False

    if (settings.EMAIL_USERNAME == "your_gmail@gmail.com"
            or settings.EMAIL_PASSWORD == "your_app_password_here"):
        logger.warning("Email credentials are placeholders — skipping confirmation email.")
        return False

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"We received your message — MediConnect"
        msg["From"] = f"{settings.EMAIL_FROM_NAME} <{settings.EMAIL_USERNAME}>"
        msg["To"] = to_email

        text_body = (
            f"Hi {name},\n\n"
            "Thank you for contacting MediConnect! We have received your message "
            "and will get back to you within 24 hours.\n\n"
            f"Subject: {subject}\n"
            f"Message: {message}\n\n"
            "— The MediConnect Team"
        )
        msg.attach(MIMEText(text_body, "plain"))
        msg.attach(MIMEText(_build_confirmation_html(name, subject, message), "html"))

        with smtplib.SMTP(settings.EMAIL_HOST, settings.EMAIL_PORT) as server:
            server.ehlo()
            server.starttls()
            server.login(settings.EMAIL_USERNAME, settings.EMAIL_PASSWORD)
            server.sendmail(settings.EMAIL_USERNAME, to_email, msg.as_string())

        logger.info(f"Confirmation email sent to {to_email}")
        return True

    except Exception as exc:
        logger.error(f"Failed to send confirmation email to {to_email}: {exc}")
        return False
