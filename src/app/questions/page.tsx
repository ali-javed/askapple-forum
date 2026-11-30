import Link from "next/link";
import type { Metadata } from "next";
import ThreadCard from "@/components/ThreadCard";
import { createClient } from "@/utils/supabase/server";
import type { ThreadWithRelations } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Community questions",
  description: "Browse every Apple question asked by the iDiscussion community.",
  alternates: { canonical: "/questions" },
  robots: { index: false, follow: true },
};

const THREAD_SELECT =
  "id, title, is_solved, is_locked, is_pinned, view_count, post_count, last_activity_at, created_at, profiles:askapple_profiles!askapple_threads_author_id_fkey(id, full_name, avatar_url, reputation, role)";

const PER_PAGE = 10;

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);
  const start = (page - 1) * PER_PAGE;

  const supabase = await createClient();
  const { data, count, error } = await supabase
    .from("askapple_threads")
    .select(THREAD_SELECT, { count: "exact" })
    .order("last_activity_at", { ascending: false })
    .range(start, start + PER_PAGE - 1);

  const threads = (data ?? []) as unknown as ThreadWithRelations[];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PER_PAGE));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <nav className="flex items-center gap-2 text-xs text-gray-400">
        <Link href="/" className="hover:text-[#0071e3]">
          Home
        </Link>
        <span>/</span>
        <span>Questions</span>
      </nav>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-gray-900 dark:text-white">
            Community questions
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">
            {(count ?? 0).toLocaleString()} questions from Apple device owners.
          </p>
        </div>
        <Link
          href="/new"
          className="rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0077ed]"
        >
          Ask a question
        </Link>
      </div>

      {error ? (
        <p className="mt-8 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
          {error.message}
        </p>
      ) : threads.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500 dark:border-neutral-700 dark:text-neutral-400">
          No questions yet. Be the first to ask one.
        </div>
      ) : (
        <div className="mt-8 space-y-3">
          {threads.map((thread) => (
            <ThreadCard key={thread.id} thread={thread} />
          ))}
        </div>
      )}

      <div className="mt-8 flex items-center justify-between border-t border-gray-200 pt-6 dark:border-neutral-800">
        <span className="text-sm text-gray-500 dark:text-neutral-400">
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          {page > 1 ? (
            <Link
              href={`/questions?page=${page - 1}`}
              className="rounded-full border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:border-neutral-700 dark:hover:bg-neutral-900"
            >
              Previous
            </Link>
          ) : (
            <span className="rounded-full border border-gray-200 px-4 py-2 text-sm text-gray-300 dark:border-neutral-800 dark:text-neutral-600">
              Previous
            </span>
          )}
          {page < totalPages ? (
            <Link
              href={`/questions?page=${page + 1}`}
              className="rounded-full bg-[#0071e3] px-4 py-2 text-sm font-medium text-white hover:bg-[#0077ed]"
            >
              Next page
            </Link>
          ) : (
            <span className="rounded-full border border-gray-200 px-4 py-2 text-sm text-gray-300 dark:border-neutral-800 dark:text-neutral-600">
              Next page
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
