"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { decideRivalSubmission, deleteRivalSubmission } from "@/app/actions";
import { timeAgo } from "@/utils/format";
import { rivalPrice } from "@/utils/reviews";
import type { RivalSubmission } from "@/types/database";

type Row = RivalSubmission & {
  profiles: { full_name: string | null } | null;
};

const badge: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  approved: "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300",
  rejected: "bg-gray-100 text-gray-500 dark:bg-neutral-800 dark:text-neutral-400",
};

export default function RivalModeration({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(id: string, action: () => Promise<{ ok: boolean; error?: string }>) {
    setBusy(id);
    setError(null);
    const result = await action();
    if (!result.ok) setError(result.error || "Something went wrong.");
    setBusy(null);
    router.refresh();
  }

  if (rows.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-gray-300 p-12 text-center text-sm text-gray-500 dark:border-neutral-700 dark:text-neutral-400">
        No rival suggestions yet.
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-4">
      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </p>
      )}
      {rows.map((row) => {
        const price = rivalPrice(row.rival_name);
        return (
          <div
            key={row.id}
            className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${badge[row.status] || badge.pending}`}
                  >
                    {row.status}
                  </span>
                  <span className="text-xs text-gray-400">{row.product_type}</span>
                  {price && (
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#0071e3] dark:bg-blue-950/40">
                      {price} US
                    </span>
                  )}
                  {!price && (
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                      Price to add
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-gray-500 dark:text-neutral-400">
                  For{" "}
                  <span className="font-medium text-gray-800 dark:text-neutral-100">
                    {row.product_name}
                  </span>
                </p>
              </div>
              <p className="text-xs text-gray-400">
                {row.profiles?.full_name || "Guest"} · {timeAgo(row.created_at)}
              </p>
            </div>

            <p className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
              {row.rival_name}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {row.status !== "approved" && (
                <button
                  type="button"
                  disabled={busy === row.id}
                  onClick={() => act(row.id, () => decideRivalSubmission(row.id, "approved"))}
                  className="rounded-full bg-[#0071e3] px-4 py-2 text-xs font-medium text-white hover:bg-[#0077ed] disabled:opacity-50"
                >
                  Make top rival
                </button>
              )}
              {row.status === "approved" && (
                <button
                  type="button"
                  disabled={busy === row.id}
                  onClick={() => act(row.id, () => decideRivalSubmission(row.id, "pending"))}
                  className="rounded-full border border-gray-300 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                >
                  Unselect
                </button>
              )}
              {row.status !== "rejected" && (
                <button
                  type="button"
                  disabled={busy === row.id}
                  onClick={() => act(row.id, () => decideRivalSubmission(row.id, "rejected"))}
                  className="rounded-full border border-gray-300 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                >
                  Reject
                </button>
              )}
              <button
                type="button"
                disabled={busy === row.id}
                onClick={() => act(row.id, () => deleteRivalSubmission(row.id))}
                className="rounded-full px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/30"
              >
                Delete
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
