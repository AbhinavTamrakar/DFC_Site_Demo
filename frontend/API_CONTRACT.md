# Dhangadhi FC — Backend API Contract

This document describes the HTTP API expected by the Dhangadhi FC frontend. The frontend is a
frontend-only demo: today every call goes to a typed in-browser **mock service layer**, and a future
backend only needs to implement the endpoints below for the app to switch over.

- **Source of truth for types:** `src/lib/types.ts`
- **Frontend service boundary:** `src/lib/services/contracts.ts` (`Services` interface)
- **REST implementation:** `src/lib/services/rest/index.ts`
- **Fetch wrapper / envelopes / error mapping:** `src/lib/services/http.ts`, `src/lib/services/errors.ts`
- **Mock implementation (reference behaviour):** `src/lib/services/mock/index.ts`

---

## 1. Connecting the frontend

The frontend chooses its data source with two public, build-time environment variables:

```bash
# Default: use the in-browser mock layer
NEXT_PUBLIC_USE_MOCK=true

# Set to "false" (and provide the base URL) to call the REST backend
NEXT_PUBLIC_USE_MOCK=false
NEXT_PUBLIC_API_BASE_URL=https://api.example.com/api/v1
```

Rules:

- `NEXT_PUBLIC_USE_MOCK` defaults to `true`. Any value other than the literal string `false` keeps
  mock mode on.
- `NEXT_PUBLIC_API_BASE_URL` is used **without a trailing slash** (the frontend strips trailing
  slashes). Paths below are appended to it, e.g. `GET {BASE}/club`.
- These values are compiled into the browser bundle. **Never put secrets, API keys, payment
  credentials or private tokens in `NEXT_PUBLIC_*` variables.**
- Next.js reads `NEXT_PUBLIC_*` at build time; rebuild/restart after changing them.

### Request conventions

| Aspect | Convention |
| --- | --- |
| Method | `GET` for catalog reads, `POST` for quote, orders, tracking and contact |
| Headers sent | `Accept: application/json`; `Content-Type: application/json` on requests with a body |
| Caching | Frontend sends `cache: "no-store"`; responses must not be cached as static for per-order data |
| Timeout | 15 seconds. A timeout is surfaced as `408 timeout` |
| Body | JSON for `POST`; no auth headers or cookies are required by the demo |
| Auth | None for public reads and guest checkout. `POST /orders` returns an opaque tracking token the frontend stores in `sessionStorage` for the tab. |

### Success envelope

Every successful response **must** wrap its payload in a `data` property:

```json
{ "data": { "...": "payload described per endpoint" } }
```

For list endpoints, `data` is the array itself:

```json
{ "data": [ { "...": "..." } ] }
```

`Content-Type: application/json`. `200 OK` for reads and actions, `201 Created` recommended for
`POST /orders` and `POST /contact` (the frontend accepts any `2xx`).

> The frontend fetch helper also tolerates a bare JSON payload without a `data` wrapper, but the
> contract is `{ "data": ... }`. Always use the envelope so future changes stay compatible.

### Error envelope

For any non-2xx response, return:

```json
{
  "error": {
    "code": "insufficient_stock",
    "message": "Only 2 of Home Jersey left in stock.",
    "details": { "...": "optional structured data" }
  }
}
```

- `code` — stable machine-readable string (see [Error codes](#7-error-codes)).
- `message` — **human-readable, safe to show to a customer**. The frontend displays this text
  directly in inline error notices and validation messages. Keep messages short and calm.
- `details` — optional. For `cart_not_ready`, return the `CartQuoteIssue[]` array here.

If the body is missing or unreadable, the frontend falls back to generic messages based on status
code (`404` → "not found", `5xx` → service trouble).

### CORS

The frontend calls the API from the browser. The backend must:

- Allow the site's origin(s) via `Access-Control-Allow-Origin` (or a matching allowlist).
- Allow `GET, POST, OPTIONS` and the `Content-Type, Accept` request headers.
- Answer `OPTIONS` preflight requests (required because `POST` bodies use `application/json`).
- Not require cookies or wildcard credentials for these public/guest endpoints.

---

## 2. Data shapes

These mirror `src/lib/types.ts`. Field names are camelCase and must match exactly.

### Common value types

```ts
type DeliveryZone = "inside_valley" | "outside_valley";
type PaymentMethod = "esewa" | "khalti" | "cod";
type PaymentStatus = "unpaid" | "paid" | "failed" | "refunded";
type OrderStatus = "placed" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled";
type ProductCategory = "jerseys" | "fanwear" | "accessories";
type NewsCategory = "Club" | "Squad" | "Matchday" | "Store";
type Size = "S" | "M" | "L" | "XL" | "XXL" | "One Size";
type Currency = "NPR";
```

All timestamps are ISO-8601 strings. Existing endpoints use UTC (`"2026-12-22T09:00:00.000Z"`).
`Match.kickoffAt` **must include an explicit UTC offset** (e.g. `+05:45` for Nepal time, or `Z`),
because the matchday popup compares its Nepal calendar date.

### Club

```ts
interface ClubInfo {
  name: string;
  shortName: string;
  city: string;
  province: string;
  country: string;
  foundedYear: number;
  founder: string;
  unveiledBy: string;
  homeGround: string;
  homeGroundStatus: "to_be_announced" | "confirmed";
  colours: string[];
  instagramUrl: string;
  currentCompetition: string;
  leagueTitles: number;
  leagueTitleStatus: string;
  summary: string;
  story: string[];
  milestones: Array<{ year: string; title: string; description: string; emphasis?: boolean }>;
  honours: Array<{
    competition: string;
    result: string;
    years: string[];
    note: string;
    isTitle: boolean;
  }>;
  backers: Array<{
    name: string;
    relationship: string;
    since?: string;
    description: string;
    image_url?: string;
  }>;
  sponsors: Array<{
    name: string;
    tier: string | null;
    image_url: string | null;
  }>; // empty [] until partners are announced
  hero_image_url: string | null;
}
```

### Squad

```ts
interface Player {
  id: string;
  slug: string;
  name: string;
  role: "Marquee" | "City star" | "Squad" | "Player" | "Coach" | "Staff";
  position?: string;   // only where confirmed; do not invent
  birthYear?: number;  // only where confirmed
  birthplace?: string; // only where confirmed
  image_url?: string;  // present only when a photo is stored
}
```

Shirt numbers are intentionally not part of the contract. Do not send them.

### Fixtures & results

```ts
interface LeagueResult {
  id: string;
  season: number;
  competition: string;
  stage: string;
  opponent: string;
  /** Dhangadhi FC's score is always listed first. */
  dhangadhiScore: number;
  opponentScore: number;
  outcome: "W" | "D" | "L";
}

interface UpcomingSchedule {
  competition: string;
  season: number;
  status: "to_be_announced" | "scheduled";
  message: string;
  fixtures: Array<{
    id: string;
    competition: string;
    season: number;
    opponent: string;
    kickoff: string; // ISO-8601
    venue: string;
    status: "scheduled";
  }>;
}
```

### News

```ts
type NewsBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "bullets"; items: string[] };

interface NewsSummary {
  slug: string;
  title: string;
  excerpt: string;
  category: "Club" | "Squad" | "Matchday" | "Store";
  publishedAt: string;
  isSample: boolean;
  image: { src: string; alt: string };
}

interface NewsArticle extends NewsSummary {
  body: NewsBlock[];
}
```

`isSample: true` means the story is placeholder/sample content and the UI shows a "Sample" label.
The seeded newsroom is entirely sample content. The UI does not invent quotes or achievements.

### Shop

```ts
type ProductCategory = "jerseys" | "fanwear" | "accessories";
type Size = "S" | "M" | "L" | "XL" | "XXL" | "One Size";

interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  price: number;      // whole rupees, currency NPR
  currency: "NPR";
  imageUrl: string;   // path or absolute URL
  imageAlt: string;
  description: string;
  details: string[];
  sizes: Size[];
  stock: number;      // authoritative stock; re-checked on every quote/order
  featured: boolean;
}

interface CartItemInput {
  productId: string;
  size: Size;
  quantity: number; // integer >= 1; the frontend caps lines at 10
}
```

### Cart quote

```ts
interface CartQuoteIssue {
  productId: string;
  code: "unavailable" | "out_of_stock" | "insufficient_stock" | "invalid_quantity";
  message: string;
}

interface CartQuoteLine {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string;
  size: Size;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  availableStock: number;
  inStock: boolean;
}

interface CartQuote {
  currency: "NPR";
  lines: CartQuoteLine[];
  itemCount: number;                 // sum of line quantities
  subtotal: number;                  // sum of lineTotal
  deliveryZone: "inside_valley" | "outside_valley" | null;
  deliveryFee: number | null;        // null until deliveryZone is supplied
  total: number | null;              // null until deliveryZone is supplied
  issues: CartQuoteIssue[];          // empty when every line is orderable
  deliveryNote: string;              // short customer-facing note about delivery
}
```

### Orders

```ts
interface CustomerDetails {
  fullName: string;
  phone: string;       // 10-digit Nepal mobile, normalized to digits only
  email?: string;      // optional
}

interface DeliveryAddress {
  province: string;
  district: string;
  city: string;
  area: string;
  landmark?: string;   // optional
}

interface OrderItem {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string;
  size: Size;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

interface OrderEvent {
  status: OrderStatus;
  message: string;
  occurredAt: string;
}

interface Order {
  orderNumber: string;            // e.g. "DFC-2026-4821"
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentIsDemo: boolean;         // true for all demo orders
  items: OrderItem[];
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: "NPR";
  customer: CustomerDetails;
  address: DeliveryAddress;
  deliveryZone: DeliveryZone;
  placedAt: string;
  updatedAt: string;
  events: OrderEvent[];           // chronological, oldest first
}

interface OrderTrackingDetails {
  orderNumber: string;
  token: string;                  // opaque, short-lived; returned once at placement
}
```

### Contact

```ts
type ContactTopic = "general" | "partnership" | "store";

interface ContactInput {
  name: string;
  email: string;
  phone?: string;
  topic: ContactTopic;
  message: string;
}

interface ContactResult {
  reference: string; // e.g. "DFC-MSG-4821"
  message: string;   // customer-facing confirmation text
}
```

---

## 3. Read endpoints

### `GET /club`

Returns the single `ClubInfo` object. Used by `/`, `/club`.

```json
{
  "data": {
    "name": "Dhangadhi FC",
    "shortName": "DFC",
    "city": "Dhangadhi",
    "province": "Sudurpashchim Province",
    "country": "Nepal",
    "foundedYear": 2021,
    "founder": "Subash Shahi",
    "unveiledBy": "Go Dreamers Pvt. Ltd.",
    "homeGround": "To be announced",
    "homeGroundStatus": "to_be_announced",
    "colours": ["Yellow", "Blue", "Navy"],
    "instagramUrl": "https://www.instagram.com/dhangadhifc/",
    "currentCompetition": "Nepal Football League (NFL) 2027",
    "leagueTitles": 0,
    "leagueTitleStatus": "No league title yet.",
    "summary": "Founded in 2021, Dhangadhi FC represent Dhangadhi and Sudurpashchim Province. Nepal Super League runners-up in 2021 and 2023, third in 2025, and now preparing for the Nepal Football League 2027.",
    "story": [
      "Dhangadhi FC was founded in 2021 and unveiled under Go Dreamers Pvt. Ltd., with Subash Shahi as founder. The club carries the yellow and blue of Dhangadhi and Sudurpashchim Province.",
      "In the Nepal Super League, Dhangadhi finished as runners-up in 2021 and again in 2023. The club placed third in 2025. A first league title is still to come.",
      "Since 2026, Sudurpashchim Sports Ventures and Kantipur Media Group have backed the club. On the pitch, the next target is the Nepal Football League (NFL) 2027, with fixtures and a home ground still to be announced."
    ],
    "milestones": [
      {
        "year": "2021",
        "title": "Club unveiled",
        "description": "Dhangadhi FC was founded and unveiled under Go Dreamers Pvt. Ltd., with Subash Shahi as founder.",
        "emphasis": true
      }
    ],
    "honours": [
      {
        "competition": "Nepal Super League",
        "result": "Runners-up",
        "years": ["2021", "2023"],
        "note": "Two-time NSL runners-up.",
        "isTitle": false
      },
      {
        "competition": "Nepal Super League",
        "result": "Third place",
        "years": ["2025"],
        "note": "Third in the 2025 Nepal Super League.",
        "isTitle": false
      }
    ],
    "backers": [
      {
        "name": "Go Dreamers Pvt. Ltd.",
        "relationship": "Unveiled the club",
        "since": "2021",
        "description": "Dhangadhi FC was unveiled under Go Dreamers Pvt. Ltd. Subash Shahi is the club's founder."
      },
      {
        "name": "Sudurpashchim Sports Ventures",
        "relationship": "Backer",
        "since": "2026",
        "description": "Backing Dhangadhi FC since 2026."
      },
      {
        "name": "Kantipur Media Group",
        "relationship": "Backer",
        "since": "2026",
        "description": "Backing Dhangadhi FC since 2026."
      }
    ],
    "sponsors": []
  }
}
```

> `sponsors` is empty until partners are announced; the UI shows "No sponsors announced yet." and
> a "Become a partner" call to action. Do not populate it with unconfirmed brands.

---

### `GET /squad`

Returns all 22 players as `Player[]`, in board order (Marquee first, then City star, then Squad).

```json
{
  "data": [
    {
      "id": "devendra-tamang",
      "slug": "devendra-tamang",
      "name": "Devendra Tamang",
      "role": "Marquee",
      "position": "Defender",
      "birthYear": 1993,
      "birthplace": "Jhapa, Nepal"
    },
    {
      "id": "tikendra-singh-thapa",
      "slug": "tikendra-singh-thapa",
      "name": "Tikendra Singh Thapa",
      "role": "City star",
      "position": "Goalkeeper"
    },
    {
      "id": "shishir-lekhi",
      "slug": "shishir-lekhi",
      "name": "Shishir Lekhi",
      "role": "Squad"
    }
  ]
}
```

(Truncated — the live payload contains all 22 players. Only Devendra Tamang and Tikendra Singh
Thapa have confirmed positions; all others omit `position`, `birthYear` and `birthplace`.)

---

### `GET /matches/results`

Returns the 2025 league-stage results as `LeagueResult[]`, in the order played. Dhangadhi FC's
score is always first.

```json
{
  "data": [
    { "id": "nsl-2025-butwal-lumbini", "season": 2025, "competition": "Nepal Super League", "stage": "League stage", "opponent": "Butwal Lumbini", "dhangadhiScore": 4, "opponentScore": 1, "outcome": "W" },
    { "id": "nsl-2025-lalitpur-city", "season": 2025, "competition": "Nepal Super League", "stage": "League stage", "opponent": "Lalitpur City", "dhangadhiScore": 0, "opponentScore": 0, "outcome": "D" },
    { "id": "nsl-2025-pokhara-thunders", "season": 2025, "competition": "Nepal Super League", "stage": "League stage", "opponent": "Pokhara Thunders", "dhangadhiScore": 0, "opponentScore": 0, "outcome": "D" },
    { "id": "nsl-2025-kathmandu-rayzrs", "season": 2025, "competition": "Nepal Super League", "stage": "League stage", "opponent": "Kathmandu Rayzrs", "dhangadhiScore": 3, "opponentScore": 1, "outcome": "W" },
    { "id": "nsl-2025-jhapa-fc", "season": 2025, "competition": "Nepal Super League", "stage": "League stage", "opponent": "Jhapa FC", "dhangadhiScore": 1, "opponentScore": 0, "outcome": "W" },
    { "id": "nsl-2025-fc-chitwan", "season": 2025, "competition": "Nepal Super League", "stage": "League stage", "opponent": "FC Chitwan", "dhangadhiScore": 1, "opponentScore": 3, "outcome": "L" }
  ]
}
```

---

### `GET /matches/upcoming`

Returns the next competition and its fixture list as `UpcomingSchedule`. While NFL 2027 fixtures
are unannounced, return `status: "to_be_announced"` and an empty `fixtures` array.

```json
{
  "data": {
    "competition": "Nepal Football League (NFL)",
    "season": 2027,
    "status": "to_be_announced",
    "message": "Dhangadhi FC are preparing for the Nepal Football League (NFL) 2027. The fixture list will be published here once it is announced.",
    "fixtures": []
  }
}
```

When fixtures are confirmed, set `status: "scheduled"` and add entries:

```json
{
  "id": "nfl-2027-fixture-01",
  "competition": "Nepal Football League (NFL)",
  "season": 2027,
  "opponent": "Opponent name",
  "kickoff": "2027-01-15T09:15:00.000Z",
  "venue": "Venue name",
  "status": "scheduled"
}
```

The fixtures page renders scheduled fixture cards automatically when `fixtures` is non-empty.

---

### `GET /matches`

Returns every known Dhangadhi FC match as `Match[]`, in any status. Used by the site-wide
**matchday popup**. No query parameters.

```json
{
  "data": [
    {
      "id": "nfl-2027-fixture-01",
      "opponent": "Opponent name",
      "isHome": true,
      "kickoffAt": "2027-01-15T17:30:00+05:45",
      "venue": "Venue name",
      "status": "scheduled"
    },
    {
      "id": "nfl-2027-fixture-02",
      "opponent": "Another opponent",
      "isHome": false,
      "kickoffAt": "2026-12-28T19:15:00+05:45",
      "venue": "Away venue",
      "status": "live",
      "score": { "dhangadhi": 1, "opponent": 0 },
      "streamUrl": "https://example.com/live"
    }
  ]
}
```

| Field | Rules |
| --- | --- |
| `id` | Stable unique identifier. It is also the once-per-visitor dismissal key, so keep it stable across edits. |
| `opponent` | Opponent club name. Every entry is one of Dhangadhi FC's matches. |
| `isHome` | `true` when Dhangadhi FC hosts, `false` for away matches. Home and away matches both count for matchday. |
| `kickoffAt` | ISO-8601 **with an explicit offset** (`+05:45` for Nepal time, or `Z`). Never send a bare local time: the popup compares the **Nepal** calendar date of this instant, and a missing offset is treated as Nepal time. |
| `venue` | Venue name shown in the popup. `"To be announced"` is acceptable while unconfirmed. |
| `status` | `scheduled`, `live`, `finished`, `postponed` or `cancelled`. Only `scheduled`, `live` and `finished` can show the popup; postponed and cancelled matches are always ignored, even when the original date is today. |
| `score` | Optional. `{ dhangadhi, opponent }`, whole numbers ≥ 0, Dhangadhi FC first. Send it for `live` when available and for `finished`; it is ignored for other statuses. |
| `streamUrl` | Optional absolute `http(s)` URL. **Watch** is shown only when `status` is `live` and this is a valid http(s) URL; any other value or protocol is ignored. |

How the frontend uses the list (everything is evaluated in the browser, in `Asia/Kathmandu` time):

- On site open, `GET /matches` is requested once. The popup is shown only if a match's `kickoffAt`
  falls on **today's Nepal date** and its status is `scheduled`, `live` or `finished`. If several
  qualify, `live` wins, then the soonest `scheduled` kickoff, then the most recently `finished` match.
- Empty responses, failures, timeouts and malformed entries show **nothing** and never break the page.
- The popup shows at most **once per match per visitor**: the match `id` is remembered in
  `localStorage` under `dfc_matchday_seen_v1` (see [section 9](#9-local-storage-keys-used-by-the-frontend)).
  If storage is unavailable, the popup still works and stays dismissed for that page visit.
- It is **never** shown on `/cart`, `/checkout` (payment) or `/track-order` (order) pages.
- Popup content: `MATCHDAY` headline, Dhangadhi FC crest, both team names, home/away labels, kickoff
  time in Nepal time (NPT, with date), venue, and buttons **View match** → `/fixtures` and
  **Shop the jersey** → `/shop`. A `live` match shows `LIVE`, the score when present and **Watch**
  only for a valid `streamUrl`; a `finished` match shows `Full time` and the final score.

Return `[]` when no fixture is confirmed yet — the mock returns `[]` because NFL 2027 fixtures are
unannounced. `GET /matches` is a live read: the frontend requests it with `cache: "no-store"`, and
the backend should derive "today" eligibility from the supplied `kickoffAt` offsets (the frontend
does the Nepal-date check itself).

> **Mock-only preview:** in mock mode only (`NEXT_PUBLIC_USE_MOCK=true`), opening
> `/?matchday=preview` makes `mockApi.matches.getMatches({ preview: true })` return one sample match
> (`Sample Opponent`, today's Nepal date at 5:30 PM NPT, venue `"Sample venue"`). The popup labels
> it **Sample**, ignores the once-per-match rule and never stores its id. With
> `NEXT_PUBLIC_USE_MOCK=false` the `matchday` query flag is ignored and no preview is produced.

---

### `GET /news`

Query parameters:

| Param | Required | Values | Notes |
| --- | --- | --- | --- |
| `category` | no | `Club`, `Squad`, `Matchday`, `Store` | Omit (or send `all`) for the full list. Matching is case-sensitive. |

Returns `NewsSummary[]` sorted newest first by `publishedAt`. Used by `/news`. Unknown category
values may return an empty list (the mock does) or `422 invalid_filter`; the UI handles both.

```json
{
  "data": [
    {
      "slug": "nfl-2027-preparations",
      "title": "Dhangadhi FC turn their focus to NFL 2027",
      "excerpt": "Preparations are underway for the Nepal Football League (NFL) 2027, with the fixture list and home ground both to be announced.",
      "category": "Club",
      "publishedAt": "2026-12-22T09:00:00.000Z",
      "isSample": true,
      "image": {
        "src": "/images/news/nfl-2027.svg",
        "alt": "Graphic reading NFL 2027, fixtures to be announced"
      }
    }
  ]
}
```

Sample slugs in the mock newsroom: `nfl-2027-preparations`, `devendra-tamang-marquee-2027`,
`tikendra-singh-thapa-city-star`, `2027-squad-board-22-players`, `2025-league-stage-review`,
`club-store-five-piece-collection`.

---

### `GET /news/:slug`

Returns the full `NewsArticle` (summary fields + `body`). **If the slug does not exist, respond
`404`** with the standard error envelope; the frontend maps a 404 to its branded not-found page.

```json
{
  "data": {
    "slug": "nfl-2027-preparations",
    "title": "Dhangadhi FC turn their focus to NFL 2027",
    "excerpt": "Preparations are underway for the Nepal Football League (NFL) 2027, with the fixture list and home ground both to be announced.",
    "category": "Club",
    "publishedAt": "2026-12-22T09:00:00.000Z",
    "isSample": true,
    "image": {
      "src": "/images/news/nfl-2027.svg",
      "alt": "Graphic reading NFL 2027, fixtures to be announced"
    },
    "body": [
      {
        "type": "paragraph",
        "text": "Dhangadhi FC's next campaign is the Nepal Football League (NFL) 2027. Preparations are underway, with the club's focus now on the new season."
      },
      { "type": "heading", "text": "What is confirmed" },
      {
        "type": "bullets",
        "items": [
          "Dhangadhi FC are preparing for the Nepal Football League (NFL) 2027.",
          "The NFL 2027 fixture list is to be announced.",
          "The club's home ground is to be announced."
        ]
      }
    ]
  }
}
```

404 body:

```json
{
  "error": {
    "code": "not_found",
    "message": "We could not find that story."
  }
}
```

---

### `GET /products`

Query parameters:

| Param | Required | Values | Notes |
| --- | --- | --- | --- |
| `category` | no | `jerseys`, `fanwear`, `accessories` | Omit (or send `all`) for all products. Lowercase. |

Returns `Product[]`. Used by `/shop` and related-product strips. The store sells **jerseys and
merchandise only — never match tickets**.

```json
{
  "data": [
    {
      "id": "prod-home-jersey",
      "slug": "home-jersey",
      "name": "Home Jersey",
      "category": "jerseys",
      "price": 1500,
      "currency": "NPR",
      "imageUrl": "/images/jersey.png",
      "imageAlt": "Dhangadhi FC yellow home jersey with blue trim and crest",
      "description": "The yellow-and-blue Dhangadhi FC home jersey, as pictured. Available in sizes S to XXL.",
      "details": ["Sizes S, M, L, XL and XXL", "Yellow and blue home colours", "As pictured"],
      "sizes": ["S", "M", "L", "XL", "XXL"],
      "stock": 36,
      "featured": true
    },
    {
      "id": "prod-scarf",
      "slug": "scarf",
      "name": "Scarf",
      "category": "accessories",
      "price": 600,
      "currency": "NPR",
      "imageUrl": "/images/products/scarf.svg",
      "imageAlt": "Dhangadhi FC yellow, blue and navy striped scarf with fringed ends",
      "description": "A yellow, blue and navy stripe with fringed ends and Dhangadhi FC lettering.",
      "details": ["One size", "Yellow, blue and navy stripes", "Fringed ends"],
      "sizes": ["One Size"],
      "stock": 60,
      "featured": false
    }
  ]
}
```

Seeded catalog:

| Slug | Name | Category | Price (NPR) | Sizes | Mock stock |
| --- | --- | --- | --- | --- | --- |
| `home-jersey` | Home Jersey | `jerseys` | 1500 | S, M, L, XL, XXL | 36 |
| `training-tee` | Training Tee | `fanwear` | 1000 | S, M, L, XL, XXL | 48 |
| `scarf` | Scarf | `accessories` | 600 | One Size | 60 |
| `cap` | Cap | `accessories` | 500 | One Size | 40 |
| `mug` | Mug | `accessories` | 450 | One Size | 30 |

---

### `GET /products/:slug`

Returns the single `Product`. **Unknown slug → `404`** (frontend maps to not-found page).

```json
{
  "data": {
    "id": "prod-home-jersey",
    "slug": "home-jersey",
    "name": "Home Jersey",
    "category": "jerseys",
    "price": 1500,
    "currency": "NPR",
    "imageUrl": "/images/jersey.png",
    "imageAlt": "Dhangadhi FC yellow home jersey with blue trim and crest",
    "description": "The yellow-and-blue Dhangadhi FC home jersey, as pictured. Available in sizes S to XXL.",
    "details": ["Sizes S, M, L, XL and XXL", "Yellow and blue home colours", "As pictured"],
    "sizes": ["S", "M", "L", "XL", "XXL"],
    "stock": 36,
    "featured": true
  }
}
```

---

## 4. Cart quote — `POST /cart/quote`

Prices, stock, delivery fee and totals are **always computed by the backend**. The frontend sends
only product ids, sizes, quantities and (optionally) the delivery zone. Never trust prices or
totals sent from the client — there is no price field in the request.

### Request

```json
{
  "items": [
    { "productId": "prod-home-jersey", "size": "L", "quantity": 1 },
    { "productId": "prod-scarf", "size": "One Size", "quantity": 2 }
  ],
  "deliveryZone": "outside_valley"
}
```

- `deliveryZone` is `"inside_valley"`, `"outside_valley"` or `null`/omitted before the customer
  chooses a zone at checkout. When `null`, return `deliveryFee: null` and `total: null`; the cart
  page uses this mode while the customer is still shopping.
- An empty `items` array should return a valid empty quote (`lines: []`, zeros, null fee/total) —
  the UI does not call the endpoint with an empty bag, but handle it gracefully.

### Response `200`

```json
{
  "data": {
    "currency": "NPR",
    "lines": [
      {
        "productId": "prod-home-jersey",
        "slug": "home-jersey",
        "name": "Home Jersey",
        "imageUrl": "/images/jersey.png",
        "size": "L",
        "quantity": 1,
        "unitPrice": 1500,
        "lineTotal": 1500,
        "availableStock": 36,
        "inStock": true
      },
      {
        "productId": "prod-scarf",
        "slug": "scarf",
        "name": "Scarf",
        "imageUrl": "/images/products/scarf.svg",
        "size": "One Size",
        "quantity": 2,
        "unitPrice": 600,
        "lineTotal": 1200,
        "availableStock": 60,
        "inStock": true
      }
    ],
    "itemCount": 3,
    "subtotal": 2700,
    "deliveryZone": "outside_valley",
    "deliveryFee": 200,
    "total": 2900,
    "issues": [],
    "deliveryNote": "Delivery outside Kathmandu Valley: Rs 200."
  }
}
```

### Delivery fees (demo rules; backend owns them)

| `deliveryZone` | Fee | `deliveryNote` |
| --- | --- | --- |
| `inside_valley` | `0` | "Free delivery inside Kathmandu Valley." |
| `outside_valley` | `200` | "Delivery outside Kathmandu Valley: Rs 200." |
| `null` | `null` (total `null`) | "Free inside Kathmandu Valley; Rs 200 for the rest of Nepal. Confirmed at checkout." |

### Line issues

Rather than failing the whole quote, report per-line problems in `issues` and mark the line
`inStock: false`. The frontend blocks checkout while `issues` is non-empty. Issue codes:

| Code | When | Mock message example |
| --- | --- | --- |
| `unavailable` | Product id or size does not exist | "One item in your bag is no longer available and was removed from the total." / "The selected size for Home Jersey is not available." |
| `out_of_stock` | `stock <= 0` | "Scarf is out of stock." |
| `insufficient_stock` | `quantity > stock` | "Only 2 of Home Jersey left in stock." |
| `invalid_quantity` | quantity is not a positive integer | "Choose a quantity of at least 1 for Home Jersey." |

For an unknown product the mock still returns a placeholder line (`name: "Unavailable item"`,
`slug: ""`, `unitPrice: 0`, `lineTotal: 0`, `availableStock: 0`). A real backend may do the same or
omit the line; the UI primarily relies on `issues` and the line flags.

The UI allows at most **10 units per line** and a total of **30 lines**; the backend should enforce
its own sane limits as well (and may reject larger quantities as `insufficient_stock` or
`invalid_quantity`).

---

## 5. Orders

### `POST /orders`

Places a guest order. The backend re-prices the bag, checks stock, decides the delivery fee and
sets payment status; the request carries no prices or totals.

#### Request

```json
{
  "customer": {
    "fullName": "Aayush Sharma",
    "phone": "9812345678",
    "email": "aayush@example.com"
  },
  "address": {
    "province": "Sudurpashchim",
    "district": "Kailali",
    "city": "Dhangadhi Sub-Metropolitan City",
    "area": "Ward 4, Main Road",
    "landmark": "Near the clock tower"
  },
  "deliveryZone": "outside_valley",
  "paymentMethod": "esewa",
  "items": [
    { "productId": "prod-home-jersey", "size": "L", "quantity": 1 },
    { "productId": "prod-scarf", "size": "One Size", "quantity": 2 }
  ]
}
```

Validation rules (mock; backend should match or be stricter):

- `items` — at least one line, each a valid, in-stock product/size with a positive integer
  quantity and within stock.
- `customer.fullName` — trimmed length ≥ 2.
- `customer.phone` — digits only after normalisation, exactly 10 digits starting with `9` (Nepal
  mobile). The frontend normalises punctuation/spaces out before sending.
- `customer.email` — optional; if present must look like an email.
- `address.province`, `address.district`, `address.city`, `address.area` — required non-empty
  strings.
- `address.landmark` — optional.
- `deliveryZone` — `"inside_valley"` or `"outside_valley"`.
- `paymentMethod` — `"esewa"`, `"khalti"` or `"cod"`.

#### Payment handling (demo)

- **`esewa` / `khalti`** are **demo online methods**. The mock immediately records
  `paymentStatus: "paid"`, `paymentIsDemo: true` and never contacts a wallet provider. A future
  live backend must not treat this contract as a real payment: real wallet payments should use the
  provider's own redirect/API flow and only mark `paid` after server-side verification.
- **`cod`** → `paymentStatus: "unpaid"`, `paymentIsDemo: true` (cash is collected on delivery in a
  real shop).
- The frontend never collects or transmits wallet PINs, OTPs, passwords or card numbers, and the
  backend must never ask for them on this flow.

#### Response `201 Created`

```json
{
  "data": {
    "order": {
      "orderNumber": "DFC-2026-4821",
      "status": "confirmed",
      "paymentMethod": "esewa",
      "paymentStatus": "paid",
      "paymentIsDemo": true,
      "items": [
        {
          "productId": "prod-home-jersey",
          "slug": "home-jersey",
          "name": "Home Jersey",
          "imageUrl": "/images/jersey.png",
          "size": "L",
          "quantity": 1,
          "unitPrice": 1500,
          "lineTotal": 1500
        },
        {
          "productId": "prod-scarf",
          "slug": "scarf",
          "name": "Scarf",
          "imageUrl": "/images/products/scarf.svg",
          "size": "One Size",
          "quantity": 2,
          "unitPrice": 600,
          "lineTotal": 1200
        }
      ],
      "itemCount": 3,
      "subtotal": 2700,
      "deliveryFee": 200,
      "total": 2900,
      "currency": "NPR",
      "customer": {
        "fullName": "Aayush Sharma",
        "phone": "9812345678",
        "email": "aayush@example.com"
      },
      "address": {
        "province": "Sudurpashchim",
        "district": "Kailali",
        "city": "Dhangadhi Sub-Metropolitan City",
        "area": "Ward 4, Main Road",
        "landmark": "Near the clock tower"
      },
      "deliveryZone": "outside_valley",
      "placedAt": "2026-12-28T10:15:00.000Z",
      "updatedAt": "2026-12-28T10:15:00.000Z",
      "events": [
        {
          "status": "placed",
          "message": "Demo eSewa payment recorded. No real money was charged.",
          "occurredAt": "2026-12-28T10:15:00.000Z"
        },
        {
          "status": "confirmed",
          "message": "Order confirmed by the demo store.",
          "occurredAt": "2026-12-28T10:15:00.000Z"
        }
      ]
    },
    "tracking": {
      "orderNumber": "DFC-2026-4821",
      "token": "b0b2c5b4-7c5f-4d0c-9a57-2f6a1d4e8c11"
    }
  }
}
```

- The mock starts every new order at status `"confirmed"` with a `placed` and a `confirmed`
  timeline event. Allowed statuses: `placed`, `confirmed`, `packed`, `shipped`, `delivered`,
  `cancelled`.
- `tracking.token` is an opaque secret returned **only** in this response. The frontend stores it
  in `sessionStorage` (`dfc_tracking_tokens_v1`) for the browser tab and sends it to
  `POST /orders/track` to open the order immediately. Backends should generate a random,
  high-entropy token, scope it to this order, and may expire it.
- The frontend then clears the cart and navigates to
  `/track-order?order=<orderNumber>&placed=1`, auto-fetching the order with the token.

#### Errors

| HTTP | `error.code` | When |
| --- | --- | --- |
| `422` | `empty_cart` | `items` is empty |
| `422` | `cart_not_ready` | Any line fails stock/availability/quantity validation; put the `CartQuoteIssue[]` array in `error.details` |
| `422` | `invalid_name` | Full name missing/too short |
| `422` | `invalid_phone` | Phone is not a valid 10-digit Nepal mobile |
| `422` | `invalid_email` | Email present but malformed |
| `422` | `invalid_address` | Any required address field missing |
| `400` | `bad_request` | Malformed JSON body (frontend shows `error.message`) |
| `409` | `out_of_stock` / `insufficient_stock` | Optional alternative to `cart_not_ready` if stock changed between quote and order; include a clear `message` |

Example `cart_not_ready`:

```json
{
  "error": {
    "code": "cart_not_ready",
    "message": "Only 2 of Home Jersey left in stock.",
    "details": [
      {
        "productId": "prod-home-jersey",
        "code": "insufficient_stock",
        "message": "Only 2 of Home Jersey left in stock."
      }
    ]
  }
}
```

> Stock is not reserved by `/cart/quote`. Re-check and decrement stock atomically when the order is
> created. The frontend passes no idempotency key; if you need to guard against double submits,
> return the same order for identical rapid requests or reject with `409`.

---

### `POST /orders/track`

Looks up an order for the tracking page and returns the full `Order` object.

#### Request

```json
{
  "orderNumber": "DFC-2026-4821",
  "phone": "9812345678"
}
```

or, right after checkout (token came from `POST /orders`):

```json
{
  "orderNumber": "DFC-2026-4821",
  "token": "b0b2c5b4-7c5f-4d0c-9a57-2f6a1d4e8c11"
}
```

- `orderNumber` is matched case-insensitively after trimming (mock uppercases it; prefix `DFC-`).
- Provide **either** `phone` (normalised to digits) **or** `token`. The mock accepts a matching
  token or a matching phone; if both are supplied, either match is sufficient.
- Do not leak whether an order number exists when verification fails — use the same 404
  `order_not_found` for a wrong order number and a wrong phone/token.

#### Response `200`

The same `Order` object shown in `POST /orders` (without `tracking`). Example — the seeded demo
order:

```json
{
  "data": {
    "orderNumber": "DFC-DEMO-0001",
    "status": "shipped",
    "paymentMethod": "esewa",
    "paymentStatus": "paid",
    "paymentIsDemo": true,
    "items": [
      {
        "productId": "prod-home-jersey",
        "slug": "home-jersey",
        "name": "Home Jersey",
        "imageUrl": "/images/jersey.png",
        "size": "L",
        "quantity": 1,
        "unitPrice": 1500,
        "lineTotal": 1500
      },
      {
        "productId": "prod-scarf",
        "slug": "scarf",
        "name": "Scarf",
        "imageUrl": "/images/products/scarf.svg",
        "size": "One Size",
        "quantity": 2,
        "unitPrice": 600,
        "lineTotal": 1200
      }
    ],
    "itemCount": 3,
    "subtotal": 2700,
    "deliveryFee": 0,
    "total": 2700,
    "currency": "NPR",
    "customer": {
      "fullName": "Demo Supporters",
      "phone": "9800000000",
      "email": "demo@example.com"
    },
    "address": {
      "province": "Bagmati",
      "district": "Kathmandu",
      "city": "Kathmandu",
      "area": "Demo Road, Ward 1"
    },
    "deliveryZone": "inside_valley",
    "placedAt": "2026-12-01T10:30:00.000Z",
    "updatedAt": "2026-12-03T08:15:00.000Z",
    "events": [
      { "status": "placed", "message": "Demo order placed.", "occurredAt": "2026-12-01T10:30:00.000Z" },
      { "status": "confirmed", "message": "Demo order confirmed.", "occurredAt": "2026-12-01T12:00:00.000Z" },
      { "status": "packed", "message": "Demo order packed.", "occurredAt": "2026-12-02T09:00:00.000Z" },
      { "status": "shipped", "message": "Demo order shipped.", "occurredAt": "2026-12-03T08:15:00.000Z" }
    ]
  }
}
```

#### Errors

| HTTP | `error.code` | When |
| --- | --- | --- |
| `422` | `invalid_order_number` | `orderNumber` missing/blank |
| `422` | `tracking_details_required` | Neither `phone` nor `token` supplied |
| `404` | `order_not_found` | Unknown order number, or phone/token does not match |
| `400` | `bad_request` | Malformed JSON body |

```json
{
  "error": {
    "code": "order_not_found",
    "message": "We could not find an order with that number. Check the order number and try again."
  }
}
```

> **Mock-only demo order.** `DFC-DEMO-0001` with phone `9800000000` (or token
> `demo-tracking-token`) exists only in the browser mock. A real backend does not need to seed it.
> Orders placed in mock mode are stored in the browser's `localStorage` (`dfc_mock_orders_v1`) and
> are **not** visible to a real backend (and vice versa).

---

## 6. Contact — `POST /contact`

Submits a general, partnership or store-support enquiry. No account or auth required.

### Request

```json
{
  "name": "Aayush Sharma",
  "email": "aayush@example.com",
  "phone": "9812345678",
  "topic": "partnership",
  "message": "Our brand would like to discuss back-of-shirt partnership options for NFL 2027."
}
```

- `name` — trimmed length ≥ 2.
- `email` — required, valid-looking email.
- `phone` — optional string; UI accepts 7+ digits when present.
- `topic` — `"general"`, `"partnership"` or `"store"`.
- `message` — trimmed length ≥ 10. UI caps at 1500 characters. Customers are told never to send
  passwords, PINs, OTPs or payment details.

### Response `201 Created`

```json
{
  "data": {
    "reference": "DFC-MSG-4821",
    "message": "Your message has been received by the demo service. No real email was sent."
  }
}
```

Return a customer-safe `message`; the UI displays it verbatim alongside the reference. A real
backend should replace the mock text with its own confirmation (e.g. "Thanks — the club will reply
by email."). The mock does **not** send any email.

### Errors

| HTTP | `error.code` | When |
| --- | --- | --- |
| `422` | `invalid_name` | Name missing/too short |
| `422` | `invalid_email` | Email missing/malformed |
| `422` | `invalid_message` | Message shorter than 10 characters |
| `422` | `invalid_topic` | Optional (mock accepts any topic string); reject unknown topics if enforcing |
| `400` | `bad_request` | Malformed JSON body |
| `429` | `rate_limited` | Recommended for a real backend; surface via `error.message` |

---

## 7. Error codes

### Codes the mock / frontend can produce

| `code` | Typical HTTP status | Meaning / frontend behaviour |
| --- | --- | --- |
| `api_not_configured` | 503 | Client-side: `NEXT_PUBLIC_USE_MOCK=false` but `NEXT_PUBLIC_API_BASE_URL` is empty. Error notice + retry. |
| `invalid_response` | 502 | Client-side: response was not valid JSON. Error notice + retry. |
| `timeout` | 408 | Client-side: 15-second request timeout. Error notice + retry. |
| `network_error` | 0 | Client-side: fetch failed (offline, DNS, CORS, server down). Error notice + retry. |
| `request_cancelled` | 499 | Client-side: a superseded/stale request was aborted. Usually ignored. |
| `server_error` | 5xx | Fallback for 5xx responses without an envelope. Error notice + retry. |
| `not_found` | 404 | Fallback for 404 without an envelope. Missing article/product → branded 404 page. |
| `api_error` | any | Fallback for non-2xx responses without a readable envelope. |
| `empty_cart` | 422 | Checkout: bag has no items. Inline form error. |
| `cart_not_ready` | 422 | Checkout: bag failed stock/price re-validation. Inline error + quote refresh. |
| `invalid_name` | 422 | Checkout or contact name invalid. Inline error. |
| `invalid_phone` | 422 | Checkout phone invalid. Inline error. |
| `invalid_email` | 422 | Checkout or contact email invalid. Inline error. |
| `invalid_address` | 422 | Checkout address incomplete. Inline error. |
| `invalid_order_number` | 422 | Tracking order number blank. Inline field error. |
| `tracking_details_required` | 422 | Tracking phone/token missing. Inline error. |
| `order_not_found` | 404 | Tracking lookup failed. Error notice + retry. |
| `invalid_message` | 422 | Contact message too short. Inline error. |

Any `error.code` value from the backend is preserved on the `ApiError` object (`error.code`,
`error.status`, `error.details`); `error.message` is what the UI shows. Keep `message` friendly.

### Quote issue codes (inside `CartQuote.issues`)

`unavailable`, `out_of_stock`, `insufficient_stock`, `invalid_quantity` — see
[Line issues](#line-issues).

---

## 8. Backend authority & business rules

The backend (not the browser) is the source of truth for:

1. **Product catalog, prices and currencies.** The client only ever sends product ids, sizes and
   quantities to `/cart/quote` and `/orders`. Ignore/reject any client-supplied price or total.
2. **Stock.** Re-check on every quote and order. Decrement/lock stock atomically when an order is
   created. Report shortages via `CartQuoteIssue`s or `cart_not_ready`.
3. **Delivery fee.** `inside_valley` → Rs 0; `outside_valley` → Rs 200 (demo rules). Total =
   subtotal + delivery fee. Do not accept a fee from the client.
4. **Payment status.** Online methods in this demo (`esewa`, `khalti`) are simulated and recorded
   `paid` with `paymentIsDemo: true`; `cod` is `unpaid` with `paymentIsDemo: true`. Real payments
   must be verified server-side and must never collect PIN/OTP/card details through this frontend.
5. **Order status and timeline.** The client only displays `status` and `events`; it cannot set
   them. Emit `events` in chronological order (oldest first) with a short customer-safe message.
6. **Content facts.** Club facts, squad roles/positions, results, fixtures and news are supplied
   by the backend responses; the frontend does not fabricate them. Keep `isSample: true` on
   placeholder stories, keep `sponsors: []` until partnerships are real, and never add shirt
   numbers or unconfirmed player positions.
7. **Store scope.** Jerseys and merchandise only. There is no ticket product type in the catalog.
8. **Matchday data.** `GET /matches` is the only source for the matchday popup. Supply confirmed
   fixtures with explicit offsets in `kickoffAt`, real `status` values (postponed/cancelled when
   known) and scores only when they exist. Never expect hardcoded dates in the frontend.

Suggested extra hardening for a real backend:

- Rate-limit `POST /orders`, `POST /orders/track` and `POST /contact`; use generic 404s to avoid
  order-number enumeration.
- Validate and cap lengths of every string field; cap `items` length (the UI uses ≤ 30 lines, ≤ 10
  units each).
- Use HTTPS only; never log tracking tokens, full phone numbers or contact messages in plaintext
  logs beyond operational need.
- Server-side price/delivery constants should live in backend config, not in the frontend env.

---

## 9. Local storage keys used by the frontend

The demo keeps a small amount of state in the browser. A real backend should assume none of this
is available server-side; it is only a convenience cache / guest-order record for mock mode.

| Key | Storage | Written by | Purpose |
| --- | --- | --- | --- |
| `dfc_cart_v1` | `localStorage` | `src/lib/cart/cart-context.tsx` | Bag lines: `productId`, `slug`, `name`, `imageUrl`, `unitPrice` (snapshot only), `size`, `quantity` |
| `dfc_mock_orders_v1` | `localStorage` | `src/lib/services/mock/order-store.ts` | Mock-only: up to 20 most recent orders placed in this browser, each with its tracking token |
| `dfc_tracking_tokens_v1` | `sessionStorage` | `src/lib/cart/storage.ts` | Maps uppercased order number → tracking token for the current tab; cleared when the tab closes |
| `dfc_matchday_seen_v1` | `localStorage` | `src/lib/matchday.ts` | Up to 30 match ids whose matchday popup this visitor has already seen (real matches only; `?matchday=preview` samples are never stored). Falls back to an in-memory list when storage throws |

Mock-mode tracking can only see orders placed in the same browser profile plus the seeded
`DFC-DEMO-0001`. In REST mode, `dfc_mock_orders_v1` is never read or written; `dfc_cart_v1`,
`dfc_tracking_tokens_v1` and `dfc_matchday_seen_v1` continue to be used client-side.

---

## 10. Endpoint summary

| # | Method | Path | Request | Success `data` | Mock-only errors |
| --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/club` | — | `ClubInfo` | — |
| 2 | `GET` | `/squad` | — | `Player[]` | — |
| 3 | `GET` | `/matches/results` | — | `LeagueResult[]` | — |
| 4 | `GET` | `/matches/upcoming` | — | `UpcomingSchedule` | — |
| 5 | `GET` | `/matches` | — | `Match[]` (matchday popup; `[]` when no fixtures are confirmed) | — |
| 6 | `GET` | `/news?category=` | `category?` | `NewsSummary[]` | — |
| 7 | `GET` | `/news/:slug` | path slug | `NewsArticle` | `not_found` (404) |
| 8 | `GET` | `/products?category=` | `category?` | `Product[]` | — |
| 9 | `GET` | `/products/:slug` | path slug | `Product` | `not_found` (404) |
| 10 | `POST` | `/cart/quote` | `{ items, deliveryZone? }` | `CartQuote` | — (issues in body) |
| 11 | `POST` | `/orders` | `PlaceOrderInput` | `PlaceOrderResult` | `empty_cart`, `cart_not_ready`, `invalid_name`, `invalid_phone`, `invalid_email`, `invalid_address` |
| 12 | `POST` | `/orders/track` | `{ orderNumber, phone?, token? }` | `Order` | `invalid_order_number`, `tracking_details_required`, `order_not_found` |
| 13 | `POST` | `/contact` | `ContactInput` | `ContactResult` | `invalid_name`, `invalid_email`, `invalid_message` |

All paths are relative to `NEXT_PUBLIC_API_BASE_URL`.
