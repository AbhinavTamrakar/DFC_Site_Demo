# Dhangadhi FC — Club Portfolio & Demo Store

A mobile-first English website for **Dhangadhi FC**: club story, 22-player squad, fixtures and
results, a sample newsroom, and a small merchandise store demo. Built as a **frontend-only**
project with Next.js (App Router), TypeScript and Tailwind CSS v4. Every dynamic read and write
goes through a typed service layer that has both an in-browser **mock** implementation and a
**REST** implementation, so a real backend can be plugged in later without rewriting the UI.

> **Demo notice**
>
> - This is a frontend demo. There is no database, no API route handler, no admin panel and no
>   real payment or delivery. **Online payments (eSewa / Khalti) are simulated** — no real money is
>   charged, and the site never asks for a wallet PIN, OTP, password or card number.
> - News articles are placeholder **Sample** content, clearly labelled "Sample" in the UI. They
>   are written only from the confirmed club facts; no quotes, transfers or achievements are
>   invented.
> - The store sells **jerseys and merchandise only — never match tickets**.
> - The club crest in `public/images/crest.png` is used unchanged. Player cards use graphic
>   silhouettes instead of invented photos, and no shirt numbers or unconfirmed positions exist.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19, Server Components by default) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 via `@import "tailwindcss"` + `@theme` tokens in `src/app/globals.css` (no `tailwind.config`) |
| Icons | `lucide-react` plus a small custom `InstagramIcon` |
| Fonts | Self-hosted through `@fontsource`: **Anton** (display), **Instrument Serif** (italic accents), **Barlow Condensed** (labels/UI caps), **Barlow** (body) |
| Linting | ESLint 9 + `eslint-config-next` |
| Data | Typed mock service layer (default) or REST service layer, switched by env vars |

No secrets, API keys or private tokens are stored in the frontend. Only `NEXT_PUBLIC_*` values are
used, and they are build-time public configuration.

---

## Getting started

Requirements: **Node.js 20.9+** (developed on Node 24) and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

> **Windows PowerShell tip:** if PowerShell blocks `npm.ps1`, run `npm.cmd install`,
> `npm.cmd run dev`, etc., or use Git Bash / Command Prompt.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Production build (Turbopack) + type validation |
| `npm run start` | Serve the production build locally |
| `npm run lint` | Run ESLint over the project |
| `npm run typecheck` | Run `tsc --noEmit` |

The project passes `npm run typecheck`, `npm run lint` and `npm run build`.

---

## Configuration — mock vs REST

Copy `.env.example` to `.env.local` and adjust as needed. **The default is mock mode** — no
`.env.local` is required to explore the site.

```bash
# Use the built-in in-browser mock service (default). Set to "false" to call a REST backend.
NEXT_PUBLIC_USE_MOCK=true

# REST backend base URL, without a trailing slash. Required when NEXT_PUBLIC_USE_MOCK=false.
NEXT_PUBLIC_API_BASE_URL=
```

| Mode | How it works |
| --- | --- |
| **Mock** (`NEXT_PUBLIC_USE_MOCK=true`, or unset) | `src/lib/services/mock/index.ts` answers every service call in the browser from typed fixture data. Orders are stored in `localStorage`; tracking works in the same browser. Nothing leaves your device. |
| **REST** (`NEXT_PUBLIC_USE_MOCK=false` + `NEXT_PUBLIC_API_BASE_URL`) | `src/lib/services/rest/index.ts` calls the backend using the contract in [`API_CONTRACT.md`](./API_CONTRACT.md). If the base URL is missing, requests fail with a clear `api_not_configured` error notice. |

`NEXT_PUBLIC_*` variables are inlined at build time: rebuild (or restart `next dev`) after changing
them. The single place the UI gets its data is `src/lib/services/index.ts`, which exports `api`
typed as the `Services` interface from `src/lib/services/contracts.ts`.

See **[API_CONTRACT.md](./API_CONTRACT.md)** for every endpoint, request/response envelope, sample
JSON, error codes and the rules the backend owns (prices, stock, delivery fee, payment status,
order status). A matching Laravel + MySQL implementation lives in [`../backend`](../backend/README.md);
run it locally on `http://localhost:8000/api/v1` and point `.env.local` at it to use REST mode.

---

## Demo walkthrough

Try these flows in mock mode:

1. **Browse the club** — `/` → `/club` (founded 2021, Go Dreamers Pvt. Ltd., NSL runners-up
   2021 & 2023, third 2025, NFL 2027, no league title yet, no sponsors yet → "Become a partner").
2. **Squad** — `/squad` lists all 22 players. Devendra Tamang is the Marquee defender (born 1993,
   Jhapa); Tikendra Singh Thapa is the City star goalkeeper. Every other player is listed as
   "Squad" only.
3. **Fixtures** — `/fixtures` shows the six 2025 league-stage results (Dhangadhi first) and the
   NFL 2027 "To be announced" panel.
4. **News** — `/news` shows six clearly labelled **Sample** stories; filter by category and open
   an article. Missing slugs show the branded 404 page.
5. **Shop → bag → checkout** — `/shop` → pick a product → choose a size (S–XXL for apparel; One
   Size for scarf, cap, mug) → "Add to bag".
   - `/cart` re-quotes the bag through the service layer and blocks checkout on stock issues.
   - `/checkout` is guest checkout: contact (name, 10-digit Nepal mobile, optional email),
     delivery zone (**Inside Kathmandu Valley — free** / **Rest of Nepal — Rs 200, demo**),
     address, payment method (**eSewa — demo**, **Khalti — demo**, or **Cash on Delivery**), and
     a demo confirmation checkbox. No PIN, OTP or card fields exist.
   - Placing an order navigates to `/track-order?order=…&placed=1` and loads the order
     automatically using a tracking token kept in this tab's `sessionStorage`.
6. **Tracking** — `/track-order` accepts an order number plus the checkout phone number. A
   ready-made demo order is available in mock mode:
   - Order number: **`DFC-DEMO-0001`**
   - Phone: **`9800000000`**
   - (or press "Track demo order" on the page)
7. **Contact** — `/contact` preselects the partnership topic from `/contact?topic=partnership`
   (used by "Become a partner" links). In mock mode the form validates locally and returns a
   reference without sending anything.
8. **Policies** — `/delivery-returns` and `/privacy` explain the demo rules, storage keys and what
   is never collected.
9. **Matchday popup** — when Dhangadhi FC has a match **today in Nepal time**, a matchday popup
   opens once on site open (see [Matchday popup](#matchday-popup) below). No real fixtures are
   hardcoded in the demo, so use the mock-only preview to see it:
   **`/?matchday=preview`** shows a clearly labelled **Sample** match. The preview works only when
   `NEXT_PUBLIC_USE_MOCK` is not `false`, ignores the once-per-visitor rule and never stores
   anything. It is never shown on `/cart`, `/checkout` or `/track-order`.

### Mock data quick reference

| Item | Value |
| --- | --- |
| Home Jersey | Rs 1,500 · sizes S–XXL |
| Training Tee | Rs 1,000 · sizes S–XXL |
| Scarf | Rs 600 · One Size |
| Cap | Rs 500 · One Size |
| Mug | Rs 450 · One Size |
| Delivery | Free inside Kathmandu Valley · Rs 200 rest of Nepal (demo) |
| Payments | eSewa (demo), Khalti (demo), Cash on Delivery |
| Bag storage | `localStorage` key `dfc_cart_v1` (max 10 units per line) |
| Mock orders | `localStorage` key `dfc_mock_orders_v1` (max 20, this browser only) |
| Tracking tokens | `sessionStorage` key `dfc_tracking_tokens_v1` (this tab only) |
| Matchday popup history | `localStorage` key `dfc_matchday_seen_v1` (match ids already shown; preview samples never stored) |
| Matches (`GET /matches`) | Mock returns `[]` (NFL 2027 fixtures unannounced); `?matchday=preview` returns one Sample match |
| Seeded demo order | `DFC-DEMO-0001` · phone `9800000000` · token `demo-tracking-token` |

Mock order numbers look like `DFC-<year>-<4 digits>`; the mock accepts phone or token for
tracking. Orders placed in mock mode exist only in the browser where they were placed.

---

## Pages

| Route | Description |
| --- | --- |
| `/` | Home: hero, 2025 results strip, marquee & city star features, store picks, sample news, backers and open partner slot |
| `/club` | Club story, quick facts, milestones timeline, honours, backers, "Become a partner" |
| `/squad` | Marquee and city star spotlights + all 22 players with silhouette artwork |
| `/fixtures` | NFL 2027 schedule panel (to be announced) + 2025 league-stage results and summary |
| `/news` | Sample newsroom with category filters (`All`, `Club`, `Squad`, `Matchday`, `Store`) |
| `/news/[slug]` | Article detail with sample label, cover, body blocks and related stories |
| `/shop` | Storefront with category filters and demo notices |
| `/shop/[slug]` | Product detail, size/quantity picker, authoritative stock note, related products |
| `/cart` | Bag with service re-quote, issue warnings, quantity steppers and summary |
| `/checkout` | Guest checkout with live server-side quote, validation and demo payment methods |
| `/track-order` | Order lookup and tracking timeline (token auto-load after checkout) |
| `/contact` | Instagram channel, partnership/store info and validated enquiry form |
| `/delivery-returns` | Delivery zones & fees, payment options, tracking stages, sample returns policy |
| `/privacy` | What is stored in the browser, what is shared, what is never collected |
| `not-found` | Branded 404 ("Off the pitch.") for unknown routes, articles and products |
| `error` | Branded route error boundary with retry |

Every data-driven route has loading skeletons (`loading.tsx` / `PageLoading`) and pages render
calm error notices with retry actions when a service call fails. Dynamic content pages are
rendered on demand (`export const dynamic = "force-dynamic"`), so switching to a real backend
always serves fresh data.

### Matchday popup

`src/components/matchday/MatchdayPopup.tsx` is a client component mounted once from the root
layout. It calls `api.matches.getMatches()` (`GET /matches`, see `API_CONTRACT.md`) and decides in
the browser whether a match falls on **today's date in Asia/Kathmandu (UTC+05:45)** — never the
device timezone, and never from build-time dates, so a cached page cannot show an old popup.

- **Eligible:** `scheduled`, `live` or `finished` matches, home or away. `postponed` and
  `cancelled` matches are ignored. If several matches fall on the same Nepal date, a `live` match
  wins, then the next `scheduled` kickoff, then the most recently `finished` match.
- **Once per match per visitor:** the match `id` is saved to `localStorage` under
  `dfc_matchday_seen_v1` when shown. If storage is unavailable or throws, an in-memory list keeps
  it dismissed for the rest of that page visit; the popup never crashes.
- **Content:** "MATCHDAY" headline, crest, both team names with home/away labels, kickoff in Nepal
  time (NPT), venue, **View match** → `/fixtures` and **Shop the jersey** → `/shop`. A `live` match
  shows **LIVE**, the score when available, and **Watch** only when `streamUrl` is a valid
  `http(s)` URL. A `finished` match shows **Full time** and the final score (Dhangadhi first).
- **Never shown on:** `/cart`, `/checkout`, `/payment`, `/order`, `/orders`, `/track-order`.
- **Accessibility:** `role="dialog"`, `aria-modal`, labelled title and description, initial focus,
  Tab/Shift+Tab focus trap, Escape/backdrop/close-button dismiss, body scroll lock and focus return.
  The subtle entrance animation is disabled under `prefers-reduced-motion`.
- **Failures:** empty list, request errors, timeouts or malformed entries show nothing.
- **Preview:** `/?matchday=preview` works only in mock mode (`NEXT_PUBLIC_USE_MOCK` not `false`),
  shows a Sample match labelled **Sample**, ignores the seen rule and stores nothing. With the
  REST layer the query flag is ignored.

To see a real matchday popup in mock mode, add a `Match` for today to `matches` in
`src/lib/services/mock/data.ts`; against a real backend, return it from `GET /matches`.

---

## Project structure

```text
.
├── API_CONTRACT.md              # Backend API contract: endpoints, payloads, errors, rules
├── README.md
├── .env.example                 # Public config template
├── next.config.ts               # images.unoptimized, reactStrictMode
├── postcss.config.mjs           # @tailwindcss/postcss
├── eslint.config.mjs
├── public/
│   └── images/                  # crest.png (unchanged), jersey, squad board, marquee, SVG product/news art
└── src/
    ├── app/                     # App Router pages, layout, loading/error/not-found, manifest
    │   ├── globals.css          # Tailwind v4 import + @theme tokens + component/utility classes
    │   ├── layout.tsx           # Fonts, metadata, header/footer shell, CartProvider
    │   ├── page.tsx             # Home
    │   ├── club/ squad/ fixtures/ news/ news/[slug]/ shop/ shop/[slug]/
    │   ├── cart/ checkout/ track-order/
    │   ├── contact/ delivery-returns/ privacy/
    │   ├── error.tsx  not-found.tsx  loading.tsx  manifest.ts
    ├── components/
    │   ├── layout/              # AnnouncementBar, SiteHeader (client), SiteFooter
    │   ├── matchday/            # MatchdayPopup (client, mounted once in layout)
    │   ├── shop/                # AddToCartForm, CartView, CheckoutForm, TrackOrderView
    │   ├── ContactForm.tsx
    │   ├── ScrollReveal.tsx     # Sitewide scroll-reveal observer + stagger (client)
    │   ├── ScrollProgress.tsx   # Yellow reading-progress bar (client)
    │   ├── PageHero.tsx  PageLoading.tsx  EmptyState.tsx  ErrorNotice.tsx
    │   ├── ArticleCard.tsx  ProductCard.tsx  ResultCard.tsx
    │   ├── BrushStripes.tsx  TickerBand.tsx  PlayerSilhouette.tsx  Wordmark.tsx  icons.tsx
    └── lib/
        ├── types.ts             # Domain + API payload types (source of truth, incl. Match)
        ├── env.ts               # USE_MOCK / API_BASE_URL from NEXT_PUBLIC_* vars
        ├── format.ts            # Rs formatting, dates, phone normalisation, labels, cn
        ├── matchday.ts          # Nepal-time date/kickoff helpers, match selection, seen storage
        ├── catalog.ts           # Category constants / type guards
        ├── cart/
        │   ├── cart-context.tsx # Bag store (localStorage-backed, ref-free external store)
        │   └── storage.ts       # Tracking token session storage helpers
        └── services/
            ├── index.ts         # `api` singleton (mock or REST)
            ├── contracts.ts     # `Services` interface implemented by both layers
            ├── errors.ts        # ApiError + getErrorMessage
            ├── http.ts          # Typed fetch wrapper, envelopes, timeout, error mapping
            ├── mock/            # In-browser implementation: data.ts, index.ts, order-store.ts
            └── rest/            # HTTP implementation of every service
```

### Service layer in one paragraph

Components and Server Components never hardcode catalog, club, squad, fixture, news, order or
contact data. They call `api.<domain>.<method>(...)` from `src/lib/services`. The `Services`
interface defines the methods; `mockApi` and `restApi` both satisfy it. All functions return
`Promise`s and report failures by throwing `ApiError` (`status`, `code`, `details`, `message`),
with REST responses using the `{ data }` / `{ error: { code, message, details? } }` envelopes in
`API_CONTRACT.md`.

---

## Content & business rules baked into the demo

- **Club facts:** founded 2021; unveiled under Go Dreamers Pvt. Ltd. (founder Subash Shahi);
  backed since 2026 by Sudurpashchim Sports Ventures and Kantipur Media Group; home ground TBA;
  NSL runners-up 2021 and 2023, third 2025; preparing for NFL 2027; no league title yet; no
  sponsors announced (the UI invites brands to "Become a partner" via `/contact?topic=partnership`);
  official Instagram <https://www.instagram.com/dhangadhifc/>. No phone number, email or street
  address is invented for the club.
- **Squad:** 22 players with the names exactly as supplied. Only confirmed details are shown —
  Devendra Tamang (Marquee, Defender, born 1993, Jhapa) and Tikendra Singh Thapa (City star,
  Goalkeeper); all other players carry the role "Squad" only. No shirt numbers are displayed.
- **2025 league-stage results (Dhangadhi first):** Butwal Lumbini 4–1 W, Lalitpur City 0–0 D,
  Pokhara Thunders 0–0 D, Kathmandu Rayzrs 3–1 W, Jhapa FC 1–0 W, FC Chitwan 1–3 L. NFL 2027
  fixtures: "To be announced".
- **News:** every article has `isSample: true`; the list and detail pages label them **Sample**.
- **Store:** jerseys/merchandise only, no tickets; sizes S–XXL for apparel; prices Rs 1,500 /
  1,000 / 600 / 500 / 450; free delivery inside Kathmandu Valley, Rs 200 elsewhere (demo);
  eSewa/Khalti online options clearly labelled demo; Cash on Delivery; guest checkout only.
- **Matchday popup:** driven only by `GET /matches` (`Match` type in `src/lib/types.ts`); no
  hardcoded fixtures or dates in components. Today is computed in Nepal time (`Asia/Kathmandu`)
  in the browser; postponed/cancelled matches never trigger it; each match shows at most once per
  visitor. The `?matchday=preview` Sample is mock-only demo content and is clearly labelled
  "Sample" for that reason.
- **Backend authority:** the browser sends only product ids, sizes and quantities to quote and
  order endpoints. Prices, stock, delivery fee, payment status and order status come from the
  service. The mock behaves the same way so the frontend is ready for the real backend.

---

## Accessibility & UX notes

- Mobile-first layouts tested from small phones (~360 px) to wide desktop.
- Skip-to-content link, semantic landmarks and headings, visible focus rings, `aria-current` on
  navigation, `aria-pressed` on toggles/size buttons, `role="status"` / `role="alert"` for live
  feedback, labelled form fields with `aria-invalid` / `aria-describedby`.
- Full-screen mobile menu closes on Escape / route change, locks page scroll and restores focus.
- Matchday popup is an accessible modal dialog: Escape, close button and backdrop dismiss it,
  Tab is trapped inside, and focus returns to the previously focused element.
- Scroll-reveal animations only apply below the fold, stay visible without JavaScript or if the
  observer fails, and never hide content already in view. They run for 1.2s with a blur/scale/rise
  entrance, per-sibling stagger, and `left` / `right` / `tilt` / `zoom` variants; hero content,
  floating accents, button sweeps, card sheens, ambient background drift and the reading-progress
  bar add polish without changing content.
- `prefers-reduced-motion` disables ticker/marquee animations, scroll-reveal, hero entrances,
  floating/ambient loops, sheen sweeps, popup entrance animations, and smooth scrolling.
- All interactive controls meet comfortable touch-target sizes; no hover-only functionality.

---

## Assets & fonts

- `public/images/crest.png` — the supplied club crest, used unchanged.
- `public/images/jersey.png`, `marquee.jpg`, `squad-board.jpg` — extracted from the supplied
  reference images; used as store, news and club visuals.
- `public/images/products/*.svg` and `public/images/news/*.svg` — original vector artwork created
  for this demo (training tee, scarf, cap, mug, news covers).
- Player card silhouettes are drawn in code (`PlayerSilhouette.tsx`), not photographs.
- Fonts are bundled offline from `node_modules/@fontsource/*` — no runtime request to Google
  Fonts and no external CDN dependency.

---

## What is intentionally not included

- No database, ORM, API route handlers (`app/api/**`), server actions, admin panel or auth.
- No real payment gateway, wallet redirect, email sending or fulfilment integration. Wiring
  eSewa/Khalti for real would happen on the backend's own secure flow; the frontend must never
  collect PINs or OTPs.
- No match ticket sales or ticketing data model.
- No invented club contact details, shirt numbers, player positions, sponsors, quotes or
  achievements.
- No analytics, advertising trackers or third-party scripts.
