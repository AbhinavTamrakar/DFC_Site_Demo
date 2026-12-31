import { normalizePhone } from "@/lib/format";
import type {
  CartItemInput,
  CartQuote,
  CartQuoteIssue,
  CartQuoteLine,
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
  ProductCategory,
  TrackOrderInput,
  UpcomingSchedule,
} from "@/lib/types";
import type { Services } from "@/lib/services/contracts";
import { ApiError } from "@/lib/services/errors";
import {
  SEED_ORDER_PHONE,
  SEED_ORDER_TOKEN,
  buildSampleMatchdayMatch,
  clubInfo,
  leagueResults2025,
  matches,
  newsArticles,
  products,
  seedTrackedOrder,
  squad,
  upcomingSchedule,
} from "./data";
import { findMockOrder, saveMockOrder } from "./order-store";

const DELIVERY_FEES: Record<DeliveryZone, number> = {
  inside_valley: 0,
  outside_valley: 200,
};

const NEWS_CATEGORIES: NewsCategory[] = ["Club", "Squad", "Matchday", "Store"];
const PRODUCT_CATEGORIES: ProductCategory[] = ["jerseys", "fanwear", "accessories"];

function delay(ms = 220): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function toNewsSummary(article: NewsArticle): NewsSummary {
  return {
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt,
    category: article.category,
    publishedAt: article.publishedAt,
    isSample: article.isSample,
    image: article.image,
  };
}

/**
 * Authoritative (for the mock) price, stock and delivery calculation.
 * A real backend would do the same work on the server.
 */
function buildQuote(items: CartItemInput[], deliveryZone: DeliveryZone | null): CartQuote {
  const issues: CartQuoteIssue[] = [];
  const lines: CartQuoteLine[] = [];

  for (const item of items) {
    const product = products.find((candidate) => candidate.id === item.productId);
    const quantity = Math.floor(Number(item.quantity));

    if (!product) {
      issues.push({
        productId: item.productId,
        code: "unavailable",
        message: "One item in your bag is no longer available and was removed from the total.",
      });
      lines.push({
        productId: item.productId,
        slug: "",
        name: "Unavailable item",
        imageUrl: "",
        size: item.size,
        quantity: Number.isFinite(quantity) ? Math.max(quantity, 0) : 0,
        unitPrice: 0,
        lineTotal: 0,
        availableStock: 0,
        inStock: false,
      });
      continue;
    }

    const safeQuantity = Number.isFinite(quantity) ? Math.max(quantity, 0) : 0;
    let inStock = true;

    if (!Number.isFinite(quantity) || safeQuantity < 1) {
      inStock = false;
      issues.push({
        productId: product.id,
        code: "invalid_quantity",
        message: `Choose a quantity of at least 1 for ${product.name}.`,
      });
    } else if (!product.sizes.includes(item.size)) {
      inStock = false;
      issues.push({
        productId: product.id,
        code: "unavailable",
        message: `The selected size for ${product.name} is not available.`,
      });
    } else if (product.stock <= 0) {
      inStock = false;
      issues.push({
        productId: product.id,
        code: "out_of_stock",
        message: `${product.name} is out of stock.`,
      });
    } else if (safeQuantity > product.stock) {
      inStock = false;
      issues.push({
        productId: product.id,
        code: "insufficient_stock",
        message: `Only ${product.stock} of ${product.name} left in stock.`,
      });
    }

    const lineTotal = product.price * safeQuantity;
    lines.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      imageUrl: product.imageUrl,
      size: item.size,
      quantity: safeQuantity,
      unitPrice: product.price,
      lineTotal,
      availableStock: product.stock,
      inStock,
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const deliveryFee = deliveryZone ? DELIVERY_FEES[deliveryZone] : null;
  const total = deliveryFee === null ? null : subtotal + deliveryFee;

  let deliveryNote = "Free inside Kathmandu Valley; Rs 200 for the rest of Nepal. Confirmed at checkout.";
  if (deliveryZone === "inside_valley") deliveryNote = "Free delivery inside Kathmandu Valley.";
  if (deliveryZone === "outside_valley") deliveryNote = "Delivery outside Kathmandu Valley: Rs 200.";

  return {
    currency: "NPR",
    lines,
    itemCount,
    subtotal,
    deliveryZone,
    deliveryFee,
    total,
    issues,
    deliveryNote,
  };
}

function buildOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `DFC-${year}-${suffix}`;
}

function buildToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mock-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const paymentLabels = {
  esewa: "eSewa",
  khalti: "Khalti",
  cod: "Cash on Delivery",
} as const;

export const mockApi: Services = {
  branding: {
    async get() {
      return {
        logoUrl: null,
        faviconUrl: null,
        socialLinks: {
          facebook: "",
          instagram: "https://www.instagram.com/dhangadhifc/",
          twitter: "",
          youtube: "",
          tiktok: "",
        },
        updatedAt: null,
      };
    },
  },

  club: {
    async getClub() {
      return clone(clubInfo);
    },
  },

  squad: {
    async getSquad() {
      return clone(squad) as Player[];
    },
  },

  matches: {
    async getResults() {
      return clone(leagueResults2025) as LeagueResult[];
    },
    async getUpcomingSchedule() {
      return clone(upcomingSchedule) as UpcomingSchedule;
    },
    async getMatches(options?: { preview?: boolean }) {
      // `preview` is the mock-only demo hook for `?matchday=preview`.
      if (options?.preview) return [buildSampleMatchdayMatch()];
      return clone(matches) as Match[];
    },
  },

  news: {
    async listNews(category?: NewsCategory | string) {
      const all = [...newsArticles].sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
      );
      const filtered =
        !category || category === "all"
          ? all
          : all.filter((article) =>
              NEWS_CATEGORIES.includes(category as NewsCategory)
                ? article.category === category
                : false,
            );
      return clone(filtered.map(toNewsSummary));
    },
    async getArticle(slug: string) {
      const article = newsArticles.find((item) => item.slug === slug);
      return article ? clone(article) : null;
    },
  },

  shop: {
    async listProducts(category?: ProductCategory | string) {
      const filtered =
        !category || category === "all"
          ? products
          : products.filter((product) =>
              PRODUCT_CATEGORIES.includes(category as ProductCategory)
                ? product.category === category
                : false,
            );
      return clone(filtered);
    },
    async getProduct(slug: string) {
      const product = products.find((item) => item.slug === slug);
      return product ? clone(product) : null;
    },
    async quoteCart({ items, deliveryZone = null }) {
      return buildQuote(items, deliveryZone);
    },
  },

  orders: {
    async placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
      await delay(450);

      if (!input.items.length) {
        throw new ApiError("Your bag is empty.", 422, "empty_cart");
      }

      const quote = buildQuote(input.items, input.deliveryZone);
      if (quote.issues.length > 0) {
        throw new ApiError(
          quote.issues[0]?.message ?? "Some items in your bag are no longer available.",
          422,
          "cart_not_ready",
          quote.issues,
        );
      }

      const fullName = input.customer.fullName.trim();
      const phone = normalizePhone(input.customer.phone);
      if (fullName.length < 2) {
        throw new ApiError("Please enter your full name.", 422, "invalid_name");
      }
      if (!/^9\d{9}$/.test(phone)) {
        throw new ApiError(
          "Please enter a valid 10-digit Nepal mobile number.",
          422,
          "invalid_phone",
        );
      }
      if (input.customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.customer.email)) {
        throw new ApiError("Please enter a valid email address.", 422, "invalid_email");
      }
      if (!input.address.province || !input.address.district.trim() || !input.address.city.trim() || !input.address.area.trim()) {
        throw new ApiError("Please complete your delivery address.", 422, "invalid_address");
      }

      const now = new Date().toISOString();
      const orderNumber = buildOrderNumber();
      const token = buildToken();
      const isCash = input.paymentMethod === "cod";
      const paymentLabel = paymentLabels[input.paymentMethod];

      const order: Order = {
        orderNumber,
        status: "confirmed",
        paymentMethod: input.paymentMethod,
        paymentStatus: isCash ? "unpaid" : "paid",
        paymentIsDemo: true,
        items: quote.lines.map((line) => ({
          productId: line.productId,
          slug: line.slug,
          name: line.name,
          imageUrl: line.imageUrl,
          size: line.size,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          lineTotal: line.lineTotal,
        })),
        itemCount: quote.itemCount,
        subtotal: quote.subtotal,
        deliveryFee: quote.deliveryFee ?? 0,
        total: quote.total ?? quote.subtotal,
        currency: quote.currency,
        customer: {
          fullName,
          phone,
          ...(input.customer.email?.trim() ? { email: input.customer.email.trim() } : {}),
        },
        address: {
          province: input.address.province,
          district: input.address.district.trim(),
          city: input.address.city.trim(),
          area: input.address.area.trim(),
          ...(input.address.landmark?.trim() ? { landmark: input.address.landmark.trim() } : {}),
        },
        deliveryZone: input.deliveryZone,
        placedAt: now,
        updatedAt: now,
        events: [
          {
            status: "placed",
            message: isCash
              ? "Order placed. Payment will be collected in cash on delivery."
              : `Demo ${paymentLabel} payment recorded. No real money was charged.`,
            occurredAt: now,
          },
          {
            status: "confirmed",
            message: "Order confirmed by the demo store.",
            occurredAt: now,
          },
        ],
      };

      saveMockOrder({ order, token });
      return { order: clone(order), tracking: { orderNumber, token } };
    },

    async trackOrder(input: TrackOrderInput): Promise<Order> {
      await delay(350);

      const orderNumber = input.orderNumber.trim().toUpperCase();
      if (!orderNumber) {
        throw new ApiError("Enter your order number.", 422, "invalid_order_number");
      }

      const stored = findMockOrder(orderNumber);
      const isSeed = orderNumber === seedTrackedOrder.orderNumber;
      const order = stored?.order ?? (isSeed ? seedTrackedOrder : undefined);

      if (!order) {
        throw new ApiError(
          "We could not find an order with that number. Check the order number and try again.",
          404,
          "order_not_found",
        );
      }

      const token = input.token?.trim();
      const phone = input.phone ? normalizePhone(input.phone) : "";
      const expectedToken = stored?.token ?? (isSeed ? SEED_ORDER_TOKEN : "");
      const expectedPhone = isSeed ? SEED_ORDER_PHONE : order.customer.phone;

      const tokenMatches = !!token && token === expectedToken;
      const phoneMatches = !!phone && phone === normalizePhone(expectedPhone);

      if (!token && !phone) {
        throw new ApiError(
          "Enter the phone number used when the order was placed.",
          422,
          "tracking_details_required",
        );
      }

      if (!tokenMatches && !phoneMatches) {
        throw new ApiError(
          "We could not find an order with those details. Check the order number and phone number.",
          404,
          "order_not_found",
        );
      }

      return clone(order);
    },
  },

  payments: {
    async getMethods(): Promise<PaymentMethods> {
      // Every method is an in-browser demo in mock mode; no real gateway is called.
      return {
        esewa: { enabled: true, mode: null },
        khalti: { enabled: true, mode: null },
        cod: { enabled: true, mode: null },
      };
    },
  },

  contact: {
    async submitEnquiry(input: ContactInput): Promise<ContactResult> {
      await delay(450);

      if (input.name.trim().length < 2) {
        throw new ApiError("Please enter your name.", 422, "invalid_name");
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
        throw new ApiError("Please enter a valid email address.", 422, "invalid_email");
      }
      if (input.message.trim().length < 10) {
        throw new ApiError("Please write a message of at least 10 characters.", 422, "invalid_message");
      }

      return {
        reference: `DFC-MSG-${Math.floor(1000 + Math.random() * 9000)}`,
        message: "Your message has been received by the demo service. No real email was sent.",
      };
    },
  },
};
