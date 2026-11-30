import Link from "next/link";
import type { Metadata } from "next";
import ReviewForm from "@/components/ReviewForm";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Write a product review",
  description: "Share your hands-on experience with an Apple device or accessory on iDiscussion.",
  alternates: { canonical: "/reviews/new" },
  robots: { index: false, follow: true },
};

export default async function NewReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; type?: string }>;
}) {
  const { product, type } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <nav className="flex items-center gap-2 text-xs text-gray-400">
        <Link href="/" className="hover:text-[#0071e3]">
          Home
        </Link>
        <span>/</span>
        <Link href="/reviews" className="hover:text-[#0071e3]">
          Reviews
        </Link>
        <span>/</span>
        <span>Write a review</span>
      </nav>

      <h1 className="mt-5 text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
        Write a product review
      </h1>
      <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">
        Tell the community what worked, what didn&apos;t, and attach a video if you have one.
      </p>

      <div className="mt-7">
        <ReviewForm
          signedIn={!!user}
          initialProductName={product?.slice(0, 120) ?? ""}
          initialProductType={type ?? "iPhone"}
        />
      </div>
    </div>
  );
}
