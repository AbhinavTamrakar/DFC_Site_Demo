import { nepalDateKey } from "@/lib/matchday";
import type {
  ClubInfo,
  LeagueResult,
  Match,
  NewsArticle,
  Order,
  Player,
  Product,
  UpcomingSchedule,
} from "@/lib/types";

/* -------------------------------------------------------------------------- */
/*                                    Club                                    */
/* -------------------------------------------------------------------------- */

export const clubInfo: ClubInfo = {
  name: "Dhangadhi FC",
  shortName: "DFC",
  city: "Dhangadhi",
  province: "Sudurpashchim Province",
  country: "Nepal",
  foundedYear: 2021,
  founder: "Subash Shahi",
  unveiledBy: "Go Dreamers Pvt. Ltd.",
  homeGround: "To be announced",
  homeGroundStatus: "to_be_announced",
  colours: ["Yellow", "Blue", "Navy"],
  instagramUrl: "https://www.instagram.com/dhangadhifc/",
  currentCompetition: "Nepal Football League (NFL) 2027",
  leagueTitles: 0,
  leagueTitleStatus: "No league title yet.",
  summary:
    "Founded in 2021, Dhangadhi FC represent Dhangadhi and Sudurpashchim Province. Nepal Super League runners-up in 2021 and 2023, third in 2025, and now preparing for the Nepal Football League 2027.",
  story: [
    "Dhangadhi FC was founded in 2021 and unveiled under Go Dreamers Pvt. Ltd., with Subash Shahi as founder. The club carries the yellow and blue of Dhangadhi and Sudurpashchim Province.",
    "In the Nepal Super League, Dhangadhi finished as runners-up in 2021 and again in 2023. The club placed third in 2025. A first league title is still to come.",
    "Since 2026, Sudurpashchim Sports Ventures and Kantipur Media Group have backed the club. On the pitch, the next target is the Nepal Football League (NFL) 2027, with fixtures and a home ground still to be announced.",
  ],
  milestones: [
    {
      year: "2021",
      title: "Club unveiled",
      description:
        "Dhangadhi FC was founded and unveiled under Go Dreamers Pvt. Ltd., with Subash Shahi as founder.",
      emphasis: true,
    },
    {
      year: "2021",
      title: "NSL runners-up",
      description: "Finished as runners-up in the Nepal Super League.",
    },
    {
      year: "2023",
      title: "NSL runners-up again",
      description: "A second Nepal Super League runners-up finish.",
    },
    {
      year: "2025",
      title: "Third in the NSL",
      description:
        "Finished third in the Nepal Super League with three wins, two draws and one defeat in the league stage.",
    },
    {
      year: "2026",
      title: "New backing",
      description:
        "Sudurpashchim Sports Ventures and Kantipur Media Group began backing the club.",
    },
    {
      year: "2027",
      title: "NFL 2027",
      description:
        "Preparing for the Nepal Football League (NFL) 2027. Fixtures and home ground to be announced.",
      emphasis: true,
    },
  ],
  honours: [
    {
      competition: "Nepal Super League",
      result: "Runners-up",
      years: ["2021", "2023"],
      note: "Two-time NSL runners-up.",
      isTitle: false,
    },
    {
      competition: "Nepal Super League",
      result: "Third place",
      years: ["2025"],
      note: "Third in the 2025 Nepal Super League.",
      isTitle: false,
    },
  ],
  backers: [
    {
      name: "Go Dreamers Pvt. Ltd.",
      relationship: "Unveiled the club",
      since: "2021",
      description:
        "Dhangadhi FC was unveiled under Go Dreamers Pvt. Ltd. Subash Shahi is the club's founder.",
    },
    {
      name: "Sudurpashchim Sports Ventures",
      relationship: "Backer",
      since: "2026",
      description: "Backing Dhangadhi FC since 2026.",
    },
    {
      name: "Kantipur Media Group",
      relationship: "Backer",
      since: "2026",
      description: "Backing Dhangadhi FC since 2026.",
    },
  ],
  // No sponsors have been announced. The UI reserves this space for "Become a partner".
  sponsors: [],
  hero_image_url: null,
};

/* -------------------------------------------------------------------------- */
/*                                   Squad                                    */
/* -------------------------------------------------------------------------- */

/**
 * Only confirmed details are stored. Roles, positions and shirt numbers are
 * intentionally absent where the club has not announced them.
 */
export const squad: Player[] = [
  {
    id: "devendra-tamang",
    slug: "devendra-tamang",
    name: "Devendra Tamang",
    role: "Marquee",
    position: "Defender",
    birthYear: 1993,
    birthplace: "Jhapa, Nepal",
  },
  {
    id: "tikendra-singh-thapa",
    slug: "tikendra-singh-thapa",
    name: "Tikendra Singh Thapa",
    role: "City star",
    position: "Goalkeeper",
  },
  { id: "shishir-lekhi", slug: "shishir-lekhi", name: "Shishir Lekhi", role: "Squad" },
  {
    id: "ramchandra-wajee",
    slug: "ramchandra-wajee",
    name: "Ramchandra Wajee",
    role: "Squad",
  },
  {
    id: "dhirendra-bahadur-shaha",
    slug: "dhirendra-bahadur-shaha",
    name: "Dhirendra Bahadur Shaha",
    role: "Squad",
  },
  { id: "jhon-bista", slug: "jhon-bista", name: "Jhon Bista", role: "Squad" },
  { id: "saurav-limbu", slug: "saurav-limbu", name: "Saurav Limbu", role: "Squad" },
  { id: "pratap-sing-rai", slug: "pratap-sing-rai", name: "Pratap Sing Rai", role: "Squad" },
  { id: "pema-tamang", slug: "pema-tamang", name: "Pema Tamang", role: "Squad" },
  { id: "yubraj-dhakal", slug: "yubraj-dhakal", name: "Yubraj Dhakal", role: "Squad" },
  {
    id: "biswash-shrestha",
    slug: "biswash-shrestha",
    name: "Biswash Shrestha",
    role: "Squad",
  },
  {
    id: "bikey-chamling-rai",
    slug: "bikey-chamling-rai",
    name: "Bikey Chamling Rai",
    role: "Squad",
  },
  {
    id: "harish-raj-bhatta",
    slug: "harish-raj-bhatta",
    name: "Harish Raj Bhatta",
    role: "Squad",
  },
  { id: "babin-bohora", slug: "babin-bohora", name: "Babin Bohora", role: "Squad" },
  { id: "ashok-khawas", slug: "ashok-khawas", name: "Ashok Khawas", role: "Squad" },
  { id: "suresh-kumal", slug: "suresh-kumal", name: "Suresh Kumal", role: "Squad" },
  { id: "sanjaya-subba", slug: "sanjaya-subba", name: "Sanjaya Subba", role: "Squad" },
  { id: "dhiraj-bista", slug: "dhiraj-bista", name: "Dhiraj Bista", role: "Squad" },
  { id: "bharat-shah", slug: "bharat-shah", name: "Bharat Shah", role: "Squad" },
  {
    id: "hridayandra-bahadur-singh",
    slug: "hridayandra-bahadur-singh",
    name: "Hridayandra Bahadur Singh",
    role: "Squad",
  },
  {
    id: "ram-bhadhur-bohara",
    slug: "ram-bhadhur-bohara",
    name: "Ram Bhadhur Bohara",
    role: "Squad",
  },
  { id: "anmol-karki", slug: "anmol-karki", name: "Anmol Karki", role: "Squad" },
];

/* -------------------------------------------------------------------------- */
/*                              Fixtures & results                            */
/* -------------------------------------------------------------------------- */

export const leagueResults2025: LeagueResult[] = [
  {
    id: "nsl-2025-butwal-lumbini",
    season: 2025,
    competition: "Nepal Super League",
    stage: "League stage",
    opponent: "Butwal Lumbini",
    dhangadhiScore: 4,
    opponentScore: 1,
    outcome: "W",
  },
  {
    id: "nsl-2025-lalitpur-city",
    season: 2025,
    competition: "Nepal Super League",
    stage: "League stage",
    opponent: "Lalitpur City",
    dhangadhiScore: 0,
    opponentScore: 0,
    outcome: "D",
  },
  {
    id: "nsl-2025-pokhara-thunders",
    season: 2025,
    competition: "Nepal Super League",
    stage: "League stage",
    opponent: "Pokhara Thunders",
    dhangadhiScore: 0,
    opponentScore: 0,
    outcome: "D",
  },
  {
    id: "nsl-2025-kathmandu-rayzrs",
    season: 2025,
    competition: "Nepal Super League",
    stage: "League stage",
    opponent: "Kathmandu Rayzrs",
    dhangadhiScore: 3,
    opponentScore: 1,
    outcome: "W",
  },
  {
    id: "nsl-2025-jhapa-fc",
    season: 2025,
    competition: "Nepal Super League",
    stage: "League stage",
    opponent: "Jhapa FC",
    dhangadhiScore: 1,
    opponentScore: 0,
    outcome: "W",
  },
  {
    id: "nsl-2025-fc-chitwan",
    season: 2025,
    competition: "Nepal Super League",
    stage: "League stage",
    opponent: "FC Chitwan",
    dhangadhiScore: 1,
    opponentScore: 3,
    outcome: "L",
  },
];

export const upcomingSchedule: UpcomingSchedule = {
  competition: "Nepal Football League (NFL)",
  season: 2027,
  status: "to_be_announced",
  message:
    "Dhangadhi FC are preparing for the Nepal Football League (NFL) 2027. The fixture list will be published here once it is announced.",
  fixtures: [],
};

/**
 * Real fixture list for `GET /matches`. Empty because no NFL 2027 fixtures (or
 * kickoff dates) have been announced. As soon as the club confirms fixtures,
 * add real `Match` entries here (or serve them from the backend).
 */
export const matches: Match[] = [];

/**
 * Preview-only sample match, served by `mockApi.matches.getMatches({ preview: true })`
 * for `?matchday=preview` in mock mode. It is clearly labelled "Sample" in the popup
 * and must never be treated as a real fixture.
 */
export function buildSampleMatchdayMatch(now: Date = new Date()): Match {
  return {
    id: "sample-matchday-preview",
    opponent: "Sample Opponent",
    isHome: true,
    // Kickoff is generated for today's Nepal date so the preview always shows today's match.
    kickoffAt: `${nepalDateKey(now)}T17:30:00+05:45`,
    venue: "Sample venue",
    status: "scheduled",
  };
}

/* -------------------------------------------------------------------------- */
/*                                    News                                    */
/* -------------------------------------------------------------------------- */

const squadNames = squad.map((player) => player.name);

export const newsArticles: NewsArticle[] = [
  {
    slug: "nfl-2027-preparations",
    title: "Dhangadhi FC turn their focus to NFL 2027",
    excerpt:
      "Preparations are underway for the Nepal Football League (NFL) 2027, with the fixture list and home ground both to be announced.",
    category: "Club",
    publishedAt: "2026-12-22T09:00:00.000Z",
    isSample: true,
    image: {
      src: "/images/news/nfl-2027.svg",
      alt: "Graphic reading NFL 2027, fixtures to be announced",
    },
    body: [
      {
        type: "paragraph",
        text: "Dhangadhi FC's next campaign is the Nepal Football League (NFL) 2027. Preparations are underway, with the club's focus now on the new season.",
      },
      { type: "heading", text: "What is confirmed" },
      {
        type: "bullets",
        items: [
          "Dhangadhi FC are preparing for the Nepal Football League (NFL) 2027.",
          "The NFL 2027 fixture list is to be announced.",
          "The club's home ground is to be announced.",
        ],
      },
      {
        type: "paragraph",
        text: "Dhangadhi FC last competed in the Nepal Super League, where the club finished as runners-up in 2021 and 2023 and third in 2025. The club is still chasing its first league title.",
      },
      {
        type: "paragraph",
        text: "No sponsor partners have been announced for 2027. Brands interested in backing the club can start a partnership conversation through the club's contact page.",
      },
      {
        type: "paragraph",
        text: "For now, both the NFL 2027 fixture list and the club's home ground remain to be announced.",
      },
    ],
  },
  {
    slug: "devendra-tamang-marquee-2027",
    title: "Devendra Tamang named marquee player for 2027 squad",
    excerpt:
      "Defender Devendra Tamang, born in Jhapa in 1993, is the marquee player in Dhangadhi FC's 2027 squad.",
    category: "Squad",
    publishedAt: "2026-12-18T09:00:00.000Z",
    isSample: true,
    image: {
      src: "/images/marquee.jpg",
      alt: "Dhangadhi FC poster announcing Devendra Tamang as the club's marquee player",
    },
    body: [
      {
        type: "paragraph",
        text: "Devendra Tamang is Dhangadhi FC's marquee player for the 2027 squad.",
      },
      {
        type: "paragraph",
        text: "Tamang is a defender. He was born in Jhapa, Nepal, in 1993, and is listed as the club's marquee name on the 2027 squad board.",
      },
      { type: "heading", text: "At a glance" },
      {
        type: "bullets",
        items: [
          "Squad role: Marquee player",
          "Position: Defender",
          "Born: 1993",
          "Birthplace: Jhapa, Nepal",
        ],
      },
      {
        type: "paragraph",
        text: "The 22-player squad also includes goalkeeper Tikendra Singh Thapa, who holds the club's city star place. The group is preparing for the Nepal Football League (NFL) 2027.",
      },
    ],
  },
  {
    slug: "tikendra-singh-thapa-city-star",
    title: "Tikendra Singh Thapa takes the city star place",
    excerpt:
      "Goalkeeper Tikendra Singh Thapa is Dhangadhi FC's city star for the 2027 squad.",
    category: "Squad",
    publishedAt: "2026-12-16T09:00:00.000Z",
    isSample: true,
    image: {
      src: "/images/news/city-star.svg",
      alt: "Graphic reading City Star, Tikendra Singh Thapa, Goalkeeper",
    },
    body: [
      {
        type: "paragraph",
        text: "Tikendra Singh Thapa is Dhangadhi FC's city star for the 2027 squad. He plays as a goalkeeper.",
      },
      { type: "heading", text: "At a glance" },
      {
        type: "bullets",
        items: ["Squad role: City star", "Position: Goalkeeper"],
      },
      {
        type: "paragraph",
        text: "The city star place sits alongside the marquee role held by defender Devendra Tamang. Tikendra is one of 22 players in the squad preparing for the Nepal Football League (NFL) 2027.",
      },
    ],
  },
  {
    slug: "2027-squad-board-22-players",
    title: "The 2027 squad board: 22 players for the NFL campaign",
    excerpt:
      "Dhangadhi FC's 2027 squad board lists 22 players, led by marquee player Devendra Tamang and city star Tikendra Singh Thapa.",
    category: "Squad",
    publishedAt: "2026-12-14T09:00:00.000Z",
    isSample: true,
    image: {
      src: "/images/squad-board.jpg",
      alt: "Dhangadhi FC squad board for the NFL Auction 2027 listing 22 players",
    },
    body: [
      {
        type: "paragraph",
        text: "Dhangadhi FC's 2027 squad is made up of 22 players. The group was presented on the club's NFL Auction 2027 squad board, with Devendra Tamang named as marquee player and Tikendra Singh Thapa as city star.",
      },
      { type: "heading", text: "The 22-player squad" },
      {
        type: "bullets",
        items: squadNames.map((name, index) => {
          if (index === 0) return `${name} — Marquee player, defender`;
          if (index === 1) return `${name} — City star, goalkeeper`;
          return name;
        }),
      },
      {
        type: "paragraph",
        text: "Dhangadhi FC are preparing for the Nepal Football League (NFL) 2027. The fixture list is to be announced.",
      },
    ],
  },
  {
    slug: "2025-league-stage-review",
    title: "2025 league stage: three wins, two draws, one defeat",
    excerpt:
      "Dhangadhi FC finished third in the 2025 Nepal Super League. Here is the league-stage record, match by match.",
    category: "Matchday",
    publishedAt: "2026-12-10T09:00:00.000Z",
    isSample: true,
    image: {
      src: "/images/news/2025-review.svg",
      alt: "Graphic reviewing Dhangadhi FC's 2025 league stage: three wins, two draws, one defeat",
    },
    body: [
      {
        type: "paragraph",
        text: "Dhangadhi FC finished third in the 2025 Nepal Super League. The league-stage campaign produced three wins, two draws and one defeat from six matches.",
      },
      { type: "heading", text: "Results" },
      {
        type: "bullets",
        items: [
          "Butwal Lumbini 4–1 (Win)",
          "Lalitpur City 0–0 (Draw)",
          "Pokhara Thunders 0–0 (Draw)",
          "Kathmandu Rayzrs 3–1 (Win)",
          "Jhapa FC 1–0 (Win)",
          "FC Chitwan 1–3 (Loss)",
        ],
      },
      {
        type: "paragraph",
        text: "Dhangadhi FC's score is listed first in each result.",
      },
      {
        type: "paragraph",
        text: "The third-place finish followed Nepal Super League runners-up finishes in 2021 and 2023. Dhangadhi FC have not yet won a league title.",
      },
      {
        type: "paragraph",
        text: "The club is now preparing for the Nepal Football League (NFL) 2027.",
      },
    ],
  },
  {
    slug: "club-store-five-piece-collection",
    title: "Club store: five pieces in the yellow-and-blue collection",
    excerpt:
      "The demo club store carries a home jersey, training tee, scarf, cap and mug. Online payments are demo only.",
    category: "Store",
    publishedAt: "2026-12-08T09:00:00.000Z",
    isSample: true,
    image: {
      src: "/images/jersey.png",
      alt: "Dhangadhi FC yellow and blue home jersey",
    },
    body: [
      {
        type: "paragraph",
        text: "The Dhangadhi FC club store is a demo storefront for jerseys and merchandise. It does not sell match tickets.",
      },
      { type: "heading", text: "In the collection" },
      {
        type: "bullets",
        items: [
          "Home Jersey — Rs 1,500, sizes S to XXL",
          "Training Tee — Rs 1,000, sizes S to XXL",
          "Scarf — Rs 600",
          "Cap — Rs 500",
          "Mug — Rs 450",
        ],
      },
      {
        type: "paragraph",
        text: "Delivery is free inside Kathmandu Valley. Delivery to the rest of Nepal carries an extra Rs 200 in this demo. Checkout supports eSewa, Khalti and Cash on Delivery, with eSewa and Khalti shown as demo online payment options only. The store never asks for a PIN or OTP.",
      },
      {
        type: "paragraph",
        text: "All prices, stock, delivery fees and payment statuses will be decided by the club's backend when it is connected.",
      },
    ],
  },
];

/* -------------------------------------------------------------------------- */
/*                                    Shop                                    */
/* -------------------------------------------------------------------------- */

export const products: Product[] = [
  {
    id: "prod-home-jersey",
    slug: "home-jersey",
    name: "Home Jersey",
    category: "jerseys",
    price: 1500,
    currency: "NPR",
    imageUrl: "/images/jersey.png",
    imageAlt: "Dhangadhi FC yellow home jersey with blue trim and crest",
    description:
      "The yellow-and-blue Dhangadhi FC home jersey, as pictured. Available in sizes S to XXL.",
    details: ["Sizes S, M, L, XL and XXL", "Yellow and blue home colours", "As pictured"],
    sizes: ["S", "M", "L", "XL", "XXL"],
    stock: 36,
    featured: true,
  },
  {
    id: "prod-training-tee",
    slug: "training-tee",
    name: "Training Tee",
    category: "fanwear",
    price: 1000,
    currency: "NPR",
    imageUrl: "/images/products/training-tee.svg",
    imageAlt: "Dhangadhi FC blue training tee with a yellow chest stripe",
    description:
      "A blue training tee with a yellow chest stripe and DFC chest badge. Available in sizes S to XXL.",
    details: ["Sizes S, M, L, XL and XXL", "Blue with yellow chest stripe", "DFC chest badge"],
    sizes: ["S", "M", "L", "XL", "XXL"],
    stock: 48,
    featured: false,
  },
  {
    id: "prod-scarf",
    slug: "scarf",
    name: "Scarf",
    category: "accessories",
    price: 600,
    currency: "NPR",
    imageUrl: "/images/products/scarf.svg",
    imageAlt: "Dhangadhi FC yellow, blue and navy striped scarf with fringed ends",
    description:
      "A yellow, blue and navy striped scarf with fringed ends and Dhangadhi FC lettering.",
    details: ["One size", "Yellow, blue and navy stripes", "Fringed ends"],
    sizes: ["One Size"],
    stock: 60,
    featured: false,
  },
  {
    id: "prod-cap",
    slug: "cap",
    name: "Cap",
    category: "accessories",
    price: 500,
    currency: "NPR",
    imageUrl: "/images/products/cap.svg",
    imageAlt: "Navy Dhangadhi FC cap with a yellow front panel and blue visor",
    description:
      "A navy cap with a yellow front panel, blue visor and DFC lettering.",
    details: ["One size", "Navy crown, yellow front panel", "Blue curved visor"],
    sizes: ["One Size"],
    stock: 40,
    featured: false,
  },
  {
    id: "prod-mug",
    slug: "mug",
    name: "Mug",
    category: "accessories",
    price: 450,
    currency: "NPR",
    imageUrl: "/images/products/mug.svg",
    imageAlt: "Yellow Dhangadhi FC mug with a navy band and blue handle",
    description:
      "A yellow mug with a navy band, blue handle and Dhangadhi FC lettering.",
    details: ["One size", "Yellow with navy band", "Blue handle"],
    sizes: ["One Size"],
    stock: 30,
    featured: false,
  },
];

/* -------------------------------------------------------------------------- */
/*                             Demo order for tracking                        */
/* -------------------------------------------------------------------------- */

const seedOrderTime = "2026-12-01T10:30:00.000Z";

/** A read-only demo order so tracking can be tested before placing an order. */
export const seedTrackedOrder: Order = {
  orderNumber: "DFC-DEMO-0001",
  status: "shipped",
  paymentMethod: "esewa",
  paymentStatus: "paid",
  paymentIsDemo: true,
  items: [
    {
      productId: "prod-home-jersey",
      slug: "home-jersey",
      name: "Home Jersey",
      imageUrl: "/images/jersey.png",
      size: "L",
      quantity: 1,
      unitPrice: 1500,
      lineTotal: 1500,
    },
    {
      productId: "prod-scarf",
      slug: "scarf",
      name: "Scarf",
      imageUrl: "/images/products/scarf.svg",
      size: "One Size",
      quantity: 2,
      unitPrice: 600,
      lineTotal: 1200,
    },
  ],
  itemCount: 3,
  subtotal: 2700,
  deliveryFee: 0,
  total: 2700,
  currency: "NPR",
  customer: {
    fullName: "Demo Supporters",
    phone: "9800000000",
    email: "demo@example.com",
  },
  address: {
    province: "Bagmati",
    district: "Kathmandu",
    city: "Kathmandu",
    area: "Demo Road, Ward 1",
  },
  deliveryZone: "inside_valley",
  placedAt: seedOrderTime,
  updatedAt: "2026-12-03T08:15:00.000Z",
  events: [
    {
      status: "placed",
      message: "Demo order placed.",
      occurredAt: seedOrderTime,
    },
    {
      status: "confirmed",
      message: "Demo order confirmed.",
      occurredAt: "2026-12-01T12:00:00.000Z",
    },
    {
      status: "packed",
      message: "Demo order packed.",
      occurredAt: "2026-12-02T09:00:00.000Z",
    },
    {
      status: "shipped",
      message: "Demo order shipped.",
      occurredAt: "2026-12-03T08:15:00.000Z",
    },
  ],
};

export const SEED_ORDER_PHONE = "9800000000";
export const SEED_ORDER_TOKEN = "demo-tracking-token";
