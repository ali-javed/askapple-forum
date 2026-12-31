import Link from "next/link";
import VisitCount from "@/components/VisitCount";
import { PRODUCT_TYPES } from "@/utils/reviews";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-gray-200 py-10 text-sm text-gray-500 dark:border-neutral-800 dark:text-neutral-400">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between">
        <p>
          iDiscussion — an independent, community-run support forum for Apple devices. Not affiliated with Apple Inc.
          <VisitCount />
        </p>
        <div className="flex gap-5">
          <Link href="/search" className="hover:text-[#0071e3]">
            Search
          </Link>
          <Link href="/new" className="hover:text-[#0071e3]">
            Ask a question
          </Link>
          <Link href="/reviews" className="hover:text-[#0071e3]">
            Reviews
          </Link>
          <Link href="/guidelines" className="hover:text-[#0071e3]">
            Guidelines
          </Link>
          <Link href="/donate" className="hover:text-[#0071e3]">
            Donate
          </Link>
        </div>
      </div>
      <div className="mx-auto mt-5 flex max-w-6xl flex-wrap gap-x-5 gap-y-2 border-t border-gray-200 px-4 pt-5 text-xs dark:border-neutral-800">
        <span className="font-medium text-gray-400">Review categories:</span>
        {PRODUCT_TYPES.map((category) => (
          <Link
            key={category}
            href={`/reviews?type=${encodeURIComponent(category)}`}
            className="hover:text-[#0071e3]"
          >
            {category}
          </Link>
        ))}
      </div>
    </footer>
  );
}
