# Dhangadhi FC — Backend API

Laravel 13 + MySQL REST API for the Dhangadhi FC frontend in [`../frontend`](../frontend). It implements
the 13 storefront endpoints defined in [`../frontend/API_CONTRACT.md`](../frontend/API_CONTRACT.md),
real eSewa ePay v2 and Khalti KPG-2 online payment flows, anonymous page-view tracking and authenticated
admin APIs under `/api/v1/admin`.

> **Payments.** Online checkout uses real hosted gateways: the browser is redirected to eSewa or Khalti,
> and the backend verifies the signed callback / server-to-server status before marking an order paid.
> Gateway credentials are entered by an admin under **Admin → Settings → Payment Gateways**, stored
> encrypted in `payment_gateways`, and never returned by the API. Online methods are unavailable at
> checkout until enabled with valid credentials; when unavailable the backend rejects them with
> `422 payment_gateway_unavailable`. Cash on Delivery stays available and is marked unpaid. The API
> never asks for a wallet PIN, OTP or card details on this site. Contact enquiries are stored in the
> database and no email is sent.

---

## Requirements

- PHP **8.3+** with the `pdo_mysql`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `fileinfo` extensions
- Composer 2
- MySQL 8+ (developed against MySQL 9.7, `utf8mb4` / `utf8mb4_unicode_ci`)
- Node.js is **not** required to run the API (the Vite/npm entries in `package.json` are Laravel defaults
  and are not used by the API).

---

## Local setup

```powershell
cd backend

# 1. PHP dependencies
composer install

# 2. Environment
Copy-Item .env.example .env
php artisan key:generate
```

Create the development and test databases (names are the defaults; both must use `utf8mb4`):

```sql
CREATE DATABASE dhangadhi_fc CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE dhangadhi_fc_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Edit `.env` with your MySQL credentials (`DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`,
`DB_PASSWORD`). `.env` is gitignored — never commit real credentials or copy them into docs.

```powershell
# 3. Schema + exact seed data
php artisan migrate:fresh --seed

# 4. Serve the API for the frontend
php artisan serve --host=127.0.0.1 --port=8000
```

The API base URL is **`http://localhost:8000/api/v1`**.

`migrate:fresh --seed` drops and rebuilds all tables. It is the way to reset the demo store to its exact
seed state (stock, empty orders/contact tables). Never run it against a database whose data you need.

### Connect the frontend

In a second terminal:

```powershell
cd frontend
# .env.local (gitignored)
# NEXT_PUBLIC_USE_MOCK=false
# NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
npm install
npm run dev
```

`NEXT_PUBLIC_*` values are inlined at build/start time — restart `next dev` (or rebuild) after changing
`.env.local`. The frontend mock remains the default whenever `NEXT_PUBLIC_USE_MOCK` is unset or not
`"false"` (see [`../frontend/README.md`](../frontend/README.md)).

---

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_URL` | `http://localhost:8000` | Backend URL |
| `APP_ENV` / `APP_DEBUG` | `local` / `true` | Set to `production` / `false` when deployed |
| `DB_CONNECTION` | `mysql` | Database driver |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` | MySQL server |
| `DB_DATABASE` | `dhangadhi_fc` | Development database |
| `DB_USERNAME` / `DB_PASSWORD` | `root` / empty | Local MySQL credentials |
| `FRONTEND_URLS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated browser origins allowed by CORS (`config/cors.php`) |
| `FRONTEND_URL` | first `FRONTEND_URLS` origin | Storefront URL that payment callbacks redirect the browser back to |
| `PAYMENT_CALLBACK_BASE_URL` | `APP_URL` | Public backend URL shown as the eSewa/Khalti callback base and used for provider callbacks |
| `PAYMENT_PENDING_TTL_MINUTES` | `30` | Minutes an unpaid online order keeps stock reserved before `payments:expire` cancels it |
| `PAYMENT_HTTP_TIMEOUT_SECONDS` | `15` | Timeout for gateway API calls |
| `PAYMENT_CALLBACK_RATE_LIMIT_PER_MINUTE` | `120` | Rate limit for public payment callback routes |
| `ESEWA_SANDBOX_FORM_URL` / `ESEWA_SANDBOX_STATUS_URL` | eSewa RC endpoints | Optional eSewa sandbox endpoint overrides |
| `ESEWA_LIVE_FORM_URL` / `ESEWA_LIVE_STATUS_URL` | eSewa production endpoints | Optional eSewa live endpoint overrides |
| `KHALTI_SANDBOX_BASE_URL` / `KHALTI_LIVE_BASE_URL` | Khalti dev/production API | Optional Khalti endpoint overrides |
| `ORDER_TRACKING_TOKEN_TTL_DAYS` | `30` | Lifetime of the one-time tracking token |
| `RATE_LIMIT_ORDERS_PER_MINUTE` | `20` | `POST /api/v1/orders` per IP |
| `RATE_LIMIT_TRACKING_PER_MINUTE` | `30` | `POST /api/v1/orders/track` per IP |
| `RATE_LIMIT_CONTACT_PER_MINUTE` | `10` | `POST /api/v1/contact` per IP |
| `RATE_LIMIT_ANALYTICS_PER_MINUTE` | `120` | `POST /api/v1/analytics/events` per IP |
| `CACHE_STORE` | `file` | Stores rate-limiter counters (use a shared store such as Redis with multiple app servers) |

Store settings (currency, limits, delivery zones/fees, rate limits, display timezone) live in
[`config/commerce.php`](config/commerce.php). Payment timing and provider endpoints live in
[`config/payments.php`](config/payments.php); gateway keys are **not** env variables — they are entered
in the admin panel and stored encrypted with `APP_KEY` in `payment_gateways`. CORS settings live in
[`config/cors.php`](config/cors.php): `GET`/`POST`/`PUT`/`PATCH`/`DELETE`/`OPTIONS`,
`Content-Type`/`Accept`/`Authorization` headers, `FRONTEND_URLS` (+ optional `FRONTEND_URL`) origins,
credentials disabled.

### Online payment setup

1. Run `php artisan migrate` (creates `payment_gateways` and `payment_transactions`).
2. Sign in to the admin panel and open **Settings → Payment Gateways**.
3. For **eSewa**, enter the product code (merchant code; `EPAYTEST` in sandbox) and secret key, choose
   `sandbox` or `live`, and enable it. The panel shows the exact callback URL to register; eSewa calls
   `GET /api/v1/payments/esewa/success` and the failure URL is `GET /api/v1/payments/esewa/failure`.
4. For **Khalti**, enter the secret key, choose `sandbox` or `live`, and enable it. Khalti's hosted
   checkout returns to `GET /api/v1/payments/khalti/return`, where the backend verifies the payment.
5. In production, run the scheduler every minute (`* * * * * php artisan schedule:run`) so the
   `payments:expire` command cancels unpaid online orders after `PAYMENT_PENDING_TTL_MINUTES` and
   restores their reserved stock. Run it manually with `php artisan payments:expire`.
6. Set `APP_URL`, `PAYMENT_CALLBACK_BASE_URL`, `FRONTEND_URL` and `FRONTEND_URLS` to HTTPS production
   URLs. Secrets are never returned by the admin API; submitting a blank secret keeps the existing key,
   and `clear_secret` removes it (disabling the gateway).

PHPUnit uses the `dhangadhi_fc_test` database configured in [`phpunit.xml`](phpunit.xml) and keeps
`DB_PASSWORD` from `.env`; it never touches `dhangadhi_fc`.

---

## API overview

All routes are prefixed with `/api/v1`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/club` | Club profile: facts, story, milestones, honours, backers, sponsors |
| `GET` | `/squad` | 22-player squad board in board order |
| `GET` | `/matches/results` | Six 2025 Nepal Super League results |
| `GET` | `/matches/upcoming` | NFL 2027 schedule (currently `to_be_announced`, no fixtures) |
| `GET` | `/matches` | All confirmed matches for the matchday popup (empty until NFL 2027 fixtures exist) |
| `GET` | `/news?category=` | News summaries, newest first; optional case-sensitive `Club`, `Squad`, `Matchday`, `Store` filter |
| `GET` | `/news/{slug}` | Single article with body blocks; 404 for unknown slug (case-sensitive) |
| `GET` | `/products?category=` | Merchandise list; optional case-sensitive `jerseys`, `fanwear`, `accessories` filter |
| `GET` | `/products/{slug}` | Single product with live stock; 404 for unknown slug (case-sensitive) |
| `POST` | `/cart/quote` | Server-priced quote for cart items + optional delivery zone |
| `POST` | `/orders` | Place a guest order; re-prices, reserves stock, returns order + one-time tracking token (+ `payment` redirect instructions for configured online gateways) |
| `POST` | `/orders/track` | Look up an order by order number plus phone **or** tracking token |
| `GET` | `/payments/methods` | Public availability of `esewa`, `khalti` and `cod` (enabled + sandbox/live mode) |
| `GET` | `/payments/esewa/success` | eSewa success callback: verifies the signed `data` payload and provider status, updates order/payment, then redirects to the storefront |
| `GET` | `/payments/esewa/failure` | eSewa failure callback: marks the attempt failed/cancelled, releases reserved stock and redirects |
| `GET` | `/payments/khalti/return` | Khalti return URL: verifies via server-side lookup (`pidx`) and redirects with the result |
| `POST` | `/contact` | Store a contact enquiry; returns a `DFC-MSG-####` reference (no email sent) |
| `POST` | `/analytics/events` | Record an anonymous public `page_view` for admin traffic analytics (no IP/PII stored; `/admin` paths ignored) |

Payment callbacks return a JSON `data` envelope when the caller expects JSON, otherwise they redirect the
browser to `{FRONTEND_URL}/shop?payment=success|pending|failed|cancelled&order=<orderNumber>&gateway=<gateway>`.
Authenticated admin routes live under `/api/v1/admin` (Sanctum bearer token + `is_admin`). `GET /api/v1/admin/dashboard` returns the existing counts/recent orders plus `analytics` (all-time views, unique visitors, today's views, shop views, 14-day daily visitor/view series) and `shop` (orders today/7 days, items bought, revenue, stock totals and per-product stock/units bought). `GET /api/v1/admin/payment-gateways` lists eSewa/Khalti metadata (never secrets); `PUT /api/v1/admin/payment-gateways/{esewa|khalti}` updates `enabled`, `mode`, `merchant_code` (eSewa) and `secret_key` / `clear_secret`. Admin order APIs include `payment_method`, `payment_status`, `payment_is_demo`, `payment_reference`, `provider_reference` and the `payments` attempt list.

### Envelopes and HTTP behaviour

- Success: `{ "data": ... }` with `200`, except `POST /orders`, `POST /contact` and `POST /analytics/events` which return `201`.
- Failure: `{ "error": { "code": "...", "message": "...", "details"?: ... } }` with an appropriate status.
- Unknown API route → `404 not_found`; wrong method → `405 method_not_allowed` (with `Allow` header);
  malformed JSON or a non-object JSON body on write endpoints → `400 bad_request`; unexpected failure →
  `500 server_error` with a safe generic message.
- API responses send `Cache-Control: no-store, max-age=0` and `X-Content-Type-Options: nosniff`.
- Timestamps are UTC ISO-8601 with milliseconds (`...Z`), except `Match.kickoffAt` which is serialised in
  Nepal time (`+05:45`) for the matchday popup.
- `POST /orders`, `POST /orders/track`, `POST /contact` and `POST /analytics/events` are rate-limited per IP and return
  `429 rate_limited` with `Retry-After` / `X-RateLimit-*` headers when exceeded.

See [`../frontend/API_CONTRACT.md`](../frontend/API_CONTRACT.md) for request/response bodies, every error
code and exhaustive business rules.

### Business rules owned by the backend

- **Server authority.** Product prices, stock, delivery fee, totals, order status, payment status and
  order numbers are always computed here. Any client-supplied `price`, `unitPrice`, `lineTotal`, `total`,
  `subtotal`, `deliveryFee`, `status`, `paymentStatus`, `paymentIsDemo` or `orderNumber` is ignored.
- **Cart limits and duplicate lines.** Max 30 lines and max 10 units per line. Duplicate
  `productId` + `size` lines are combined when checking stock; affected lines are marked
  `inStock: false` and a single `insufficient_stock` issue is reported per product.
  Invalid quantities, unknown products, bad sizes, out-of-stock and insufficient-stock lines come back
  as issues in the quote (`200`) and block ordering (`422 cart_not_ready` with `details`).
- **Delivery zones.** `inside_valley` = Rs 0; `outside_valley` = Rs 200. Missing zone quotes the
  subtotal with `deliveryFee`/`total` as `null`.
- **Order placement.** Re-quotes inside a database transaction with `lockForUpdate`, decrements stock
  atomically, and rolls back stock and rows if anything fails. Order numbers are unique
  `DFC-YYYY-####`; order dates use the UTC year.
- **Payments.** Online methods (`esewa`, `khalti`) require an enabled gateway with a saved secret (and
  eSewa merchant code); otherwise `POST /orders` returns `422 payment_gateway_unavailable`. Online orders
  start `status: "pending"`, `paymentStatus: "pending"`, `paymentIsDemo: false` and reserve stock while
  the customer pays. The response includes `payment` (`{ type: "form_post", url, fields }` for eSewa's
  signed form POST or `{ type: "redirect", url }` for Khalti's hosted checkout). The backend verifies the
  provider callback/status before marking an order `confirmed` + `paid`; failed, cancelled or expired
  attempts cancel the order and restore stock once. Pending attempts older than
  `PAYMENT_PENDING_TTL_MINUTES` are expired by the scheduled `payments:expire` command
  (`routes/console.php`, every five minutes). eSewa callback/status mismatches (reference, signature,
  product code, amount) are rejected without confirming the order; if the status API is unreachable a
  validly signed COMPLETE callback is accepted. Khalti returns are verified with a server-side lookup by
  `pidx` and the `pidx` is kept as the transaction's provider reference. Payment attempts live in
  `payment_transactions` keyed by a unique `reference`. `cod` orders are confirmed immediately with
  `paymentStatus: "unpaid"` and `paymentIsDemo: false`. The in-browser mock frontend keeps its own demo
  payments (`paymentIsDemo: true`); no real gateway is contacted there.
- **Guest tracking.** `POST /orders` returns a 64-character hex token once. Only its SHA-256 hash is
  stored, with a 30-day expiry (`ORDER_TRACKING_TOKEN_TTL_DAYS`). Tracking accepts the order number
  (case-insensitive) plus either a matching phone number (punctuation-insensitive) or the token. Unknown
  order number and failed verification return the same generic `404 order_not_found` message; an
  expired token fails while phone tracking still works.
- **Contact.** Validates name, email, optional Nepal mobile, topic (`general`, `partnership`, `store`)
  and message, stores the enquiry in `contact_messages`, and returns `DFC-MSG-####`. No email is sent
  (`MAIL_MAILER=log` in `.env.example`).

---

## Seeded data

Seeders are idempotent (`updateOrCreate` / `upsert`) and live in [`database/seeders`](database/seeders).

| Area | Seed |
| --- | --- |
| **Club** | Dhangadhi FC profile (founded 2021, founder Subash Shahi, unveiled by Go Dreamers Pvt. Ltd., home ground "To be announced", Nepal Football League (NFL) 2027, no league title yet), 3 story paragraphs, 6 milestones, 2 honours, 3 backers, **0 sponsors** (`sponsors: []`) |
| **Squad** | 22 players in board order. Devendra Tamang — Marquee, Defender, born 1993, Jhapa, Nepal. Tikendra Singh Thapa — City star, Goalkeeper. The other 20 are role `Squad` with no position or birth details. **No shirt numbers**, no invented details |
| **Matches** | 6 NSL 2025 league-stage results; `GET /matches/upcoming` is `to_be_announced` for NFL 2027 with `fixtures: []`; `GET /matches` is `[]` (no NFL 2027 fixtures announced) |
| **News** | 6 clearly labelled **sample** articles (`isSample: true`), each with paragraph/heading/bullets bodies. Categories: 3 Squad, 1 Club, 1 Matchday, 1 Store. Slugs are matched case-sensitively |
| **Shop** | 5 products in NPR: Home Jersey (Rs 1,500, sizes S–XXL, stock 36, featured), Training Tee (Rs 1,000, sizes S–XXL, stock 48), Scarf (Rs 600, One Size, stock 60), Cap (Rs 500, One Size, stock 40), Mug (Rs 450, One Size, stock 30). Categories: `jerseys`, `fanwear`, `accessories`. **No ticket products** |
| **Orders / contact** | None seeded. `DFC-DEMO-0001` is a browser-mock-only order and intentionally does not exist in the backend |

When NFL 2027 fixtures are confirmed, add rows to `matches` (UTC `kickoff_at`, `is_upcoming = true` for
scheduled fixtures) and/or update the upcoming schedule in `MatchSeeder`; the serializers already format
kickoff in Nepal time and expose only `http(s)` stream URLs and safe scores.

---

## Tests

```powershell
php artisan test
```

The suite runs against the MySQL **`dhangadhi_fc_test`** database from `phpunit.xml` (make sure it exists
and `.env` has working credentials). `RefreshDatabase` migrates and seeds it for each test; your
`dhangadhi_fc` development data is untouched. Current suite: **67 tests / 1103 assertions**, covering:

- Catalog reads: club, squad, results, upcoming schedule, matches, news list/detail and product
  list/detail, including case-sensitive category filters and slug 404s.
- Cart quotes: server pricing, delivery zones/fees, empty bag, ignored client totals, invalid sizes,
  per-line stock issues, combined duplicate-line stock, invalid quantities, line limit (30), invalid
  zone, non-list items and malformed JSON.
- Orders: real online initiation (eSewa/Khalti) vs COD, unconfigured-gateway rejection, backend-only
  pricing/status, validation error codes, cart-not-ready details, unique numbers/tokens, one-time
  plaintext token with hashed storage, atomic stock decrement, rollback on failure, and rate limiting.
- Payments: public method availability, admin gateway settings + secret concealment/preservation/clear,
  eSewa initiate/callback signature + amount/reference/product-code/status mismatches/failure, Khalti
  initiate/return/pending/cancel/amount mismatch/initiation failure, callback idempotency, stock
  restoration, pending-expiry command, and admin order payment summaries.
- Tracking: token/phone/order-number matching, case and punctuation normalisation, generic 404 for
  unknown order vs wrong phone/token, token expiry fallback to phone, malformed JSON and rate limiting.
- Contact: persistence and `DFC-MSG-####` reference, optional phone, validation codes, no mail sent,
  malformed JSON and rate limiting.
- Transport: CORS preflight and actual requests from allowed/disallowed origins, unknown route/method
  envelopes, and no-store / nosniff headers.
- Analytics and admin dashboard: page-view tracking, admin-path exclusion, validation, rate limiting,
  dashboard admin access, 14-day traffic aggregation, order/items-bought/revenue totals and stock statuses.

---

## Production notes

Before exposing this backend publicly:

- Set `APP_ENV=production`, `APP_DEBUG=false`, a fresh `APP_KEY`, HTTPS `APP_URL`, and least-privilege
  MySQL credentials; run `php artisan config:cache` / `route:cache` and serve through nginx/Apache +
  PHP-FPM (do not use `artisan serve`).
- Restrict `FRONTEND_URLS` to the real storefront origin(s). CORS is not authentication.
- Use a shared cache store (e.g. Redis) for rate limiting across multiple app instances.
- Run the scheduler (`schedule:run` every minute) so unpaid online orders expire and release stock;
  configure `FRONTEND_URL`, `PAYMENT_CALLBACK_BASE_URL` and `FRONTEND_URLS` with HTTPS production URLs,
  then enter live eSewa/Khalti credentials in **Admin → Settings → Payment Gateways**.
- Payment callbacks are verified server-side (eSewa signature/status, Khalti lookup) and are rate
  limited. Never collect PIN, OTP or card data in this app, and keep order/payment status updates
  server-side. Refunds and post-cancellation payments (for example a payment confirmed after the pending
  timeout) are flagged in the order timeline for manual follow-up rather than refunded automatically.
- Wire `ContactController` to a real mailer/CRM if enquiries should notify the club.
- Out of scope here and still needed for real operations: authentication/admin tooling, automated
  refunds, carrier integration, a real email/notification pipeline, monitoring and backups. Never run
  `migrate:fresh` in production.

---

## Project layout

- `routes/api.php` — public storefront/payment routes and admin routes under `/api/v1` with throttle middleware
- `routes/console.php` — schedules `payments:expire` every five minutes
- `bootstrap/app.php` — API prefix, JSON-body validation, response headers and error-envelope rendering
- `app/Http/Controllers` — thin controllers per resource, including `PaymentController` and admin `PaymentGatewayController`
- `app/Services/CartQuoteService.php` — quoting, delivery fees, per-line stock/quantity issues
- `app/Services/OrderService.php` — transactional order placement, pending-payment cancellation/stock restore and guest tracking
- `app/Services/Payments` — `PaymentGatewayManager`, `EsewaGateway`, `KhaltiGateway`, `PaymentService`
- `app/Console/Commands/ExpirePendingPayments.php` — `payments:expire` command
- `app/Http/Resources` — camelCase serializers matching the frontend TypeScript types and contract
- `app/Models` + `database/migrations` — Eloquent models, encrypted gateway credentials and payment transactions
- `database/seeders` — exact seed content
- `tests/Feature` — feature tests (`ApiTestCase` plus catalog, cart, order, payment, contact and CORS suites)
- `config/commerce.php`, `config/payments.php`, `config/cors.php` — store rules, payment settings and CORS allowlist
