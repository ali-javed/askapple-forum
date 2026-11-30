import Link from "next/link";
import Stars from "@/components/Stars";
import UsabilityForm from "@/components/UsabilityForm";
import {
  PRODUCT_PRICES,
  batteryFor,
  formatRating,
  rivalPrice,
  usabilityFor,
  type UsabilitySummary,
} from "@/utils/reviews";

function SpecCard({
  label,
  name,
  price,
  battery,
  usability,
  isRival,
  compact,
}: {
  label: string;
  name: string;
  price: string | null;
  battery: string | null;
  usability: UsabilitySummary | null;
  isRival?: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-3 ${
        isRival
          ? "border-gray-200 bg-gray-50/70 dark:border-neutral-800 dark:bg-neutral-950/60"
          : "border-blue-100 bg-blue-50/40 dark:border-blue-950/40 dark:bg-blue-950/10"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
          {label}
        </p>
        {usability && (
          <p className="text-[10px] text-gray-400">
            {usability.count} submission{usability.count === 1 ? "" : "s"}
          </p>
        )}
      </div>

      <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">{name}</p>

      <dl className={`mt-2 space-y-1 ${compact ? "text-[11px]" : "text-xs"}`}>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-gray-400">Price</dt>
          <dd className="font-medium text-gray-700 dark:text-neutral-200">
            {price ? `${price} US` : "Price being added"}
          </dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-gray-400">Battery</dt>
          <dd className="text-right font-medium text-gray-700 dark:text-neutral-200">
            {battery ?? "Not listed"}
          </dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-gray-400">Usability</dt>
          <dd className="flex items-center gap-1.5 font-medium text-gray-700 dark:text-neutral-200">
            {usability ? (
              <>
                <Stars rating={usability.average} className="text-xs" />
                <span>{formatRating(usability.average)}</span>
              </>
            ) : (
              <span className="font-normal text-gray-400">No ratings yet</span>
            )}
          </dd>
        </div>
      </dl>

      <div className="mt-2 border-t border-gray-200/70 pt-2 dark:border-neutral-800">
        <p className="mb-1 text-[10px] text-gray-400">Rate usability</p>
        <UsabilityForm productName={name} compact />
        {isRival && (
          <Link
            href={`/reviews/new?product=${encodeURIComponent(name)}&type=Other`}
            className="mt-2 inline-block text-[11px] font-medium text-[#0071e3] hover:underline"
          >
            Write a review
          </Link>
        )}
      </div>
    </div>
  );
}

/** Price + battery + community usability shown at the top for both products. */
export default function ProductSpecs({
  productName,
  rivalName = null,
  rivalLabel = "Top competitor",
  summaries,
  compact = false,
}: {
  productName: string;
  rivalName?: string | null;
  rivalLabel?: string;
  summaries: Record<string, UsabilitySummary>;
  compact?: boolean;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <SpecCard
        label="Apple"
        name={productName}
        price={PRODUCT_PRICES[productName] ?? null}
        battery={batteryFor(productName)}
        usability={usabilityFor(summaries, productName)}
        compact={compact}
      />
      {rivalName ? (
        <SpecCard
          label={rivalLabel}
          name={rivalName}
          price={rivalPrice(rivalName)}
          battery={batteryFor(rivalName)}
          usability={usabilityFor(summaries, rivalName)}
          isRival
          compact={compact}
        />
      ) : (
        <div className="rounded-xl border border-dashed border-gray-300 p-3 text-xs text-gray-400 dark:border-neutral-700">
          No competitor selected yet.
        </div>
      )}
    </div>
  );
}
