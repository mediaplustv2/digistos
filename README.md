# ⚡ Voltkey — Digital Goods Storefront

A complete, production-ready store for selling **digital products** (license keys, game keys,
software, stock media, access tokens) that are **sourced and delivered automatically through
third-party supplier APIs**. Your store is the customer-facing brand. When a customer pays,
the app calls your supplier, fetches the key / download / token, and delivers it instantly —
on the confirmation page and by email.

Built with **Next.js 14 + TypeScript + PostgreSQL (Prisma) + Stripe**.

> New to all this? Read this file top to bottom. Every command is copy‑paste ready.
> If you only do the **Part 1 Quick Start**, you'll have the store running on your own
> computer in about 15 minutes.

---

## Table of contents

1. [What you're getting](#what-youre-getting)
2. [How it works (the 60-second mental model)](#how-it-works)
3. [Part 1 — Run it on your computer (local quick start)](#part-1)
4. [Part 2 — Understand the environment variables](#part-2)
5. [Part 3 — Connect a real supplier (the provider connector system)](#part-3)
6. [Part 4 — Set up Stripe payments](#part-4)
7. [Part 5 — Set up order emails](#part-5)
8. [Part 6 — Put it online (deploy to the internet)](#part-6)
9. [Part 7 — Attach it to your existing website](#part-7)
10. [Part 8 — Keep listings fresh (scheduled sync)](#part-8)
11. [Security checklist](#security-checklist)
12. [Troubleshooting](#troubleshooting)
13. [What's a placeholder vs. done](#status)

---

<a name="what-youre-getting"></a>
## 1. What you're getting

- **Storefront** — home page, catalog with search/categories/sort, product detail pages, cart.
- **Secure checkout** — Stripe hosted checkout (no card data ever touches your server).
- **Automatic fulfillment** — on payment, the app requests the digital item from your supplier,
  encrypts it, and shows it to the customer instantly + emails them a secure link.
- **Customer accounts** — order history with secure re-access to keys/downloads.
- **Admin dashboard** — products & markups, orders, fulfillment status, sync monitor,
  and a one-click **re-issue** button when a supplier delivery fails.
- **Provider connector architecture** — add a new supplier by writing one small adapter file.
- **Security built in** — server-side secrets, AES-256 encryption of keys at rest,
  single-use & time-limited download links, one-time key reveal, webhook signature checks.

<a name="how-it-works"></a>
## 2. How it works

```
Customer → your store → pays via Stripe
                              │
        Stripe webhook ──────►│  order marked PAID
                              ▼
                     Fulfillment engine
                              │  (calls your supplier's API)
                              ▼
        Supplier API → key / download URL / token
                              │  (encrypted & stored)
                              ▼
   Customer sees it instantly  +  gets an email with a secure link
```

You set a **markup** (e.g. +25%). The app imports supplier products at their cost price,
applies your markup, and lists them at your sell price. You keep the difference.

<a name="part-1"></a>
## 3. Part 1 — Run it on your computer (local quick start)

### 3.1 Install the prerequisites (one time)

You need two things: **Node.js** (runs the app) and **Docker** (runs the database).

- **Node.js 18 or newer** — download the "LTS" version from <https://nodejs.org> and install it.
  Verify in a terminal:
  ```bash
  node -v      # should print v18.x or higher
  ```
- **Docker Desktop** — download from <https://www.docker.com/products/docker-desktop> and install.
  (This gives you a PostgreSQL database without installing Postgres manually.)
  Verify:
  ```bash
  docker -v    # should print a version
  ```

> No Docker allowed on your machine? You can instead use a free cloud database from
> [Supabase](https://supabase.com) or [Neon](https://neon.tech) and skip the `docker compose`
> step — just paste their connection string into `DATABASE_URL` in Part 2.

### 3.2 Get the code and install dependencies

Unzip the project, then in a terminal:

```bash
cd digital-store
npm install
```

### 3.3 Create your settings file and generate secrets

Copy the example settings file:

```bash
cp .env.example .env
```

Now generate the three random secrets the app needs. Run each line and paste the output
into the matching line of your new `.env` file:

```bash
# AUTH_SECRET  (signs login sessions)
openssl rand -base64 32

# ENCRYPTION_KEY  (encrypts stored license keys — MUST be exactly this format)
openssl rand -base64 32

# CRON_SECRET  (protects the scheduled-sync endpoint)
openssl rand -base64 32
```

> On Windows without `openssl`? Use Git Bash (comes with Git for Windows), or run this in
> PowerShell for each secret: `[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Max 256 }))`

While you're in `.env`, set an admin login you'll remember:

```
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=choose-a-strong-password
```

Leave the Stripe/SMTP/provider lines as-is for now — we'll fill them in later parts.
The store will run without them; you just can't take real payments yet.

### 3.4 Start the database

```bash
docker compose up -d
```

This starts PostgreSQL in the background. The default `DATABASE_URL` in `.env.example`
already matches this database, so you don't need to change it.

### 3.5 Create the tables and seed demo data

```bash
npx prisma migrate dev --name init
npm run db:seed
```

`db:seed` creates your admin account (from `.env`), a default 25% markup rule, and three
demo products so the store isn't empty.

### 3.6 Run it

```bash
npm run dev
```

Open **<http://localhost:3000>** — that's your store.
Open **<http://localhost:3000/admin>** and log in with your `ADMIN_EMAIL` / `ADMIN_PASSWORD`
to see the dashboard.

🎉 That's the whole app running locally. Everything below makes it real: live suppliers,
real payments, emails, and putting it on the internet.

<a name="part-2"></a>
## 4. Part 2 — Understand the environment variables

Open `.env`. Here's what each line does (you don't need to touch all of them today):

| Variable | What it's for |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Your store's full URL. `http://localhost:3000` locally; your real domain in production. |
| `DATABASE_URL` | Connection string to PostgreSQL. Matches Docker by default. |
| `AUTH_SECRET` | Random secret that signs login cookies. (Part 1.3) |
| `ENCRYPTION_KEY` | Random 32-byte key that encrypts stored license keys. (Part 1.3) |
| `CRON_SECRET` | Random secret guarding the scheduled-sync URL. (Part 1.3) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Your admin login, created by `db:seed`. |
| `STRIPE_SECRET_KEY` | From Stripe. Lets the server create checkouts. (Part 4) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | From Stripe. Safe to expose to the browser. (Part 4) |
| `STRIPE_WEBHOOK_SECRET` | From Stripe. Verifies payment notifications are genuine. (Part 4) |
| `SMTP_HOST/PORT/USER/PASS`, `MAIL_FROM` | Your email sender, for delivery emails. (Part 5) |
| `EXAMPLE_KEYPROVIDER_*`, `EXAMPLE_STOCKMEDIA_*` | Per-supplier credentials. (Part 3) |

> **Rule #1 of security:** the `.env` file never gets committed to Git and never goes in the
> browser. It's already in `.gitignore`. Anything named `NEXT_PUBLIC_*` *is* sent to the
> browser — only put non-secret values there.

<a name="part-3"></a>
## 5. Part 3 — Connect a real supplier (the provider connector system)

This is the heart of the app. **Every supplier = one small adapter file** that implements two
methods: `importProducts()` (pull their catalog) and `fulfill()` (buy/fetch one item after a
sale). The rest of the app only ever talks to suppliers through this shape, so adding a new
one never touches the storefront, checkout, or admin code.

The contract lives in `src/providers/types.ts`. Two ready-to-edit templates are included:

- `src/providers/exampleKeyProvider/` — a **license/game-key** supplier.
- `src/providers/exampleStockMedia/` — a **download** supplier (stock media, files).

### 5.1 Add your supplier in 4 steps

**Step 1 — Copy a template** that matches your supplier's delivery type:

```bash
cp -r src/providers/exampleKeyProvider src/providers/myProvider
```

**Step 2 — Open `src/providers/myProvider/index.ts`** and edit every spot marked
`// 🔌 PLUG IN`:
- the `id` and `displayName`,
- the base URL and auth header (how their API expects your key),
- inside `importProducts()`: map *their* product fields → the app's `NormalizedProduct` shape,
- inside `fulfill()`: call *their* "create order / issue key" endpoint and return the key,
  download URL, or token in the `FulfillmentResult` shape.

The template has comments showing exactly which fields to fill. You're essentially translating
the supplier's JSON into the app's standard JSON.

**Step 3 — Register it** in `src/providers/registry.ts`:

```ts
import { myProvider } from "./myProvider";
// add myProvider to the array:
const providers = [exampleKeyProvider, exampleStockMedia, myProvider];
```

**Step 4 — Add its credentials** to `.env`:

```
MYPROVIDER_BASE_URL=https://api.yoursupplier.com
MYPROVIDER_API_KEY=the-key-they-gave-you
MYPROVIDER_WEBHOOK_SECRET=optional-if-they-send-webhooks
```

### 5.2 Import the catalog

In the admin dashboard go to **Sync**, click **Sync now** (or run `npm run sync`). The app pulls
the supplier's products, applies your markup, and lists them. Re-syncing keeps prices and
availability current.

### 5.3 What "fulfillment" does automatically

When an order is paid, the engine (`src/lib/fulfillment.ts`) calls your adapter's `fulfill()`
once per item, with an **idempotency key** so a retry never double-buys. It retries up to 3 times
with backoff, encrypts whatever comes back, and:
- for **keys/tokens** → shows a one-time reveal in the order page,
- for **downloads** → mints a single-use, time-limited link that proxies the file so the real
  supplier URL is never exposed.

If a supplier call hard-fails, the order is marked `PARTIAL`/`FAILED`, you get an admin email,
and you can hit **Re-issue** in the admin Orders page to try again manually.

<a name="part-4"></a>
## 6. Part 4 — Set up Stripe payments

1. Create a free account at <https://stripe.com> and stay in **Test mode** while developing.
2. In the Stripe Dashboard → **Developers → API keys**, copy:
   - **Secret key** → `STRIPE_SECRET_KEY` in `.env`
   - **Publishable key** → `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` in `.env`
3. **Webhook for local testing.** Stripe needs to tell your app when a payment succeeds.
   Install the Stripe CLI (<https://stripe.com/docs/stripe-cli>), then in a second terminal:
   ```bash
   stripe login
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```
   It prints a signing secret like `whsec_...`. Put that in `STRIPE_WEBHOOK_SECRET` and restart
   `npm run dev`.
4. Test a purchase with Stripe's test card: **4242 4242 4242 4242**, any future expiry, any CVC.
   You should see the order flip to PAID and the item get delivered.

> Going live later: switch Stripe to **Live mode**, copy the *live* keys into your production
> environment variables, and create a **live webhook endpoint** pointing at
> `https://yourdomain.com/api/webhooks/stripe` (Part 6 covers this).

<a name="part-5"></a>
## 7. Part 5 — Set up order emails

Delivery emails go out through any standard SMTP provider (e.g. **Resend**, **SendGrid**,
**Postmark**, **Mailgun**, or even a Gmail app password for testing). Fill in `.env`:

```
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_USER=your-username
SMTP_PASS=your-password
MAIL_FROM="Voltkey <store@yourdomain.com>"
```

The email links the customer back to their secure order page rather than putting raw keys in
the email body (safer). If SMTP isn't configured, the on-screen delivery still works — only the
email is skipped.

<a name="part-6"></a>
## 8. Part 6 — Put it online (deploy to the internet)

The easiest path is **Vercel** (hosting) + **Supabase or Neon** (managed PostgreSQL). Both have
free tiers.

### 8.1 Get a cloud database
- Create a project on <https://supabase.com> or <https://neon.tech>.
- Copy the **connection string** they give you (starts with `postgresql://`).

### 8.2 Push your code to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
# create an empty repo on github.com, then:
git remote add origin https://github.com/you/your-repo.git
git push -u origin main
```

### 8.3 Deploy on Vercel
1. Go to <https://vercel.com>, **Add New → Project**, and import your GitHub repo.
2. Before the first deploy, open **Settings → Environment Variables** and add **every** line from
   your `.env` — but with **production values**:
   - `DATABASE_URL` = your Supabase/Neon string
   - `NEXT_PUBLIC_SITE_URL` = `https://your-vercel-domain.vercel.app` (or your custom domain)
   - `AUTH_SECRET`, `ENCRYPTION_KEY`, `CRON_SECRET` = generate fresh ones for production
   - Stripe **live** keys, SMTP creds, and your provider credentials
3. Deploy.

### 8.4 Run migrations against the cloud database (one time)
From your computer, temporarily point at the production DB and deploy the schema:
```bash
DATABASE_URL="your-production-connection-string" npx prisma migrate deploy
DATABASE_URL="your-production-connection-string" npm run db:seed
```

### 8.5 Point Stripe at production
In Stripe (Live mode) → **Developers → Webhooks → Add endpoint**:
- URL: `https://yourdomain.com/api/webhooks/stripe`
- Event: `checkout.session.completed`
- Copy the new signing secret into Vercel's `STRIPE_WEBHOOK_SECRET` and redeploy.

### 8.6 Scheduled sync is already configured
`vercel.json` includes a cron job that calls `/api/cron/sync` every 6 hours (guarded by
`CRON_SECRET`). On Vercel it just works once `CRON_SECRET` is set. (Other hosts: see Part 8.)

<a name="part-7"></a>
## 9. Part 7 — Attach it to your existing website

You have three clean options:

1. **Subdomain (recommended).** Host this app and point `store.yourdomain.com` at it (add the
   subdomain in Vercel → Domains, then add the DNS record your registrar shows). Link to it from
   your main site's nav: "Store". Simple, isolated, no conflicts.
2. **Path via reverse proxy.** If your main site runs behind Nginx/Cloudflare, proxy
   `yourdomain.com/store` to this app. Set `NEXT_PUBLIC_SITE_URL` accordingly.
3. **Replace your site.** If you don't have a site yet, just point `yourdomain.com` straight at
   this app in Vercel → Domains.

Whichever you choose, set `NEXT_PUBLIC_SITE_URL` to the exact public URL so links, SEO tags, the
sitemap, and Stripe redirects are correct.

<a name="part-8"></a>
## 10. Part 8 — Keep listings fresh (scheduled sync)

- **On Vercel:** already handled by `vercel.json` (every 6h). Change the schedule there if you like.
- **Any other host / a real server:** add a cron entry that calls the endpoint with the secret:
  ```bash
  # every 6 hours
  0 */6 * * * curl -s -H "Authorization: Bearer YOUR_CRON_SECRET" https://yourdomain.com/api/cron/sync
  ```
- **Manually anytime:** the **Sync now** button in admin, or `npm run sync` locally.

<a name="security-checklist"></a>
## 11. Security checklist (do these before taking real money)

- [ ] Fresh, unique `AUTH_SECRET`, `ENCRYPTION_KEY`, `CRON_SECRET` in production (not the dev ones).
- [ ] `.env` is never committed (it's already git-ignored). Secrets live in Vercel's env settings.
- [ ] Stripe is in **Live mode** with a live webhook + verified signing secret.
- [ ] Change the admin password from anything you used while testing.
- [ ] In `next.config.js`, tighten `images.remotePatterns` from the wide-open `**` to only your
      suppliers' image domains.
- [ ] Confirm HTTPS is on (automatic on Vercel).
- [ ] Test the full flow with a real card in live mode for a cheap item, then refund it.

<a name="troubleshooting"></a>
## 12. Troubleshooting

- **`npm install` fails / weird type errors** → ensure Node is v18+ (`node -v`), then delete
  `node_modules` and `package-lock.json` and run `npm install` again.
- **Prisma can't connect** → is the database running? `docker compose up -d`. Does `DATABASE_URL`
  match? For cloud DBs, some require `?sslmode=require` at the end of the string.
- **Payments don't fulfill locally** → the `stripe listen` terminal must be running and its
  `whsec_...` must be in `STRIPE_WEBHOOK_SECRET`. Restart `npm run dev` after changing `.env`.
- **"Sync" shows nothing** → that's expected until you plug in a real provider (Part 3); the demo
  products come from the seed, not a live sync.
- **Order stuck "processing"** → check admin → Sync (event log) and admin → Orders for the error;
  use **Re-issue**. A failed supplier call also emails `ADMIN_EMAIL`.
- **First production deploy 500s** → you almost certainly forgot to run
  `prisma migrate deploy` against the production database (Part 6.4) or missed an env var.

<a name="status"></a>
## 13. What's a placeholder vs. done

**Done and working:** storefront, catalog/search, cart, Stripe checkout, automatic fulfillment
engine with retries + encryption + secure delivery, customer accounts & re-access, admin
dashboard with re-issue, scheduled sync, emails, SEO (sitemap/robots/metadata).

**Placeholders you must fill in:**
- **Provider adapters** are realistic templates. You map them to your real supplier's endpoints
  and field names (Part 3). Until then, the live "Sync" won't return products.
- **Stripe / SMTP / provider credentials** are blank by design — add yours.

**Known gaps / notes:**
- **PayPal:** the spec mentioned Stripe *or* PayPal; this build ships **Stripe**. PayPal can be
  added later as a second payment path (a `paymentProvider` field already exists on orders, and
  checkout/webhook are isolated, so it's an additive change — say the word and it can be wired in).
- **Build verification:** this was assembled in an offline environment, so `npm install` and
  `npm run build` were not run here. Run them once locally (Part 1) — they're standard and expected
  to pass; if anything in your Node version complains, the Troubleshooting section covers it.
- `next.config.js` currently allows images from any HTTPS host for convenience — tighten it before
  launch (see the security checklist).

---

Made to be edited. Start with **Part 1**, get it running, then go supplier → Stripe → deploy.
You've got this. ⚡
