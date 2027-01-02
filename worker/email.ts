/** Account emails, sent through Resend (https://resend.com). See DEPLOY.md for the API key and DNS records. */

export interface EmailEnv {
  /** `npx wrangler secret put RESEND_API_KEY`. Without it, emails are logged instead of sent (local development). */
  RESEND_API_KEY?: string;
  /** The sender, on a domain verified in Resend. */
  EMAIL_FROM?: string;
}

const FROM = 'UnoffIChO <accounts@unofficho.org>';

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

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
    body: JSON.stringify({ from: env.EMAIL_FROM ?? FROM, to: [to], subject, text, html }),
  });
  if (!res.ok) console.error(`Resend ${res.status}: ${await res.text()}`);
  return res.ok;
}

export interface News {
  to: string;
  name: string;
  subject: string;
  /** Plain text. Web addresses become links, and {name} the person's name. */
  message: string;
  unsubscribe: string;
}

const LINK = /(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)'\]])/;
const named = (s: string, name: string) => s.replaceAll('{name}', () => name);

/** What Resend is sent for one person. */
export function newsEmail(env: EmailEnv, { to, name, subject, message, unsubscribe }: News) {
  const html = message
    // Links first, so a name cannot make one. With a capturing group, every second piece is a link.
    .split(LINK)
    .map((s, i) => (i % 2 ? `<a href="${esc(s)}" style="color:#0b6e5d">${esc(s)}</a>` : esc(named(s, name))))
    .join('');
  const why = 'You are getting this because this address was used to make an UnoffIChO account.';
  return {
    from: env.EMAIL_FROM ?? FROM,
    to: [to],
    subject: named(subject, name),
    text: `${named(message, name)}\n\n--\nUnoffIChO · unofficho.org\n${why}\nUnsubscribe: ${unsubscribe}`,
    html: `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#1f2a44;max-width:560px">
<div style="white-space:pre-wrap">${html}</div>
<p style="color:#6b665c;font-size:14px;margin-top:32px">UnoffIChO · unofficho.org<br>${why} <a href="${esc(unsubscribe)}" style="color:#6b665c">Unsubscribe</a></p></div>`,
    // The unsubscribe button mail apps show beside the sender (RFC 8058).
    headers: { 'List-Unsubscribe': `<${unsubscribe}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

/**
 * Up to 100 emails in one request. Null once sent, else what to tell the owner. The same `key` within a day is not sent
 * twice, so trying again after a lost reply is safe.
 */
export async function sendNews(env: EmailEnv, emails: News[], key?: string): Promise<string | null> {
  if (!env.RESEND_API_KEY) {
    console.log(
      `[${emails.length} not sent: no RESEND_API_KEY]\n${JSON.stringify(
        emails.map((e) => newsEmail(env, e)),
        null,
        2,
      )}`,
    );
    return 'Emails are not set up here (no RESEND_API_KEY), so nothing was sent.';
  }
  const res = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      ...(key && { 'Idempotency-Key': key }),
    },
    body: JSON.stringify(emails.map((e) => newsEmail(env, e))),
  });
  if (res.ok) return null;
  const said = await res.text();
  console.error(`Resend ${res.status}: ${said}`);
  if (said.includes('daily_quota_exceeded')) return 'Resend’s limit for today is used up. It starts again at midnight UTC.';
  if (said.includes('monthly_quota_exceeded')) return 'Resend’s limit for this month is used up.';
  return `Resend refused it (${res.status}). The reason is in the Worker’s logs.`;
}
