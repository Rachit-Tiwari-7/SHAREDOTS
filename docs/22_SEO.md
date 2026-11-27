# 22. SEO & Google Search Console Indexing Guide (`22_SEO.md`)

Step-by-step guide to keeping **Sharedots** (`https://sharedots.vercel.app/`) properly configured, verified, and indexed across all public web routes in Google Search Console.

---

## 1. SEO Architecture in `apps/web-frontend`

| File | Responsibility |
|---|---|
| [`apps/web-frontend/src/lib/siteConfig.ts`](../apps/web-frontend/src/lib/siteConfig.ts) | Resolves canonical `getSiteUrl()` from `NEXT_PUBLIC_SITE_URL`, `SITE_URL`, `VERCEL_PROJECT_PRODUCTION_URL`, or `VERCEL_URL` (default fallback: `https://sharedots.dev`) |
| [`apps/web-frontend/src/app/layout.tsx`](../apps/web-frontend/src/app/layout.tsx) | Root OpenGraph, Twitter Card, canonical `metadataBase`, `robots` (`index: true`), and optional `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` `<meta>` tag |
| [`apps/web-frontend/src/app/how-it-works/layout.tsx`](../apps/web-frontend/src/app/how-it-works/layout.tsx) | Dedicated page title, description, canonical `/how-it-works`, and OpenGraph tags for the RemoteDots AI showcase |
| [`apps/web-frontend/src/app/animated-explainer/layout.tsx`](../apps/web-frontend/src/app/animated-explainer/layout.tsx) | Dedicated page title, description, canonical `/animated-explainer`, and OpenGraph tags for the GSAP ScrollTrigger walkthrough |
| [`apps/web-frontend/src/app/robots.ts`](../apps/web-frontend/src/app/robots.ts) | Serves `/robots.txt` allowing public routes while disallowing `/dashboard`, `/home`, `/sessions`, `/api/`, `/confirm-account`, `/forgot-password`, `/reset-password`, and `/verify-mfa` |
| [`apps/web-frontend/src/app/sitemap.ts`](../apps/web-frontend/src/app/sitemap.ts) | Generates `/sitemap.xml` listing all public indexable URLs |
| [`apps/web-frontend/public/google6efec3a8c0dabd85.html`](../apps/web-frontend/public/google6efec3a8c0dabd85.html) | Persistent Google Search Console HTML ownership verification file for `https://sharedots.vercel.app/` *(keep committed across all deployments)* |

> **Note:** [`apps/web-frontend/src/middleware.ts`](../apps/web-frontend/src/middleware.ts) excludes static filenames containing extensions (`.*\\..*`) so `/google6efec3a8c0dabd85.html`, `/sitemap.xml`, `/robots.txt`, and `/manifest.webmanifest` are served directly with `HTTP 200`.

---

## 2. Public URLs Indexed vs. Excluded

### Publicly Indexed (`sitemap.xml`)

| URL | Priority | Purpose |
|---|---|---|
| `/` | `1.0` | Landing page, Distributed Compute overview, `#features`, `#platform`, `#download` installers |
| `/how-it-works` | `0.9` | Interactive RemoteDots AI desktop/mobile architecture, connectivity, 33 tools, skills & security |
| `/animated-explainer` | `0.8` | GSAP ScrollTrigger & Lenis animated RemoteDots AI workflow walkthrough |
| `/signup` | `0.7` | Account creation & email verification onboarding |
| `/login` | `0.6` | Account sign-in |

### Explicitly Blocked from Indexing (`robots.txt`)

- Control plane & authenticated views: `/dashboard`, `/home`, `/sessions`
- API & proxy endpoints: `/api/*`
- Auth utility steps: `/confirm-account`, `/forgot-password`, `/reset-password`, `/verify-mfa`

---

## 3. Step-by-Step: Adding & Indexing on Google Search Console

### Step 1 — Set Recommended Vercel Environment Variable
In **Vercel → Project Settings → Environment Variables**, set:
```env
NEXT_PUBLIC_SITE_URL=https://sharedots.vercel.app
```
*(Optional alternative if also using HTML `<meta>` tag verification alongside the verification file: `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=<token>`.)*

### Step 2 — Add the Property in Google Search Console
1. Open [Google Search Console](https://search.google.com/search-console) → **Add property**.
2. Choose the **URL prefix** option on the right *(do not use the Domain option unless verifying a custom root domain via DNS TXT records)*.
3. Enter `https://sharedots.vercel.app/` and click **CONTINUE**.
4. Verify via **HTML file** (`google6efec3a8c0dabd85.html` is already deployed at `https://sharedots.vercel.app/google6efec3a8c0dabd85.html`) and click **VERIFY**.

### Step 3 — Confirm Live Deployment Endpoints
Verify these endpoints return `HTTP 200` on production:
```powershell
curl.exe -s -o NUL -w "VERIFY=%{http_code}`n" https://sharedots.vercel.app/google6efec3a8c0dabd85.html
curl.exe -s https://sharedots.vercel.app/robots.txt
curl.exe -s https://sharedots.vercel.app/sitemap.xml
```

### Step 4 — Submit the Sitemap
1. In the Search Console sidebar, open **Indexing → Sitemaps**.
2. Under **Add a new sitemap**, enter `sitemap.xml`.
3. Click **SUBMIT** and confirm the status updates to **Success**.

### Step 5 — Request Indexing for Every Public Page
To trigger immediate Googlebot crawling instead of waiting for automatic sitemap discovery:
1. Paste each URL below into the top **Inspect any URL in "https://sharedots.vercel.app/"** bar:
   - `https://sharedots.vercel.app/`
   - `https://sharedots.vercel.app/how-it-works`
   - `https://sharedots.vercel.app/animated-explainer`
   - `https://sharedots.vercel.app/signup`
   - `https://sharedots.vercel.app/login`
2. Click **TEST LIVE URL** to confirm live rendering succeeds (`200`, no crawl blocks).
3. Click **REQUEST INDEXING** for each page.

---

## 4. Checklist Whenever Adding New Public Routes

1. Add the route constant to `APP_ROUTES` in [`apps/web-frontend/src/lib/routes.ts`](../apps/web-frontend/src/lib/routes.ts).
2. Export Server Component `metadata` (`title`, `description`, `alternates.canonical`, `openGraph`) in the route's `page.tsx` or `layout.tsx`.
3. Add the route entry to [`apps/web-frontend/src/app/sitemap.ts`](../apps/web-frontend/src/app/sitemap.ts) (if public) or `disallow` in [`apps/web-frontend/src/app/robots.ts`](../apps/web-frontend/src/app/robots.ts) (if private).
4. Verify `pnpm --dir apps/web-frontend typecheck && pnpm --dir apps/web-frontend test`, push to `main`, wait for Vercel deploy, and run **URL Inspection → Request Indexing** for the new URL.
