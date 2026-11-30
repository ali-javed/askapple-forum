import type { RivalSubmission } from "@/types/database";

/**
 * With many community submissions, the rival suggested most often wins for a
 * product. Ties go to the most recent submission.
 */
export function pickTopRivals(rows: RivalSubmission[]): Map<string, RivalSubmission> {
  const grouped = new Map<string, Map<string, { row: RivalSubmission; count: number }>>();

  for (const row of rows) {
    if (row.status !== "approved") continue;

    const product = row.product_name.trim().toLowerCase();
    const rival = row.rival_name.trim().toLowerCase();
    if (!product || !rival) continue;

    const byRival = grouped.get(product) ?? new Map<string, { row: RivalSubmission; count: number }>();
    const entry = byRival.get(rival);

    if (!entry) {
      byRival.set(rival, { row, count: 1 });
    } else {
      entry.count += 1;
      if ((row.created_at ?? "") > (entry.row.created_at ?? "")) entry.row = row;
    }

    grouped.set(product, byRival);
  }

  const winners = new Map<string, RivalSubmission>();
  for (const [product, byRival] of grouped) {
    let best: { row: RivalSubmission; count: number } | null = null;
    for (const entry of byRival.values()) {
      if (
        !best ||
        entry.count > best.count ||
        (entry.count === best.count && (entry.row.created_at ?? "") > (best.row.created_at ?? ""))
      ) {
        best = entry;
      }
    }
    if (best) winners.set(product, best.row);
  }

  return winners;
}
