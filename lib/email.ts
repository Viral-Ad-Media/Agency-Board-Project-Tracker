// Transactional email. Resend is called over its REST API with fetch, so there
// is no SDK dependency; switching provider means changing sendEmail() only.

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const SEND_TIMEOUT_MS = 10_000;

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    if (process.env.NODE_ENV !== "production") {
      // Local development without an email provider: print the message so the
      // flow can still be exercised end to end.
      console.info(`[email:dev] To: ${message.to}\nSubject: ${message.subject}\n\n${message.text}`);
      return;
    }
    throw new Error("Email is not configured. Set RESEND_API_KEY and EMAIL_FROM.");
  }

  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend rejected the email (${response.status}): ${detail.slice(0, 300)}`);
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

export function passwordResetEmail({
  name,
  url,
  expiresInMinutes,
}: {
  name: string;
  url: string;
  expiresInMinutes: number;
}): Pick<EmailMessage, "subject" | "html" | "text"> {
  const firstName = name.trim().split(/\s+/)[0] ?? "";
  const greeting = firstName ? `Hi ${firstName},` : "Hi,";
  const validity = expiresInMinutes >= 60 && expiresInMinutes % 60 === 0
    ? `${expiresInMinutes / 60} hour${expiresInMinutes === 60 ? "" : "s"}`
    : `${expiresInMinutes} minutes`;

  const text = [
    greeting,
    "",
    `Someone asked to reset the password for your Agency Board account. Use this link within ${validity} to choose a new one:`,
    "",
    url,
    "",
    "If you didn't ask for this, ignore this email. Your password stays the same.",
    "",
    "Agency Board",
  ].join("\n");

  const safeUrl = escapeHtml(url);
  const html = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:#f4f5f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f8;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:12px;padding:32px;">
        <tr><td style="font-size:15px;font-weight:700;color:#4f46e5;padding-bottom:20px;">Agency Board</td></tr>
        <tr><td style="font-size:22px;font-weight:700;line-height:1.25;padding-bottom:12px;">Reset your password</td></tr>
        <tr><td style="font-size:15px;line-height:1.6;color:#374151;padding-bottom:24px;">
          ${escapeHtml(greeting)}<br><br>
          Someone asked to reset the password for your Agency Board account. Use the button below within ${validity} to choose a new one.
        </td></tr>
        <tr><td style="padding-bottom:24px;">
          <a href="${safeUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:8px;">Choose a new password</a>
        </td></tr>
        <tr><td style="font-size:13px;line-height:1.6;color:#6b7280;padding-bottom:8px;">
          If the button doesn't work, paste this link into your browser:<br>
          <a href="${safeUrl}" style="color:#4f46e5;word-break:break-all;">${safeUrl}</a>
        </td></tr>
        <tr><td style="font-size:13px;line-height:1.6;color:#6b7280;padding-top:16px;border-top:1px solid #e5e7eb;">
          If you didn't ask for this, ignore this email. Your password stays the same.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject: "Reset your Agency Board password", html, text };
}
