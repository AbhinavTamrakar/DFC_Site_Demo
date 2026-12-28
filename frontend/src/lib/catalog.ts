import type { NewsCategory, ProductCategory } from "@/lib/types";

export const SHOP_CATEGORIES: Array<{ value: ProductCategory; label: string }> = [
  { value: "jerseys", label: "Jerseys" },
  { value: "fanwear", label: "Fanwear" },
  { value: "accessories", label: "Accessories" },
];

export const SHOP_CATEGORY_LABELS: Record<ProductCategory, string> = {
  jerseys: "Jerseys",
  fanwear: "Fanwear",
  accessories: "Accessories",
};

export const NEWS_CATEGORIES: NewsCategory[] = ["Club", "Squad", "Matchday", "Store"];

export function isProductCategory(value: string): value is ProductCategory {
  return SHOP_CATEGORIES.some((category) => category.value === value);
}

export function isNewsCategory(value: string): value is NewsCategory {
  return NEWS_CATEGORIES.includes(value as NewsCategory);
}
