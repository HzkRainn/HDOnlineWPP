# HDOnlineWPP v2 — deployable starter

A static-first bilingual wallpaper catalogue with Cloudflare Pages Functions, D1 metadata, R2 object storage, SEO-rendered wallpaper detail pages, and a password-protected admin dashboard.

## Features
- Public wallpaper catalogue with search, category, device orientation and resolution filters.
- Individual server-rendered `/wallpaper/<slug>` pages with canonical URL, Open Graph, Twitter card, and ImageObject JSON-LD.
- Dynamic `/sitemap.xml` and `/robots.txt`.
- Admin login with HttpOnly/SameSite cookie, HMAC-signed 8-hour session, login attempt throttling.
- Admin upload with server-side file-signature checks (JPEG, PNG, WebP, AVIF) and configurable size cap.
- D1 metadata and R2 object storage; draft/publish, edit metadata/status, delete.
- Responsive dark/light theme, bilingual UI, desktop/mobile/ultrawide/square orientations.

## Important architecture notes
- Images are served from `PUBLIC_ASSETS_BASE_URL` (an R2 public development URL for testing or preferably a custom CDN domain). This avoids invoking a Pages Function for every image view/download.
- The project does not create Cloudflare resources or deploy itself. You must create the Pages project, D1 database, R2 bucket, bind them, and set secrets in your Cloudflare account.
- This is a starter, not a finished commercial platform. There is no payment checkout, user accounts, favorites sync, automated image moderation, image resizing pipeline, or guaranteed AdSense approval.

## Local setup
1. Install Node.js LTS.
2. `npm install`
3. Copy `.dev.vars.example` to `.dev.vars`; set a long unique `ADMIN_PASSWORD` and a random `SESSION_SECRET` of at least 32 characters.
4. Create a local D1 database state and apply schema: `npm run db:local`.
5. Edit `wrangler.toml`: for local dev, `database_id` still needs a syntactically valid value; use your real D1 ID after creating the remote DB. Bind local R2 with Wrangler CLI or configure a dev bucket in Wrangler.
6. Start: `npm run dev`.

For a clean local workflow, use Wrangler's `--d1 DB=<database-id>` and `--r2 WALLPAPERS` options or configure local bindings. Local R2 and D1 emulation may require Wrangler to create local state on first run.

## Cloudflare resources and deployment
1. Create a Cloudflare account.
2. Create an R2 Standard bucket named `hdonlinewpp-wallpapers`.
3. Enable public reads for testing via R2 `r2.dev`, or connect a custom domain for production. Set this base URL as `PUBLIC_ASSETS_BASE_URL`. Avoid using an unprotected public bucket URL for writes; uploads go through authenticated Functions.
4. Create a D1 database named `hdonlinewpp-db`. Copy its database ID into `wrangler.toml`.
5. Run `npx wrangler d1 execute hdonlinewpp-db --remote --file=migrations/0001_initial.sql`.
6. Create a Pages project connected to your GitHub repository. For this no-build static project, set build command empty and output directory `.` (or deploy using `npx wrangler pages deploy .`).
7. In Pages project Settings > Bindings, add D1 binding `DB` and choose `hdonlinewpp-db`; add R2 binding `WALLPAPERS` and choose `hdonlinewpp-wallpapers`. Redeploy after changing bindings.
8. Add secrets in Pages Settings > Variables and Secrets: `ADMIN_PASSWORD` and `SESSION_SECRET`. Set variables `SITE_URL`, `PUBLIC_ASSETS_BASE_URL`, and `MAX_UPLOAD_MB=15` for production and preview environments as appropriate.
9. Deploy. Open `/admin/`, sign in, upload one test wallpaper, publish it, then verify homepage, detail page, direct image URL, sitemap and robots.
10. Once you own a domain, connect it to Pages and preferably configure an R2 custom domain such as `cdn.yourdomain.com`. Update `SITE_URL` and `PUBLIC_ASSETS_BASE_URL`, redeploy, and update canonical URL configuration.

## API
- `GET /api/wallpapers?q=&category=&orientation=&resolution=&page=1&limit=24`
- `POST /api/admin/login` JSON `{ "password": "..." }`
- `POST /api/admin/logout`
- `GET /api/admin/me`
- `GET /api/admin/wallpapers` (admin session)
- `POST /api/admin/wallpapers` multipart form: file, title_id, title_en, description_id, description_en, category, orientation, resolution, width, height, generator, prompt, license, status
- `PATCH /api/admin/wallpapers/<id>` JSON metadata/status fields
- `DELETE /api/admin/wallpapers/<id>`
- `POST /api/download/<slug>` increments download count

## Security and operations before launch
- Use a unique strong admin password and 32+ character random session secret. Never commit `.dev.vars` or secrets.
- Add Cloudflare Turnstile or equivalent protection if login endpoint receives abuse; current throttle is D1-backed per IP hash.
- Restrict admin access further if desired (Cloudflare Access), enable backups/export for D1 metadata, and monitor R2 storage/operations and Workers request quotas.
- Upload only files you have rights to distribute. Keep generator name/version, prompts, generation date, and the actual commercial-use terms. AI output is not automatically copyright-free.
- The upload validator checks file signatures and size, but does not perform malware scanning, content moderation, EXIF removal, or image transcoding. Process images before uploading and strip sensitive metadata.
- Add image derivatives (thumbnail/WebP/AVIF) and responsive `srcset` as the library grows.
- Customize Privacy, Terms, About and Contact pages before public launch. Add accurate AdSense disclosures and consent management if applicable.
- Check Cloudflare's current free-tier quotas and terms. Free plans have limits; traffic spikes can exceed Functions quotas even if static asset delivery remains available.

## Known next improvements
1. Add admin edit form for all metadata fields (current dashboard supports publish/unpublish/delete; API supports PATCH).
2. Add thumbnail generation / image processing.
3. Add true localized detail route content and translated SEO metadata.
4. Add per-image license page and takedown workflow.
5. Add download analytics and anti-abuse controls.
6. Add AdSense only after meaningful original content and policy pages are complete.
