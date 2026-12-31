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
  PaymentMethods,
  PlaceOrderInput,
  PlaceOrderResult,
  Player,
  Product,
  ProductCategory,
  SiteBranding,
  TrackOrderInput,
  UpcomingSchedule,
} from "@/lib/types";
import type { Services } from "@/lib/services/contracts";
import { ApiError } from "@/lib/services/errors";
import { apiRequest } from "../http";

function query(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value && value !== "all") search.set(key, value);
  }
  const value = search.toString();
  return value ? `?${value}` : "";
}

async function getOrNull<T>(path: string): Promise<T | null> {
  try {
    return await apiRequest<T>(path);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** REST implementation of the service contract. Base URL comes from NEXT_PUBLIC_API_BASE_URL. */
export const restApi: Services = {
  branding: {
    get: () => apiRequest<SiteBranding>("/settings"),
  },

  club: {
    getClub: () => apiRequest<ClubInfo>("/club"),
  },

  squad: {
    getSquad: () => apiRequest<Player[]>("/squad"),
  },

  matches: {
    getResults: () => apiRequest<LeagueResult[]>("/matches/results"),
    getUpcomingSchedule: () => apiRequest<UpcomingSchedule>("/matches/upcoming"),
    // The hero `preview` option is mock-only; the real endpoint always returns real matches.
    getMatches: () => apiRequest<Match[]>("/matches"),
  },

  news: {
    listNews: (category?: NewsCategory | string) =>
      apiRequest<NewsSummary[]>(`/news${query({ category })}`),
    getArticle: (slug: string) => getOrNull<NewsArticle>(`/news/${encodeURIComponent(slug)}`),
  },

  shop: {
    listProducts: (category?: ProductCategory | string) =>
      apiRequest<Product[]>(`/products${query({ category })}`),
    getProduct: (slug: string) => getOrNull<Product>(`/products/${encodeURIComponent(slug)}`),
    quoteCart: ({
      items,
      deliveryZone = null,
    }: {
      items: CartItemInput[];
      deliveryZone?: DeliveryZone | null;
    }) =>
      apiRequest<CartQuote>("/cart/quote", {
        method: "POST",
        body: { items, deliveryZone },
      }),
  },

  orders: {
    placeOrder: (input: PlaceOrderInput) =>
      apiRequest<PlaceOrderResult>("/orders", { method: "POST", body: input }),
    trackOrder: (input: TrackOrderInput) =>
      apiRequest<Order>("/orders/track", { method: "POST", body: input }),
  },

  payments: {
    getMethods: () => apiRequest<PaymentMethods>("/payments/methods"),
  },

  contact: {
    submitEnquiry: (input: ContactInput) =>
      apiRequest<ContactResult>("/contact", { method: "POST", body: input }),
  },
};
