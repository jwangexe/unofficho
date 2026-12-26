/** Small HTTP helpers shared by the Worker's routes. No Cloudflare types, so the app's tests can import them. */

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });

export function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get('Cookie') ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

/** An HttpOnly cookie for this site only. `maxAge` 0 deletes it. */
export const cookie = (name: string, value: string, maxAge: number) =>
  `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

/**
 * Requests that change something must come from the site itself. Browsers always send Origin on a POST from
 * fetch; together with SameSite cookies this stops other sites from acting as a signed-in student.
 */
export function crossOrigin(request: Request): boolean {
  if (request.method === 'GET' || request.method === 'HEAD') return false;
  const origin = request.headers.get('Origin');
  return origin !== null && origin !== new URL(request.url).origin;
}

/** The JSON body as an object, or null if it is missing, malformed or too large. */
export async function body(request: Request, limit = 16_384): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get('Content-Length') ?? 0) > limit) return null;
  try {
    const text = await request.text();
    if (text.length > limit) return null;
    const v: unknown = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Only same-site paths, so a sign-in link cannot send someone to another website afterwards. No control characters:
 * browsers drop tabs and line breaks, which would turn "/<tab>/evil.example" into "//evil.example".
 */
export const safeNext = (next: unknown) =>
  // eslint-disable-next-line no-control-regex
  typeof next === 'string' && /^\/(?![/\\])[^\u0000-\u001f\u007f]*$/.test(next) ? next : '/calc';
