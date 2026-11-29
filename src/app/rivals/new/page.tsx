import type { Metadata } from "next";
import Link from "next/link";
import RivalForm from "@/components/RivalForm";

export const metadata: Metadata = {
  title: "Suggest a top rival",
  description: "Suggest the name of the best non-Apple rival for an Apple product.",
  alternates: { canonical: "/rivals/new" },
  robots: { index: false, follow: true },
};

export default function SuggestRivalPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <nav className="text-xs text-gray-400">
        <Link href="/reviews" className="hover:text-[#0071e3]">
          Reviews
        </Link>
        <span className="mx-2">/</span>
        <span>Suggest a rival</span>
      </nav>

      <h1 className="mt-5 text-3xl font-semibold tracking-tight text-gray-900 dark:text-white">
        Suggest a top rival
      </h1>
      <p className="mt-3 text-sm text-gray-500 dark:text-neutral-400">
        Which non-Apple product is the real competitor for an Apple product? Submit just the name.
        A moderator reviews every suggestion and chooses the best one to show beside the product. Our team
        adds the price.
      </p>

      <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <RivalForm />
      </div>
    </div>
  );
}
