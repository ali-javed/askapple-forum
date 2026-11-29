import Link from "next/link";
import type { Metadata } from "next";
import Avatar from "@/components/Avatar";
import Stars from "@/components/Stars";
import { createClient } from "@/utils/supabase/server";
import { timeAgo } from "@/utils/format";
import { formatRating, PRODUCT_TYPES, reviewVideoUrl } from "@/utils/reviews";
import type { ReviewWithAuthor } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Product reviews",
  description:
    "Honest, hands-on Apple product reviews from the iDiscussion community. Compare ratings and watch video reviews.",
  alternates: { canonical: "/reviews" },
};

const REVIEW_SELECT =
  "id, product_name, product_type, title, body, rating, pros, cons, video_path, created_at, updated_at, profiles:askapple_profiles!askapple_reviews_author_id_fkey(id, full_name, avatar_url, reputation, role)";

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const activeType = type && PRODUCT_TYPES.includes(type as (typeof PRODUCT_TYPES)[number])
    ? type
    : null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("askapple_reviews")
    .select(REVIEW_SELECT)
    .order("created_at", { ascending: false })
    .limit(5000);

  const allReviews = (data ?? []) as unknown as ReviewWithAuthor[];
  const reviews = activeType
    ? allReviews.filter((review) => review.product_type === activeType)
    : allReviews;

  const availableTypes = [...new Set(allReviews.map((review) => review.product_type))].sort();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <section className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-[#0071e3]">
            From the community
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-gray-900 dark:text-white">
            Product reviews
          </h1>
          <p className="mt-3 max-w-2xl text-gray-500 dark:text-neutral-400">
            Real experiences with Apple devices and accessories — with ratings, pros and cons,
            and video reviews.
          </p>
        </div>
        <div className="flex shrink-0 gap-3">
          <Link
            href="/compare"
            className="rounded-full border border-gray-300 px-5 py-2.5 text-sm font-medium hover:bg-white dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            Compare products
          </Link>
          <Link
            href="/reviews/new"
            className="rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0077ed]"
          >
            Write a review
          </Link>
        </div>
      </section>

      {availableTypes.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          <Link
            href="/reviews"
            className={`rounded-full px-4 py-1.5 text-sm ${
              activeType
                ? "border border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900"
                : "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
            }`}
          >
            All
          </Link>
          {availableTypes.map((productType) => (
            <Link
              key={productType}
              href={`/reviews?type=${encodeURIComponent(productType)}`}
              className={`rounded-full px-4 py-1.5 text-sm ${
                activeType === productType
                  ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                  : "border border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900"
              }`}
            >
              {productType}
            </Link>
          ))}
        </div>
      )}

      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 p-12 text-center dark:border-neutral-700">
          <p className="text-sm text-gray-500 dark:text-neutral-400">
            No reviews here yet. Be the first to{" "}
            <Link href="/reviews/new" className="text-[#0071e3] hover:underline">
              write one
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((review) => {
            const authorName = review.profiles?.full_name || "Guest";
            return (
              <Link
                key={review.id}
                href={`/reviews/${review.id}`}
                className="block rounded-2xl border border-gray-200 bg-white p-5 transition-shadow hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 font-medium text-[#0071e3] dark:bg-blue-950/40">
                    {review.product_type}
                  </span>
                  <span className="font-medium text-gray-600 dark:text-neutral-300">
                    {review.product_name}
                  </span>
                  {reviewVideoUrl(review.video_path) && (
                    <span className="ml-auto rounded-full bg-purple-50 px-2.5 py-1 font-medium text-purple-600 dark:bg-purple-950/40 dark:text-purple-300">
                      Video
                    </span>
                  )}
                </div>
                <h2 className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">
                  {review.title}
                </h2>
                <div className="mt-2 flex items-center gap-2">
                  <Stars rating={review.rating} />
                  <span className="text-xs text-gray-500 dark:text-neutral-400">
                    {formatRating(review.rating)}
                  </span>
                </div>
                <p className="mt-3 line-clamp-3 text-sm text-gray-600 dark:text-neutral-400">
                  {review.body}
                </p>
                <div className="mt-4 flex items-center gap-2 text-xs text-gray-400">
                  <Avatar name={authorName} size={22} />
                  <span>{authorName}</span>
                  <span>·</span>
                  <span>{timeAgo(review.created_at)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
