/**
 * Shared domain types for the Dhangadhi FC frontend.
 * The same contracts are implemented by the mock and REST service layers.
 * See API_CONTRACT.md for the matching HTTP payloads.
 */

/* -------------------------------------------------------------------------- */
/*                                   Club                                     */
/* -------------------------------------------------------------------------- */

export interface ClubMilestone {
  year: string;
  title: string;
  description: string;
  emphasis?: boolean;
}

export interface ClubHonour {
  competition: string;
  result: string;
  years: string[];
  note: string;
  isTitle: boolean;
}

export interface ClubBacker {
  name: string;
  relationship: string;
  since?: string;
  description: string;
  image_url?: string;
}

export interface ClubSponsor {
  name: string;
  tier: string | null;
  image_url: string | null;
}

export interface ClubInfo {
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
  milestones: ClubMilestone[];
  honours: ClubHonour[];
  backers: ClubBacker[];
  sponsors: ClubSponsor[];
  hero_image_url: string | null;
}

export type SiteSocialPlatform = "facebook" | "instagram" | "twitter" | "youtube" | "tiktok";

/** Empty strings mean that platform is not configured and should not be shown. */
export type SiteSocialLinks = Record<SiteSocialPlatform, string>;

/** Public branding uploaded from Admin → Site Settings. Null values mean "use the bundled crest". */
export interface SiteBranding {
  logoUrl: string | null;
  faviconUrl: string | null;
  /** Social profile links saved in Admin → Site Settings. */
  socialLinks: SiteSocialLinks;
  /** ISO-8601 timestamp used as a cache-busting version for favicon links. */
  updatedAt: string | null;
}

/* -------------------------------------------------------------------------- */
/*                                   Squad                                    */
/* -------------------------------------------------------------------------- */

export type PlayerRole = "Marquee" | "City star" | "Squad" | "Player" | "Coach" | "Staff";

export interface Player {
  id: string;
  slug: string;
  name: string;
  role: PlayerRole;
  /** Only populated where the club has confirmed the position. */
  position?: string;
  birthYear?: number;
  birthplace?: string;
  image_url?: string;
}

/* -------------------------------------------------------------------------- */
/*                              Fixtures & results                            */
/* -------------------------------------------------------------------------- */

export type MatchOutcome = "W" | "D" | "L";

export interface LeagueResult {
  id: string;
  season: number;
  competition: string;
  stage: string;
  opponent: string;
  /** Dhangadhi FC's score is always listed first. */
  dhangadhiScore: number;
  opponentScore: number;
  outcome: MatchOutcome;
}

export interface UpcomingFixture {
  id: string;
  competition: string;
  season: number;
  opponent: string;
  kickoff: string;
  venue: string;
  status: "scheduled";
}

export interface UpcomingSchedule {
  competition: string;
  season: number;
  status: "to_be_announced" | "scheduled";
  message: string;
  fixtures: UpcomingFixture[];
}

export type MatchStatus = "scheduled" | "live" | "finished" | "postponed" | "cancelled";

/** Always from Dhangadhi FC's point of view, so it reads the same home or away. */
export interface MatchScore {
  dhangadhi: number;
  opponent: number;
}

/**
 * A single Dhangadhi FC match, used by the matchday popup (`GET /matches`).
 * Every entry is a Dhangadhi FC fixture; `isHome` tells which side hosts it.
 */
export interface Match {
  id: string;
  opponent: string;
  isHome: boolean;
  /** ISO-8601 timestamp with an explicit UTC offset, e.g. "2026-12-28T17:30:00+05:45". */
  kickoffAt: string;
  venue: string;
  status: MatchStatus;
  /** Present for live and finished matches when a score is available. Dhangadhi's score first. */
  score?: MatchScore;
  /** Optional live stream link; the popup only offers "Watch" for http(s) URLs on a live match. */
  streamUrl?: string;
}

/* -------------------------------------------------------------------------- */
/*                                    News                                    */
/* -------------------------------------------------------------------------- */

export type NewsCategory = "Club" | "Squad" | "Matchday" | "Store";

export type NewsBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "bullets"; items: string[] };

export interface NewsImage {
  src: string;
  alt: string;
}

export interface NewsSummary {
  slug: string;
  title: string;
  excerpt: string;
  category: NewsCategory;
  publishedAt: string;
  isSample: boolean;
  image: NewsImage;
}

export interface NewsArticle extends NewsSummary {
  body: NewsBlock[];
}

/* -------------------------------------------------------------------------- */
/*                                    Shop                                    */
/* -------------------------------------------------------------------------- */

export type ProductCategory = "jerseys" | "fanwear" | "accessories";
export type Size = "S" | "M" | "L" | "XL" | "XXL" | "One Size";
export type Currency = "NPR";

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  price: number;
  currency: Currency;
  imageUrl: string;
  imageAlt: string;
  description: string;
  /** Optional admin-set merchandising label, e.g. "New" or "Limited". */
  badge?: string | null;
  details: string[];
  sizes: Size[];
  /** Authoritative stock is always re-checked by the backend at quote/order time. */
  stock: number;
  featured: boolean;
}

export interface CartItemInput {
  productId: string;
  size: Size;
  quantity: number;
}

/** Local bag line. Prices here are only a snapshot until the backend returns a quote. */
export interface CartItem extends CartItemInput {
  slug: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
}

export type DeliveryZone = "inside_valley" | "outside_valley";

export interface CartQuoteIssue {
  productId: string;
  code: "unavailable" | "out_of_stock" | "insufficient_stock" | "invalid_quantity";
  message: string;
}

export interface CartQuoteLine {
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

export interface CartQuote {
  currency: Currency;
  lines: CartQuoteLine[];
  itemCount: number;
  subtotal: number;
  deliveryZone: DeliveryZone | null;
  /** Null until a delivery zone is known. */
  deliveryFee: number | null;
  /** Null until a delivery zone is known. */
  total: number | null;
  issues: CartQuoteIssue[];
  deliveryNote: string;
}

/* -------------------------------------------------------------------------- */
/*                                   Orders                                   */
/* -------------------------------------------------------------------------- */

export type PaymentMethod = "esewa" | "khalti" | "cod";
export type PaymentStatus =
  | "unpaid"
  | "pending"
  | "paid"
  | "failed"
  | "cancelled"
  | "expired"
  | "refunded";
export type OrderStatus =
  | "placed"
  | "pending"
  | "confirmed"
  | "processing"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentGatewayMode = "sandbox" | "live";

export interface PaymentMethodAvailability {
  enabled: boolean;
  mode: PaymentGatewayMode | null;
}

export interface PaymentMethods {
  esewa: PaymentMethodAvailability;
  khalti: PaymentMethodAvailability;
  cod: PaymentMethodAvailability;
}

export type PaymentRedirect =
  | {
      gateway: "esewa" | "khalti";
      type: "form_post";
      url: string;
      fields: Record<string, string>;
    }
  | {
      gateway: "esewa" | "khalti";
      type: "redirect";
      url: string;
    };

export interface CustomerDetails {
  fullName: string;
  phone: string;
  email?: string;
}

export interface DeliveryAddress {
  province: string;
  district: string;
  city: string;
  area: string;
  landmark?: string;
}

export interface PlaceOrderInput {
  customer: CustomerDetails;
  address: DeliveryAddress;
  deliveryZone: DeliveryZone;
  paymentMethod: PaymentMethod;
  items: CartItemInput[];
}

export interface OrderItem {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string;
  size: Size;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderEvent {
  status: OrderStatus;
  message: string;
  occurredAt: string;
}

export interface Order {
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  /** True only for orders placed through the in-browser mock service. */
  paymentIsDemo: boolean;
  items: OrderItem[];
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: Currency;
  customer: CustomerDetails;
  address: DeliveryAddress;
  deliveryZone: DeliveryZone;
  placedAt: string;
  updatedAt: string;
  events: OrderEvent[];
}

export interface OrderTrackingDetails {
  orderNumber: string;
  /** Short-lived opaque token returned once when the order is placed. */
  token: string;
}

export interface PlaceOrderResult {
  order: Order;
  tracking: OrderTrackingDetails;
  /** Present for configured online gateways; tells the browser how to reach the provider. */
  payment?: PaymentRedirect;
}

export interface TrackOrderInput {
  orderNumber: string;
  /** Either the phone used at checkout... */
  phone?: string;
  /** ...or the tracking token returned by placeOrder. */
  token?: string;
}

/* -------------------------------------------------------------------------- */
/*                                  Contact                                   */
/* -------------------------------------------------------------------------- */

export type ContactTopic = "general" | "partnership" | "store";

export interface ContactInput {
  name: string;
  email: string;
  phone?: string;
  topic: ContactTopic;
  message: string;
}

export interface ContactResult {
  reference: string;
  message: string;
}
