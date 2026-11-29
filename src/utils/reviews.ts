export const REVIEW_VIDEO_BUCKET = "askapple-review-videos";

export const PRODUCT_TYPES = [
  "iPhone",
  "iPad",
  "Mac",
  "Apple Watch",
  "AirPods",
  "Apple TV",
  "Software",
  "Accessory",
  "Other",
] as const;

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
