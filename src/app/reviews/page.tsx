import Link from "next/link";
import type { Metadata } from "next";
import Avatar from "@/components/Avatar";
import Stars from "@/components/Stars";
import { createClient } from "@/utils/supabase/server";
import { timeAgo } from "@/utils/format";
import {
  CATEGORY_BLURBS,
  PRODUCT_ORDER,
  PRODUCT_PRICES,
  PRODUCT_RIVALS,
  PRODUCT_TYPES,
  averageRating,
  rivalPrice,
  formatRating,
  reviewVideoUrl,
  sortProducts,
} from "@/utils/reviews";
import type { ProductType } from "@/utils/reviews";
import type { ReviewWithAuthor, RivalSubmission } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Product reviews",
  description:
    "Honest, hands-on Apple product reviews from the iDiscussion community. Browse by category and model, see top rivals, and watch video reviews.",
  alternates: { canonical: "/reviews" },
};

const REVIEW_SELECT =
  "id, product_name, product_type, title, body, rating, pros, cons, video_path, created_at, updated_at, profiles:askapple_profiles!askapple_reviews_author_id_fkey(id, full_name, avatar_url, reputation, role)";

function ReviewCard({ review }: { review: ReviewWithAuthor }) {
  const authorName = review.profiles?.full_name || "Guest";
  return (
    <Link
      href={`/reviews/${review.id}`}
      className="block rounded-xl border border-gray-200 bg-white p-4 transition-shadow hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="flex items-center gap-2">
        <h4 className="font-semibold text-gray-900 dark:text-white">{review.title}</h4>
        {reviewVideoUrl(review.video_path) && (
          <span className="ml-auto rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-medium text-purple-600 dark:bg-purple-950/40 dark:text-purple-300">
            Video
          </span>
        )}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Stars rating={review.rating} />
        <span className="text-xs text-gray-500 dark:text-neutral-400">
          {formatRating(review.rating)}
        </span>
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-gray-600 dark:text-neutral-400">
        {review.body}
      </p>
      <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
        <Avatar name={authorName} size={20} />
        <span>{authorName}</span>
        <span>·</span>
        <span>{timeAgo(review.created_at)}</span>
      </div>
    </Link>
  );
}

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const activeType =
    type && PRODUCT_TYPES.includes(type as ProductType) ? (type as ProductType) : null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("askapple_reviews")
    .select(REVIEW_SELECT)
    .order("created_at", { ascending: false })
    .limit(5000);

  // Approved rival suggestions (chosen by a moderator) override the seeded rivals.
  const { data: rivalData } = await supabase
    .from("askapple_rival_submissions")
    .select("id, product_name, rival_name, status")
    .eq("status", "approved")
    .limit(1000);

  const approvedRivals = new Map<string, RivalSubmission>();
  for (const row of (rivalData ?? []) as unknown as RivalSubmission[]) {
    approvedRivals.set(row.product_name.trim().toLowerCase(), row);
  }

  const allReviews = (data ?? []) as unknown as ReviewWithAuthor[];
  const reviews = activeType
    ? allReviews.filter((review) => review.product_type === activeType)
    : allReviews;

  const grouped = new Map<string, ReviewWithAuthor[]>();
  for (const review of reviews) {
    const list = grouped.get(review.product_name) ?? [];
    list.push(review);
    grouped.set(review.product_name, list);
  }

  // Show the full model catalog for the selected category, including models
  // that have no reviews yet (such as the Duo).
  const catalog = activeType
    ? sortProducts(activeType, [
        ...new Set([...grouped.keys(), ...(PRODUCT_ORDER[activeType] ?? [])]),
      ])
    : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <section className="mb-9 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-[#0071e3]">
            From the community
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-gray-900 dark:text-white">
            Product reviews
          </h1>
          <p className="mt-3 max-w-2xl text-gray-500 dark:text-neutral-400">
            Real experiences from people who use these products every day. Pick a category to
            browse every product and its reviews.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <Link
            href="/rivals/new"
            className="rounded-full border border-gray-300 px-5 py-2.5 text-sm font-medium hover:bg-white dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            Suggest a rival
          </Link>
          <Link
            href="/reviews/new"
            className="rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0077ed]"
          >
            Write a review
          </Link>
        </div>
      </section>

      <section className="mb-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PRODUCT_TYPES.map((category) => {
            const count = allReviews.filter((review) => review.product_type === category).length;
            const selected = activeType === category;
            return (
              <Link
                key={category}
                href={`/reviews?type=${encodeURIComponent(category)}`}
                className={`rounded-2xl border p-4 transition-shadow hover:shadow-md ${
                  selected
                    ? "border-[#0071e3] bg-blue-50/60 dark:bg-blue-950/20"
                    : "border-gray-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-900 dark:text-white">{category}</span>
                  <span className="text-xs text-gray-400">{count}</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-neutral-400">
                  {CATEGORY_BLURBS[category]}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {activeType ? (
        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
                {activeType} reviews
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">
                {catalog.length} product{catalog.length === 1 ? "" : "s"} · {reviews.length} review
                {reviews.length === 1 ? "" : "s"} submitted by the community
              </p>
            </div>
            <Link href="/reviews" className="text-sm text-[#0071e3] hover:underline">
              All categories
            </Link>
          </div>

          <div className="space-y-9">
            {catalog.map((productName) => {
              const productReviews = grouped.get(productName) ?? [];
              const approvedRival = approvedRivals.get(productName.trim().toLowerCase());
              const rival = approvedRival?.rival_name ?? PRODUCT_RIVALS[productName];
              const rivalPriceLabel = rivalPrice(rival);
              const price = PRODUCT_PRICES[productName];
              const avg = averageRating(productReviews.map((review) => review.rating));
              return (
                <div
                  key={productName}
                  className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-baseline gap-3">
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                          {productName}
                        </h3>
                        {price && (
                          <span className="text-sm font-medium text-gray-700 dark:text-neutral-200">
                            {price}
                            <span className="ml-1 text-[11px] font-normal text-gray-400">
                              US
                            </span>
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {productReviews.length > 0 ? (
                          <>
                            <Stars rating={avg} />
                            <span className="text-xs text-gray-500 dark:text-neutral-400">
                              {formatRating(avg)} · {productReviews.length} review
                              {productReviews.length === 1 ? "" : "s"}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs text-gray-400">No reviews yet</span>
                        )}
                      </div>
                    </div>
                    {rival && (
                      <div className="max-w-xs rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 dark:border-neutral-700 dark:bg-neutral-950">
                        <p className="text-[10px] font-medium uppercase tracking-wide text-gray-400">
                          {approvedRival ? "Top rival · community pick" : "Top rival"}
                        </p>
                        <p className="mt-0.5 text-sm font-medium text-gray-700 dark:text-neutral-200">
                          {rival}
                        </p>
                        {rivalPriceLabel ? (
                          <p className="mt-1 text-[11px] font-medium text-gray-600 dark:text-neutral-300">
                            {rivalPriceLabel} US
                          </p>
                        ) : (
                          <p className="mt-1 text-[11px] text-gray-400">Price being added</p>
                        )}
                      </div>
                    )}
                  </div>

                  <Link
                    href="/rivals/new"
                    className="mt-3 inline-block text-xs text-[#0071e3] hover:underline"
                  >
                    Suggest a different rival
                  </Link>

                  {productReviews.length > 0 ? (
                    <div className="mt-5 grid gap-3 md:grid-cols-2">
                      {productReviews.map((review) => (
                        <ReviewCard key={review.id} review={review} />
                      ))}
                    </div>
                  ) : (
                    <p className="mt-5 rounded-xl border border-dashed border-gray-200 p-5 text-center text-sm text-gray-400 dark:border-neutral-800">
                      No reviews for this model yet.{" "}
                      <Link href="/reviews/new" className="text-[#0071e3] hover:underline">
                        Write the first one
                      </Link>
                      .
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section>
          <h2 className="mb-5 text-xl font-semibold text-gray-900 dark:text-white">
            Latest reviews
          </h2>
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 p-12 text-center dark:border-neutral-700">
              <p className="text-sm text-gray-500 dark:text-neutral-400">
                No reviews yet. Be the first to{" "}
                <Link href="/reviews/new" className="text-[#0071e3] hover:underline">
                  write one
                </Link>
                .
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {reviews.map((review) => (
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
                  <h3 className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">
                    {review.title}
                  </h3>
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
                    <Avatar name={review.profiles?.full_name || "Guest"} size={22} />
                    <span>{review.profiles?.full_name || "Guest"}</span>
                    <span>·</span>
                    <span>{timeAgo(review.created_at)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
