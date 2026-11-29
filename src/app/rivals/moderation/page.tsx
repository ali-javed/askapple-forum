import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient, getServerUser } from "@/utils/supabase/server";
import RivalModeration from "@/components/RivalModeration";
import type { RivalSubmission } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rival suggestions",
  robots: { index: false, follow: false },
};

type Row = RivalSubmission & {
  profiles: { full_name: string | null } | null;
};

const SELECT =
  "id, product_name, product_type, rival_name, status, created_at, author_id, profiles:askapple_profiles!askapple_rival_submissions_author_id_fkey(full_name)";

export default async function RivalModerationPage() {
  const user = await getServerUser();
  if (!user || !["moderator", "admin"].includes(user.role)) notFound();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("askapple_rival_submissions")
    .select(SELECT)
    .order("created_at", { ascending: false })
    .limit(1000);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-3xl font-semibold text-gray-900 dark:text-white">Rival suggestions</h1>
        <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          The rival submissions table is not set up yet. Run{" "}
          <code className="font-mono">supabase/migrations/0008_rival_submissions.sql</code> in the Supabase SQL Editor, then refresh.
        </div>
      </div>
    );
  }

  const rows = (data ?? []) as unknown as Row[];
  const pending = rows.filter((row) => row.status === "pending").length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <nav className="text-xs text-gray-400">
            <Link href="/stats" className="hover:text-[#0071e3]">
              Stats
            </Link>
            <span className="mx-2">/</span>
            <span>Rival suggestions</span>
          </nav>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-gray-900 dark:text-white">
            Rival suggestions
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">
            Moderator only · {rows.length} total · {pending} awaiting review
          </p>
        </div>
        <Link href="/reviews" className="text-sm text-[#0071e3] hover:underline">
          View public reviews
        </Link>
      </div>

      <RivalModeration rows={rows} />
    </div>
  );
}
