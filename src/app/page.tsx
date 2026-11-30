import Link from "next/link";
import type { Metadata } from "next";
import ProductSpecs from "@/components/ProductSpecs";
import Stars from "@/components/Stars";
import ThreadCard from "@/components/ThreadCard";
import { createClient } from "@/utils/supabase/server";
import { timeAgo } from "@/utils/format";
import {
  CATEGORY_BLURBS,
  PRODUCT_ORDER,
  PRODUCT_RIVALS,
  PRODUCT_TYPES,
  averageRating,
  formatRating,
  summarizeUsability,
} from "@/utils/reviews";
import type { ProductType } from "@/utils/reviews";
import type { ReviewWithAuthor, RivalSubmission, ThreadWithRelations } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const REVIEW_SELECT =
  "id, product_name, product_type, title, body, rating, created_at, profiles:askapple_profiles!askapple_reviews_author_id_fkey(id, full_name, avatar_url, reputation, role)";

export default async function HomePage() {
  const supabase = await createClient();

  const [recentResult, countResult, reviewsResult, rivalResult, usabilityResult] =
    await Promise.all([
      supabase
        .from("askapple_threads")
        .select(
          "id, title, is_solved, is_locked, is_pinned, view_count, post_count, last_activity_at, created_at, profiles:askapple_profiles!askapple_threads_author_id_fkey(id, full_name, avatar_url, reputation, role)",
        )
        .order("last_activity_at", { ascending: false })
        .limit(8),
      supabase.from("askapple_threads").select("*", { count: "exact", head: true }),
      supabase
        .from("askapple_reviews")
        .select(REVIEW_SELECT)
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("askapple_rival_submissions")
        .select("id, product_name, rival_name, status")
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(1000),
      supabase
        .from("askapple_usability_ratings")
        .select("product_name, rating")
        .limit(10000),
    ]);

  const recentThreads = (recentResult.data ?? []) as unknown as ThreadWithRelations[];
  const totalThreads = countResult.count ?? 0;
  const allReviews = (reviewsResult.data ?? []) as unknown as ReviewWithAuthor[];
  const usabilitySummaries = summarizeUsability(
    (usabilityResult.data ?? []) as Array<{ product_name: string; rating: number }>,
  );

  const approvedRivals = new Map<string, RivalSubmission>();
  for (const row of (rivalResult.data ?? []) as unknown as RivalSubmission[]) {
    const key = row.product_name.trim().toLowerCase();
    if (!approvedRivals.has(key)) approvedRivals.set(key, row);
  }

  const groupedReviews = new Map<string, ReviewWithAuthor[]>();
  for (const review of allReviews) {
    const list = groupedReviews.get(review.product_name) ?? [];
    list.push(review);
    groupedReviews.set(review.product_name, list);
  }

  const featuredProducts = [...groupedReviews.entries()]
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .slice(0, 4)
    .map(([name]) => name);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <section className="mb-14 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#0071e3]">
          Apple support, by the community
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-gray-900 sm:text-5xl dark:text-white">
          Ask anything Apple.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-500 dark:text-neutral-400">
          Get real answers from people who use Mac, iPhone, iPad and Apple Watch every day.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/reviews"
            className="rounded-full bg-[#0071e3] px-6 py-3 text-sm font-medium text-white hover:bg-[#0077ed]"
          >
            Reviews
          </Link>
          <Link
            href="/new"
            className="rounded-full border border-gray-300 px-6 py-3 text-sm font-medium hover:bg-white dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            Ask a question
          </Link>
          <Link
            href="/search"
            className="rounded-full border border-gray-300 px-6 py-3 text-sm font-medium hover:bg-white dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            Search the communities
          </Link>
        </div>
        <p className="mt-5 text-xs text-gray-400 dark:text-neutral-500">
          {allReviews.length} reviews · {totalThreads.toLocaleString()} questions from the community
        </p>
      </section>

      <section className="mb-14">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
              Reviews
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">
              Pick a category, compare prices and read real experiences.
            </p>
          </div>
          <Link href="/reviews" className="text-sm text-[#0071e3] hover:underline">
            See all reviews
          </Link>
        </div>

        <div className="mb-6 grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {PRODUCT_TYPES.map((category) => {
            const count = allReviews.filter((review) => review.product_type === category).length;
            return (
              <Link
                key={category}
                href={`/reviews?type=${encodeURIComponent(category)}`}
                className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-neutral-800 dark:bg-neutral-900"
                title={CATEGORY_BLURBS[category as ProductType]}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-gray-900 dark:text-white">{category}</span>
                  <span className="text-xs text-gray-400">{count}</span>
                </div>
              </Link>
            );
          })}
        </div>

        {featuredProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500 dark:border-neutral-700 dark:text-neutral-400">
            No reviews yet.{" "}
            <Link href="/reviews/new" className="text-[#0071e3] hover:underline">
              Write the first one
            </Link>
            .
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {featuredProducts.map((productName) => {
              const productReviews = groupedReviews.get(productName) ?? [];
              const latest = productReviews[0];
              const approvedRival = approvedRivals.get(productName.trim().toLowerCase());
              const rival = approvedRival?.rival_name ?? PRODUCT_RIVALS[productName];
              const avg = averageRating(productReviews.map((review) => review.rating));
              const category =
                PRODUCT_TYPES.find((type) => PRODUCT_ORDER[type].includes(productName)) ?? "Other";
              const authorName = latest.profiles?.full_name || "Guest";

              return (
                <div
                  key={productName}
                  className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {productName}
                    </h3>
                    <Link
                      href={`/reviews?type=${encodeURIComponent(category)}`}
                      className="text-xs text-[#0071e3] hover:underline"
                    >
                      {category}
                    </Link>
                  </div>

                  {category !== "Other" && (
                    <div className="mt-3">
                      <ProductSpecs
                        productName={productName}
                        rivalName={rival}
                        rivalLabel={approvedRival ? "Top rival · community pick" : "Top rival"}
                        summaries={usabilitySummaries}
                        compact
                      />
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Stars rating={avg} />
                    <span className="text-xs text-gray-500 dark:text-neutral-400">
                      {formatRating(avg)} · {productReviews.length} review
                      {productReviews.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <Link
                    href={`/reviews/${latest.id}`}
                    className="mt-4 block rounded-xl bg-gray-50 p-3 transition-colors hover:bg-gray-100 dark:bg-neutral-950 dark:hover:bg-neutral-800/60"
                  >
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{latest.title}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-gray-500 dark:text-neutral-400">
                      {latest.body}
                    </p>
                    <p className="mt-2 text-[11px] text-gray-400">
                      {authorName} · {timeAgo(latest.created_at)}
                    </p>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-white">
            Recent questions
          </h2>
          <Link href="/search" className="text-sm text-[#0071e3] hover:underline">
            See all
          </Link>
        </div>
        {recentThreads.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500 dark:border-neutral-700 dark:text-neutral-400">
            No questions yet. Be the first to{" "}
            <Link href="/new" className="text-[#0071e3] hover:underline">
              ask one
            </Link>
            .
          </div>
        ) : (
          <div className="space-y-3">
            {recentThreads.map((thread) => (
              <ThreadCard key={thread.id} thread={thread} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
