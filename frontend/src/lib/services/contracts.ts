import type {
  CartItemInput,
  CartQuote,
  ClubInfo,
  ContactInput,
  ContactResult,
  DeliveryZone,
  LeagueResult,
  Match,
  NewsArticle,
  NewsCategory,
  NewsSummary,
  Order,
  PlaceOrderInput,
  PlaceOrderResult,
  Player,
  Product,
  ProductCategory,
  TrackOrderInput,
  UpcomingSchedule,
} from "@/lib/types";

/**
 * The single typed boundary between the UI and its data source.
 * `mockApi` and `restApi` both implement this interface.
 */
export interface Services {
  club: {
    getClub(): Promise<ClubInfo>;
  };
  squad: {
    getSquad(): Promise<Player[]>;
  };
  matches: {
    getResults(): Promise<LeagueResult[]>;
    getUpcomingSchedule(): Promise<UpcomingSchedule>;
    /**
     * All known Dhangadhi FC matches (`GET /matches`), used by the matchday popup.
     * `preview` is a mock-only demo option for `?matchday=preview`; REST ignores it.
     */
    getMatches(options?: { preview?: boolean }): Promise<Match[]>;
  };
  news: {
    listNews(category?: NewsCategory | string): Promise<NewsSummary[]>;
    getArticle(slug: string): Promise<NewsArticle | null>;
  };
  shop: {
    listProducts(category?: ProductCategory | string): Promise<Product[]>;
    getProduct(slug: string): Promise<Product | null>;
    quoteCart(input: {
      items: CartItemInput[];
      deliveryZone?: DeliveryZone | null;
    }): Promise<CartQuote>;
  };
  orders: {
    placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult>;
    trackOrder(input: TrackOrderInput): Promise<Order>;
  };
  contact: {
    submitEnquiry(input: ContactInput): Promise<ContactResult>;
  };
}
