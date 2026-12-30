# Glowing Gel Landing Page (Astro + Tailwind CSS)

Static product landing page for **Glowing Gel** converted directly from the original HTML/CSS/JS website into Astro + TypeScript + Tailwind CSS while preserving 100% of the original design, Bengali content, tracking, and Google Apps Script order submission.

- **Price**: `৳890/-` (BDT 890)
- **Delivery**: Free delivery (`ডেলিভারি চার্জ ফ্রি!`) · Cash on Delivery
- **Build Output**: Static (`output: 'static'`)

## Project Structure

```text
├── public/
│   └── images/
│       ├── logo.png
│       └── product.jpg
├── src/
│   ├── components/
│   │   ├── Benefits.astro
│   │   ├── Header.astro
│   │   ├── Hero.astro
│   │   ├── OrderForm.astro
│   │   └── Pricing.astro
│   ├── layouts/
│   │   └── MainLayout.astro
│   ├── pages/
│   │   └── index.astro
│   ├── scripts/
│   │   └── order-form.ts
│   └── styles/
│       └── global.css
├── .env.example
├── astro.config.mjs
├── google-sheet-script.gs
├── package.json
└── tsconfig.json
```

## Setup & Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env` file from `.env.example` and fill in your configuration:
   ```env
   PUBLIC_META_PIXEL_ID=
   PUBLIC_TIKTOK_PIXEL_ID=
   PUBLIC_API_BASE_URL=http://localhost:5000
   PUBLIC_ORDER_URL=http://localhost:5000/api/orders
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```
5. Preview production build:
   ```bash
   npm run preview
   ```

## Tracking (Meta & TikTok Pixels)

- **Meta Pixel** (`PUBLIC_META_PIXEL_ID`): Fires `PageView` and `ViewContent` on page load, and `Purchase` (`{ content_name: 'Glowing Gel', value: 890, currency: 'BDT' }`) only after a confirmed `{ ok: true }` order response.
- **TikTok Pixel** (`PUBLIC_TIKTOK_PIXEL_ID`): Fires `page()` and `ViewContent` on page load, and `CompletePayment` (`{ content_name: 'Glowing Gel', value: 890, currency: 'BDT' }`) only after a confirmed `{ ok: true }` order response.
- Pixels are not initialized when their respective environment variable is empty, and duplicate initialization is guarded.

## Search and Social SEO

The public landing page uses `react-ssr-seo-toolkit` to build its canonical URL, description, robots directive, Open Graph and Twitter metadata, and safe JSON-LD for GlowGel, the website, and the fixed Glowing Gel product. The package's SEO validator runs during Astro rendering/build.

Static routes generate:

- `/sitemap.xml` with the public home page only.
- `/robots.txt` with the sitemap URL.

Admin and authentication layouts keep their existing `noindex, nofollow` directives. Update the product description and image together with the actual product content; do not add unverified ratings, availability, or medical claims to structured data.

## Order Form Validation & Protection

- Normalizes Bengali digits (`০-৯`) to ASCII (`0-9`), strips spaces/hyphens, and strips optional `+88` / `88` country prefix.
- Validates 11-digit Bangladesh mobile numbers matching `/^01[3-9]\d{8}$/`.
- Includes hidden honeypot field (`website`) to filter automated bot submissions.
- Prevents duplicate submissions while a request is in flight and disables the submit button after a confirmed order.

## Production setup for glowinggel.tech

The production frontend is a static Astro build. Copy `.env.production.example` to `.env.production` (or configure the same values in the hosting provider's build environment) before running `npm run build`:

```env
PUBLIC_API_BASE_URL=https://glowinggel.tech
PUBLIC_ORDER_URL=https://glowinggel.tech/api/orders
```

These are public frontend settings and are compiled into the generated site. Do not put database credentials, JWT secrets, or other server secrets in frontend environment variables.

The hosting platform must route `https://glowinggel.tech/api/*` to the Express backend **before** its static-site fallback, preserving the `/api` prefix. Serve both frontend and API over HTTPS. Configure DNS and TLS for `glowinggel.tech` and `admin.glowinggel.tech`. The admin app routes currently live under `/admin/*`; configure the admin hostname's root to redirect or rewrite to `/admin/`.

The backend's production environment is shown in `../glow-gel-backend/.env.production.example`. Configure it in the backend host's secret/environment settings, use managed PostgreSQL, and set `FRONTEND_URL=https://glowinggel.tech,https://admin.glowinggel.tech`. Apply committed migrations with `prisma migrate deploy` before starting the new backend version. Verify `https://glowinggel.tech/api/health` and `/api/health/database` after routing is active.

The host-specific proxy configuration cannot be supplied generically; its syntax depends on whether the site is deployed using Nginx, a static host rewrite, a CDN, or another platform.

## Dockploy deployment (separate apps)

Deploy this project as a Dockerfile app from the frontend project directory. The multi-stage [Dockerfile](./Dockerfile) builds the static site and serves it with Nginx on port `80`. Its defaults already build for `glowinggel.tech`; override the `PUBLIC_API_BASE_URL` and `PUBLIC_ORDER_URL` build arguments only if the API host changes.

For local Docker use, build the image and publish container port `80` on host port `8080`:

```sh
docker build -t glowing-gel .
docker run --rm -p 8080:80 glowing-gel
```

Then open `http://localhost:8080`. Change the left-hand port in `-p 8080:80` to use a different host port.

Attach both `glowinggel.tech` and `admin.glowinggel.tech` to the frontend app on port `80`. Nginx serves the public homepage on the root domain and redirects the admin subdomain root to `/admin/`.

The backend is a separate Dockploy app. Configure a higher-priority Dockploy/Traefik route for host `glowinggel.tech` plus path prefix `/api` to the backend port `5000`. Preserve the `/api` prefix so the Express routes match. This API route must take precedence over the frontend catch-all domain route.
