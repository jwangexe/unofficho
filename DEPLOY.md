# Deploying UnoffIChO

UnoffIChO is a site built into `dist/` by `npm run build`, plus a small Cloudflare Worker (`worker/`) with a D1 database for accounts, progress and suggestions. This guide uses **Cloudflare** (a Worker serving static files, which is what the dashboard's *Create* button sets up), with the custom domain **unofficho.org**.

## 1. Check the build locally

```bash
npm ci
```

```bash
npm test
```

```bash
npm run build
```

```bash
npx vite preview
```

Open the URL `vite preview` prints. This is the production build, including the service worker. For the mobile smoke tests (they build and serve the app themselves):

```bash
npm run e2e
```

## 2. Create the Cloudflare project

1. Sign in to the [Cloudflare dashboard](https://dash.cloudflare.com) and open **Workers & Pages → Create → Import a repository** (Connect to Git).
2. Authorise GitHub and pick the **jwangexe/unofficho** repository (it can stay private).
3. Set up the build:

   | Setting | Value |
   | --- | --- |
   | Project name | `unofficho` (must match `name` in `wrangler.jsonc`) |
   | Production branch | `main` |
   | Build command | `npm run build` |
   | Deploy command | `npx wrangler deploy` |
   | Environment variable | `NODE_VERSION` = `24` |

4. **Save and Deploy.** The first build gives you a `https://unofficho.<your-subdomain>.workers.dev` address. Check that it works before adding the domain.

From then on, every push to `main` deploys to production.

A push to any other branch builds a preview with its own address instead (`previews` in `wrangler.jsonc`). It has no database, so sign-in and the pages that need an account do not work there.

How the files are served:

- **`wrangler.jsonc`** tells Cloudflare to serve `dist/`. Every request except the hashed files in `/assets/` goes through the Worker first (`run_worker_first`), which serves the file if there is one, the app shell (`index.html`) for client-only routes such as `/calc` and `/progress`, and `dist/404.html` with status 404 for anything else (`worker/pages.ts`). A new client-only route must be added to `APP_ROUTE` there, or it will 404 when opened directly. Do **not** add a `_redirects` file with `/* /index.html 200`: Workers rejects it as an infinite loop.
- **`public/_headers`** (copied into `dist/`) caches the hashed files in `/assets/` for a year. It always revalidates `index.html`, `sw.js`, `registerSW.js` and the manifest, so users never get stuck on an old version. It also adds a few standard security headers.

### Alternative: deploy from your machine

No Git connection needed. Log in once with `npx wrangler login`, then:

```bash
npm run build
```

```bash
npx wrangler deploy
```

To check the configuration without uploading anything, use `npx wrangler deploy --dry-run`.

## 3. Connect unofficho.org

A bare domain (`unofficho.org` with no `www.`) can only point to your Cloudflare project if **Cloudflare runs the domain's DNS**. That is the simplest set-up.

1. **Register the domain.** Buy it through Cloudflare Registrar (dashboard → *Domain Registration*), or at any registrar.
2. **Hand DNS to Cloudflare** (skip this if you bought it from Cloudflare):
   - dashboard → *Add a site* → enter `unofficho.org` → Free plan
   - Cloudflare shows two nameservers; at your registrar, replace the existing nameservers with those two
   - wait until Cloudflare marks the site **Active** (minutes to a day)
3. **Attach the domain to the project:** your project → **Settings → Domains & Routes → Add → Custom domain** → `unofficho.org`. Cloudflare adds the DNS record and issues the HTTPS certificate itself.
4. **Add `www` as well:** repeat step 3 for `www.unofficho.org`.
5. **Redirect `www` to the bare domain**, so there is one canonical address:
   - zone `unofficho.org` → **Rules → Redirect Rules → Create rule**
   - if *Hostname* equals `www.unofficho.org`, redirect dynamically to `concat("https://unofficho.org", http.request.uri.path)`
   - status **301**, preserve query string
6. **HTTPS:** under **SSL/TLS → Edge Certificates**, turn on **Always Use HTTPS**.

DNS and the certificate usually take a few minutes; allow up to 24 hours.

Custom domains on Cloudflare need the domain's DNS to be on Cloudflare (step 2). If you keep DNS elsewhere, use the `workers.dev` address, or move the DNS.

## Suggestions from friends

The speech-bubble button at the top of every screen lets anyone send a suggestion. Each one goes to a **D1 database** called `unofficho-feedback`, attached to the same Cloudflare project. The Worker in `worker/index.ts` handles `/api/suggestions`.

**One-time setup:**

1. **The database.** The first deploy after this change creates `unofficho-feedback` for you, because `wrangler.jsonc` names it without an ID and Wrangler provisions it automatically. The table inside is created on the first suggestion. If that deploy fails while creating the database, create it yourself and paste the `database_id` it prints into `wrangler.jsonc`:

   ```bash
   npx wrangler d1 create unofficho-feedback
   ```

2. **Your inbox password.** In the dashboard, open your project, then **Settings → Variables and Secrets → Add**. Choose type **Secret**, name it `ADMIN_TOKEN`, and give it a long password only you know. Alternatively, run:

   ```bash
   npx wrangler secret put ADMIN_TOKEN
   ```

**Reading suggestions:**

- **In the app:** open `https://<your site>/inbox` and enter that password. It is remembered on that device. You can filter by type and download a CSV. Without the password, or an account given access (below), the server returns nothing.
- **In the dashboard:** **Storage & Databases → D1 → unofficho-feedback → Explore data → suggestions**. You can also run SQL in the console, e.g. `SELECT * FROM suggestions ORDER BY id DESC`.

**Stats:** the same password opens `https://<your site>/stats`: students, countries, active students and time in the app.

**Review mode:** the same password opens `https://<your site>/review`, for checking content accuracy on your phone. See CONTENT.md.

**A super admin:** opens every tool from the **Admin** tab without the password, and chooses who else may use them. Sign in to your own account, open `/review`, enter the password, and press **Make this account a super admin**. Or, once the account exists and its email is confirmed, run this in the D1 console:

```sql
UPDATE users SET admin = 1 WHERE email = '…' AND email_verified = 1
```

Use `admin = 0` to take it back. A super admin cannot make another from the app.

**Giving other people access:** in **Admin → People**, enter the email of someone's account and tick what they can open (**Suggestions**, **Stats**) and which levels they may review. They need to have signed up and confirmed the email first. Taking it away works from their next request. What reviewers find appears on `/review` under **From reviewers** and in the export.

**What is stored:** the type, the message, the optional name or contact, the app page it was sent from, and the time. No IP address and no progress data are stored with it.

**Limits:** one network can send 30 suggestions, make 60 accounts, ask for 20 password resets and ask for 30 new confirmation emails an hour (`worker/limit.ts`). They are high because a school can share one address. The count is kept under a hash of the address. It lasts an hour, and is deleted at the next such request after that.

**Trying it locally:** run `npm run build`, then `npx wrangler dev`. This serves the app and the API at <http://localhost:8787> with a local copy of D1. Put `ADMIN_TOKEN=…` in a `.dev.vars` file, which git ignores.

## Accounts

Practice (Calculations, Reagents, Progress, Settings) needs an account; the Book, guides, worked examples and the
homepage stay public. Accounts, sessions and each student's progress live in the same D1 database as suggestions, in
tables the Worker creates on first use (`worker/db.ts`). The code is in `worker/auth.ts` and `worker/progress.ts`;
the app's side is in `src/features/account/`.

Email and password works as soon as it is deployed. Two things need setting up once:

**1. Sending emails (Resend).** Without this, sign-up still works but no confirmation or password-reset emails are
sent, so a student who forgets their password is stuck.

1. Create an account at resend.com and add the domain `unofficho.org` (Domains → Add domain).
2. Resend lists three or four DNS records (SPF, DKIM, and optionally DMARC). Add each in Cloudflare under
   **DNS → Records**, then click **Verify** in Resend. It usually takes a few minutes.
3. Create an API key (API Keys → Create, "Sending access" only) and store it in the Worker:

   ```bash
   npx wrangler secret put RESEND_API_KEY
   ```

   Emails come from `UnoffIChO <accounts@unofficho.org>`. To change that, set a plain variable `EMAIL_FROM`
   (dashboard → Settings → Variables and Secrets).

   **Emailing users:** Admin → Users (super admins only) sends through the same key. Resend's free plan allows 100 emails a
   day and 3,000 a month, sign-up and password emails included, so a large send can stop new students confirming their
   address that day. People who unsubscribe (`news_off` in `users`) are never sent one. Unconfirmed addresses can be, but wrong
   ones bounce, and many bounces can make Resend pause all sending, password resets included.

**2. Google sign-in (optional).** The "Continue with Google" button only appears once both secrets below are set.

1. In console.cloud.google.com, create a project and open **Google Auth Platform** (search for it). On first use it asks
   for the app name (UnoffIChO), your support email and the audience: choose **External**.
2. **Branding:** home page `https://unofficho.org`, privacy policy `https://unofficho.org/privacy`, authorised domain
   `unofficho.org`. Deploy first, so that the privacy page is live.
3. **Audience → Publish app.** The app only asks for `openid`, `email` and `profile`, which need no review. Until Google has
   verified the branding, its consent screen shows the domain rather than the app's name; sign-in works either way.
4. **Clients → Create client → Web application.** Add these authorised redirect URIs exactly (the second is for local testing):
   - `https://unofficho.org/api/auth/google/callback`
   - `http://localhost:8787/api/auth/google/callback`
5. Google shows the client secret **only once**. Store both values straight away:

   ```bash
   npx wrangler secret put GOOGLE_CLIENT_ID
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   ```

   To try it locally, also add `GOOGLE_CLIENT_ID=…` and `GOOGLE_CLIENT_SECRET=…` to `.dev.vars` (never committed), and use
   the site at `http://localhost:8787`. `redirect_uri_mismatch` means the address in step 4 differs; changes there can take
   a few minutes or more to apply.

**Looking at accounts:** D1 → unofficho-feedback → `users` (no passwords: only salted hashes) and `progress`
(gzipped, base64). To remove someone by hand: delete their rows from `sessions`, `email_tokens`, `progress`,
`usage` and `reviews` (`user_id` = their `id`), then their row in `users`. Students can do this themselves from Settings → Delete account.

**Trying it locally:** `npm run build`, then `npx wrangler dev`. Without `RESEND_API_KEY` in `.dev.vars`, emails are
printed in the terminal instead, links included.

## 4. Check the live site

- [ ] `https://unofficho.org` loads, and `https://www.unofficho.org/book` redirects to `https://unofficho.org/book`
- [ ] Opening a deep link directly (e.g. `/book/diels-alder`) works
- [ ] The footer and the About screen show the disclaimer
- [ ] On a phone, **Add to Home Screen** installs "UnoffIChO" with its own icon. It opens full-screen.
- [ ] After one visit, switch on aeroplane mode and reopen the app. Every section still works.
- [ ] Chrome DevTools → **Lighthouse** (mobile) reports no major accessibility or best-practice issues

## 5. Updating

Push to `main`. Cloudflare rebuilds and deploys in a minute or two. Anyone online gets the new version the next time they open or reload the app. The service worker shows its saved copy only when they are offline, the server fails, or a page takes over 3 seconds; it downloads the new version for that copy in the background.

To roll back, open the project's **Deployments** list and roll back to an earlier version.

## 6. Get found on search engines

The build pre-renders the public pages (Home, About, Calculations, Reagents, the Book, guides, worked examples, worksheets, privacy and the like) into their own HTML files (`scripts/prerender.ts`), each with its own title, description and structured data, and writes `sitemap.xml`. After the first deploy:

1. **Google Search Console** (search.google.com/search-console): add a **Domain** property for `unofficho.org`. It asks for a DNS TXT record; add it in Cloudflare under **DNS → Records**, then click Verify.
2. In Search Console, open **Sitemaps** and submit `https://unofficho.org/sitemap.xml`.
3. Use **URL inspection** on the home page and a Book page, then **Request indexing**.
4. **Bing Webmaster Tools** (bing.com/webmasters): sign in and choose **Import from Google Search Console**. Bing also feeds DuckDuckGo and several AI search tools.

New Book pages join the sitemap automatically on the next deploy. Links from other sites (school chemistry pages, olympiad communities) matter more for ranking than anything on the site itself.

## Notes

- **Privacy.** The site has no analytics or adverts. Accounts store an email, a display name, a password hash (or a Google ID), a country, how the student found the app, their progress and daily minutes of use; the one cookie is the sign-in session. The public /privacy page says this in plain words: keep it in step with any change to what is stored.
- **Branding.** UnoffIChO is unofficial. Keep the disclaimer in the footer and on the About screen, and don't use olympiad logos in the icon or the store listing.
- **Other hosts.** A static host can serve `dist/`, but without the Worker there are no accounts or suggestions, so practice cannot be used. On Netlify or classic Cloudflare Pages, add `public/_redirects` containing `/* /index.html 200` for the SPA fallback (`_headers` works as is). On Vercel or GitHub Pages, configure an SPA fallback to `index.html` and the same caching rules instead.
