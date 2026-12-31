import type {
  AdminProduct,
  AdminProductCategory,
  AdminProductImportRow,
  AdminProductSize,
} from "@/lib/admin/api";

export const PRODUCT_CATEGORIES: readonly AdminProductCategory[] = [
  "jerseys",
  "fanwear",
  "accessories",
];

export const PRODUCT_SIZES: readonly AdminProductSize[] = [
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "One Size",
];

export const PRODUCT_CSV_HEADERS = [
  "id",
  "slug",
  "name",
  "category",
  "price",
  "stock",
  "badge",
  "description",
  "image_url",
  "image_alt",
  "sizes",
  "details",
  "featured",
  "sort_order",
] as const;

type ProductCsvHeader = (typeof PRODUCT_CSV_HEADERS)[number];

export const PRODUCT_TEMPLATE_ROW: Record<ProductCsvHeader, string> = {
  id: "",
  slug: "",
  name: "New Product",
  category: "accessories",
  price: "500",
  stock: "10",
  badge: "",
  description: "A new Dhangadhi FC product.",
  image_url: "",
  image_alt: "",
  sizes: "One Size",
  details: "One size|Dhangadhi FC crest",
  featured: "false",
  sort_order: "",
};

export interface ProductCsvError {
  row: number;
  message: string;
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const input = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < input.length; i++) {
    const char = input[i];

    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"' && field === "") {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += char;
    }
  }

  if (field !== "" || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  }

  return rows;
}

export function escapeCsvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function buildProductCsvRows(products: AdminProduct[]): string[][] {
  return [
    [...PRODUCT_CSV_HEADERS],
    ...products.map((product) => [
      product.id,
      product.slug,
      product.name,
      product.category,
      String(product.price),
      String(product.stock),
      product.badge ?? "",
      product.description ?? "",
      product.image_url ?? "",
      product.image_alt ?? "",
      (product.sizes ?? []).join("|"),
      (product.details ?? []).join("|"),
      product.featured ? "true" : "false",
      String(product.sort_order ?? 1),
    ]),
  ];
}

export function buildProductTemplateRows(): string[][] {
  return [
    [...PRODUCT_CSV_HEADERS],
    PRODUCT_CSV_HEADERS.map((header) => PRODUCT_TEMPLATE_ROW[header]),
  ];
}

function isProductCategory(value: string): value is AdminProductCategory {
  return (PRODUCT_CATEGORIES as readonly string[]).includes(value);
}

function isProductSize(value: string): value is AdminProductSize {
  return (PRODUCT_SIZES as readonly string[]).includes(value);
}

function parseBoolean(value: string): boolean | null {
  const normalized = value.trim().toLowerCase();
  if (normalized === "" || normalized === "false" || normalized === "0" || normalized === "no" || normalized === "n") {
    return false;
  }
  if (normalized === "true" || normalized === "1" || normalized === "yes" || normalized === "y") {
    return true;
  }
  return null;
}

export function parseProductsCsv(text: string): {
  rows: AdminProductImportRow[];
  errors: ProductCsvError[];
} {
  const table = parseCsv(text);
  if (table.length < 2) {
    return {
      rows: [],
      errors: [{ row: 1, message: "File must contain a header row and at least one data row." }],
    };
  }

  const headers = table[0].map((header) => header.trim().toLowerCase());
  const required = ["name", "category", "price", "stock"];
  const missing = required.filter((header) => !headers.includes(header));
  if (missing.length > 0) {
    return {
      rows: [],
      errors: [{ row: 1, message: `CSV is missing required column(s): ${missing.join(", ")}.` }],
    };
  }

  const rows: AdminProductImportRow[] = [];
  const errors: ProductCsvError[] = [];

  for (let i = 1; i < table.length; i++) {
    const rowNumber = i + 1;
    const record: Record<string, string> = {};
    headers.forEach((header, index) => {
      record[header] = (table[i][index] ?? "").trim();
    });

    const name = record.name ?? "";
    if (!name) {
      errors.push({ row: rowNumber, message: "name is required" });
      continue;
    }

    const categoryValue = (record.category ?? "").toLowerCase();
    if (!isProductCategory(categoryValue)) {
      errors.push({
        row: rowNumber,
        message: `category must be one of: ${PRODUCT_CATEGORIES.join(", ")}`,
      });
      continue;
    }

    const rawPrice = record.price ?? "";
    if (!/^\d+$/.test(rawPrice)) {
      errors.push({ row: rowNumber, message: "price must be a non-negative whole number" });
      continue;
    }

    const rawStock = record.stock ?? "";
    if (!/^\d+$/.test(rawStock)) {
      errors.push({ row: rowNumber, message: "stock must be a non-negative whole number" });
      continue;
    }

    const rawSortOrder = record.sort_order ?? "";
    if (rawSortOrder !== "" && (!/^\d+$/.test(rawSortOrder) || Number(rawSortOrder) < 1)) {
      errors.push({ row: rowNumber, message: "sort_order must be a positive whole number" });
      continue;
    }

    const featured = parseBoolean(record.featured ?? "");
    if (featured === null) {
      errors.push({ row: rowNumber, message: 'featured must be "true" or "false"' });
      continue;
    }

    const rawSizes = (record.sizes ?? "")
      .split(/[|,]/)
      .map((value) => value.trim())
      .filter((value) => value !== "");
    if (rawSizes.length === 0) {
      rawSizes.push("One Size");
    }

    const sizes: AdminProductSize[] = [];
    let invalidSize: string | null = null;
    for (const rawSize of rawSizes) {
      if (!isProductSize(rawSize)) {
        invalidSize = rawSize;
        break;
      }
      sizes.push(rawSize);
    }
    if (invalidSize !== null) {
      errors.push({
        row: rowNumber,
        message: `Unknown size "${invalidSize}". Allowed sizes: ${PRODUCT_SIZES.join(", ")}`,
      });
      continue;
    }

    const details = (record.details ?? "")
      .split(/[|\r\n]+/)
      .map((value) => value.trim())
      .filter((value) => value !== "");

    rows.push({
      row: rowNumber,
      id: record.id || null,
      slug: record.slug || null,
      name,
      category: categoryValue,
      price: Number(rawPrice),
      stock: Number(rawStock),
      badge: record.badge || null,
      description: record.description ?? "",
      image_url: record.image_url || null,
      image_alt: record.image_alt || null,
      sizes,
      details,
      featured,
      ...(rawSortOrder === "" ? {} : { sort_order: Number(rawSortOrder) }),
    });
  }

  return { rows, errors };
}

/** Build an export filename for the products CSV. */
export function productCsvFilename(prefix: string): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${prefix}-${now.getFullYear()}-${month}-${day}.csv`;
}
