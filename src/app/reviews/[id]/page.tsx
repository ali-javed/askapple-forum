import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import Stars from "@/components/Stars";
import { createClient } from "@/utils/supabase/server";
import { SITE_URL } from "@/utils/site";
import { timeAgo } from "@/utils/format";
import {
  PRODUCT_PRICES,
  PRODUCT_RIVALS,
  formatRating,
  reviewVideoUrl,
  rivalPrice,
} from "@/utils/reviews";
import type { ReviewWithAuthor, RivalSubmission } from "@/types/database";

export const dynamic = "force-dynamic";

const REVIEW_SELECT =
  "id, product_name, product_type, title, body, rating, pros, cons, video_path, created_at, updated_at, profiles:askapple_profiles!askapple_reviews_author_id_fkey(id, full_name, avatar_url, reputation, role)";

async function loadReview(id: string): Promise<ReviewWithAuthor | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("askapple_reviews")
    .select(REVIEW_SELECT)
    .eq("id", id)
    .maybeSingle();
  return (data ?? null) as unknown as ReviewWithAuthor | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const review = await loadReview(id);
  if (!review) return { title: "Review not found" };

  const description = review.body.slice(0, 160).trim();
  const title = `${review.title} — ${review.product_name} review`;
  return {
    title,
    description,
    alternates: { canonical: `/reviews/${review.id}` },
    openGraph: {
      title: `${title} | iDiscussion`,
      description,
      url: `${SITE_URL}/reviews/${review.id}`,
      type: "article",
    },
  };
}

export default async function ReviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const review = await loadReview(id);
  if (!review) notFound();

  const supabase = await createClient();
  const { data: rivalData } = await supabase
    .from("askapple_rival_submissions")
    .select("id, product_name, rival_name, status")
    .eq("status", "approved")
    .eq("product_name", review.product_name)
    .maybeSingle();
  const approvedRival = rivalData as unknown as RivalSubmission | null;
  const rival = approvedRival?.rival_name ?? PRODUCT_RIVALS[review.product_name];
  const rivalPriceLabel = rivalPrice(rival);

  const authorName = review.profiles?.full_name || "Guest";
  const videoUrl = reviewVideoUrl(review.video_path);
  const pros = review.pros
    ?.split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const cons = review.cons
    ?.split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Review",
    itemReviewed: {
      "@type": "Product",
      name: review.product_name,
    },
    author: { "@type": "Person", name: authorName },
    datePublished: review.created_at,
    reviewRating: {
      "@type": "Rating",
      ratingValue: review.rating,
      bestRating: 5,
      worstRating: 1,
    },
    reviewBody: review.body,
    name: review.title,
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="flex items-center gap-2 text-xs text-gray-400">
        <Link href="/" className="hover:text-[#0071e3]">
          Home
        </Link>
        <span>/</span>
        <Link href="/reviews" className="hover:text-[#0071e3]">
          Reviews
        </Link>
        <span>/</span>
        <Link
          href={`/reviews?type=${encodeURIComponent(review.product_type)}`}
          className="hover:text-[#0071e3]"
        >
          {review.product_type}
        </Link>
      </nav>

      <article className="mt-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-blue-50 px-2.5 py-1 font-medium text-[#0071e3] dark:bg-blue-950/40">
            {review.product_type}
          </span>
          <span className="font-medium text-gray-600 dark:text-neutral-300">
            {review.product_name}
          </span>
          {PRODUCT_PRICES[review.product_name] && (
            <span className="rounded-full bg-blue-50 px-2.5 py-1 font-medium text-[#0071e3] dark:bg-blue-950/40">
              {PRODUCT_PRICES[review.product_name]} US
            </span>
          )}
          {rival && (
            <>
              <span className="rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-600 dark:bg-neutral-800 dark:text-neutral-300">
                {approvedRival ? "Community pick: " : "Top rival: "}
                {rival}
              </span>
              {rivalPriceLabel && (
                <span className="rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-600 dark:bg-neutral-800 dark:text-neutral-300">
                  {rivalPriceLabel} US
                </span>
              )}
            </>
          )}
        </div>

        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-gray-900 dark:text-white">
          {review.title}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Stars rating={review.rating} className="text-xl" />
          <span className="text-sm font-medium text-gray-700 dark:text-neutral-200">
            {formatRating(review.rating)} / 5
          </span>
          <span className="text-sm text-gray-400">·</span>
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-neutral-400">
            <Avatar name={authorName} size={24} />
            <span>{authorName}</span>
            <span>·</span>
            <span>{timeAgo(review.created_at)}</span>
          </div>
        </div>

        {videoUrl && (
          <div className="mt-7 overflow-hidden rounded-2xl border border-gray-200 bg-black dark:border-neutral-800">
            <video
              src={videoUrl}
              controls
              playsInline
              preload="metadata"
              className="max-h-[70vh] w-full"
            >
              Your browser does not support embedded video.
            </video>
          </div>
        )}

        {(pros?.length || cons?.length) && (
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            {pros && pros.length > 0 && (
              <div className="rounded-2xl border border-green-200 bg-green-50 p-5 dark:border-green-900/40 dark:bg-green-950/20">
                <h2 className="text-sm font-semibold text-green-800 dark:text-green-300">
                  What worked well
                </h2>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-green-900/80 dark:text-green-200/80">
                  {pros.map((line, index) => (
                    <li key={index}>{line}</li>
                  ))}
                </ul>
              </div>
            )}
            {cons && cons.length > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/40 dark:bg-amber-950/20">
                <h2 className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                  What could be better
                </h2>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-amber-900/80 dark:text-amber-200/80">
                  {cons.map((line, index) => (
                    <li key={index}>{line}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="mt-8 whitespace-pre-wrap text-[15px] leading-7 text-gray-700 dark:text-neutral-300">
          {review.body}
        </div>
      </article>

      <div className="mt-10 flex flex-wrap gap-3 border-t border-gray-200 pt-6 dark:border-neutral-800">
        <Link
          href="/reviews"
          className="rounded-full border border-gray-300 px-5 py-2.5 text-sm font-medium hover:bg-gray-50 dark:border-neutral-700 dark:hover:bg-neutral-900"
        >
          All reviews
        </Link>
        <Link
          href={`/reviews?type=${encodeURIComponent(review.product_type)}`}
          className="rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0077ed]"
        >
          All {review.product_type} reviews
        </Link>
      </div>
    </div>
  );
}
