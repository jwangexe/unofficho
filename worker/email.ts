/** Account emails, sent through Resend (https://resend.com). See DEPLOY.md for the API key and DNS records. */

export interface EmailEnv {
  /** `npx wrangler secret put RESEND_API_KEY`. Without it, emails are logged instead of sent (local development). */
  RESEND_API_KEY?: string;
  /** The sender, on a domain verified in Resend. */
  EMAIL_FROM?: string;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** One short email with a single button-style link. Returns false if it could not be sent. */
export async function sendLinkEmail(
  env: EmailEnv,
  to: string,
  { subject, intro, action, url, outro }: { subject: string; intro: string; action: string; url: string; outro: string },
): Promise<boolean> {
  const text = `${intro}\n\n${action}: ${url}\n\n${outro}\n\nUnoffIChO · unofficho.org`;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#1f2a44;max-width:480px">
<p>${esc(intro)}</p>
<p><a href="${esc(url)}" style="display:inline-block;background:#0b6e5d;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">${esc(action)}</a></p>
<p style="color:#6b665c;font-size:14px">${esc(outro)}</p>
<p style="color:#6b665c;font-size:14px">UnoffIChO · unofficho.org</p></div>`;

  if (!env.RESEND_API_KEY) {
    console.log(`[email not sent: no RESEND_API_KEY] to ${to}: ${subject}\n${text}`);
    return false;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.EMAIL_FROM ?? 'UnoffIChO <accounts@unofficho.org>', to: [to], subject, text, html }),
  });
  if (!res.ok) console.error(`Resend ${res.status}: ${await res.text()}`);
  return res.ok;
}
