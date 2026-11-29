export const REVIEW_VIDEO_BUCKET = "askapple-review-videos";

/** The five review categories. Duo is intentionally left without reviews. */
export const PRODUCT_TYPES = ["iPhone", "Mac", "AirPods", "Watch", "Duo"] as const;

export type ProductType = (typeof PRODUCT_TYPES)[number];

export const CATEGORY_BLURBS: Record<ProductType, string> = {
  iPhone: "Every iPhone model, from the newest Pro to older favourites.",
  Mac: "MacBooks, Mac mini, iMac and macOS.",
  AirPods: "AirPods Pro, AirPods Max and wireless audio.",
  Watch: "Every Apple Watch model, from Series to Ultra.",
  Duo: "The Duo category is open — no reviews have been posted yet.",
};

/** Product models shown inside each category, ordered like Apple's own lineup. */
export const PRODUCT_ORDER: Record<ProductType, string[]> = {
  iPhone: [
    "iPhone 18 Pro Max",
    "iPhone Duo",
    "iPhone 18 Pro",
    "iPhone 18",
    "iPhone 17 Pro",
    "iPhone 17",
  ],
  Mac: ["MacBook Neo", "MacBook Pro M4 Pro", "MacBook Air M4", "Mac mini M4"],
  AirPods: ["AirPods Pro 3", "AirPods Max 2"],
  Watch: ["Apple Watch Series 12", "Apple Watch Ultra 3", "Apple Watch Series 11"],
  Duo: ["iPhone Duo"],
};

/** Best-known non-Apple rival shown next to each product. */
export const PRODUCT_RIVALS: Record<string, string> = {
  "iPhone 18 Pro Max": "Samsung Galaxy S26 Ultra",
  "iPhone Duo": "Samsung Galaxy Z Fold 8",
  "iPhone 18 Pro": "Samsung Galaxy S26 Ultra",
  "iPhone 18": "Samsung Galaxy S26",
  "iPhone 17 Pro": "Samsung Galaxy S25 Ultra",
  "iPhone 17": "Samsung Galaxy S25",
  "MacBook Neo": "Microsoft Surface Laptop 7",
  "MacBook Pro M4 Pro": "Microsoft Surface Laptop Studio 2",
  "MacBook Air M4": "Microsoft Surface Laptop 7",
  "Mac mini M4": "Beelink SER9 Mini PC",
  "AirPods Pro 3": "Samsung Galaxy Buds3 Pro",
  "AirPods Max 2": "Sony WH-1000XM6",
  "Apple Watch Series 12": "Samsung Galaxy Watch 8",
  "Apple Watch Ultra 3": "Garmin fēnix 8",
  "Apple Watch Series 11": "Samsung Galaxy Watch 8",
};

/** US starting prices customers pay at Apple, before trade-in or promos. */
export const PRODUCT_PRICES: Record<string, string> = {
  "iPhone 18 Pro Max": "$1,399",
  "iPhone Duo": "$1,999",
  "iPhone 18 Pro": "$1,199",
  "iPhone 18": "$999",
  "iPhone 17 Pro": "$1,099",
  "iPhone 17": "$899",
  "MacBook Neo": "$699",
  "MacBook Pro M4 Pro": "$1,999",
  "MacBook Air M4": "$1,099",
  "Mac mini M4": "$599",
  "AirPods Pro 3": "$249",
  "AirPods Max 2": "$549",
  "Apple Watch Series 12": "$399",
  "Apple Watch Ultra 3": "$799",
  "Apple Watch Series 11": "$399",
};

/**
 * US starting/list prices for the rivals we currently show. Moderators update
 * these periodically; community submissions only provide the rival name.
 * List prices exclude trade-in credits and temporary promotions.
 */
export const RIVAL_PRICES: Record<string, string> = {
  "Samsung Galaxy S26 Ultra": "$1,399.99",
  "Samsung Galaxy Z Fold 8": "$1,899.99",
  "Samsung Galaxy Z Fold8": "$1,899.99",
  "Samsung Galaxy S26": "$999.99",
  "Samsung Galaxy S25 Ultra": "$1,299.99",
  "Samsung Galaxy S25": "$799.99",
  "Microsoft Surface Laptop 7": "$1,099.99",
  "Microsoft Surface Laptop Studio 2": "$1,999.99",
  "Beelink SER9 Mini PC": "$799",
  "Samsung Galaxy Buds3 Pro": "$249.99",
  "Sony WH-1000XM6": "$459.99",
  "Samsung Galaxy Watch 8": "$299.99",
  "Garmin fēnix 8": "$999.99",
  "Garmin Fenix 8": "$999.99",
};

/** Case-insensitive lookup so moderator-approved names still get a price. */
export function rivalPrice(name: string | null | undefined): string | null {
  if (!name) return null;
  const trimmed = name.trim();
  if (RIVAL_PRICES[trimmed]) return RIVAL_PRICES[trimmed];
  const match = Object.keys(RIVAL_PRICES).find(
    (key) => key.toLowerCase() === trimmed.toLowerCase(),
  );
  return match ? RIVAL_PRICES[match] : null;
}

/** Sort known models first (Apple's order), then any user-added models alphabetically. */
export function sortProducts(category: ProductType, names: string[]): string[] {
  const order = PRODUCT_ORDER[category] ?? [];
  return [...names].sort((a, b) => {
    const indexA = order.indexOf(a);
    const indexB = order.indexOf(b);
    if (indexA !== -1 && indexB !== -1) return indexA - indexB;
    if (indexA !== -1) return -1;
    if (indexB !== -1) return 1;
    return a.localeCompare(b);
  });
}

export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

/** Public URL for an uploaded review video. The bucket is public/read-only. */
export function reviewVideoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base}/storage/v1/object/public/${REVIEW_VIDEO_BUCKET}/${encodeURI(path)}`;
}

export function averageRating(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function formatRating(value: number): string {
  return value.toFixed(1);
}
