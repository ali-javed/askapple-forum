"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { submitUsabilityRating } from "@/app/actions";

/**
 * Anonymous 1-5 usability rating. No identity is sent or stored; the hidden
 * company field is a simple honeypot.
 */
export default function UsabilityForm({
  productName,
  compact = false,
}: {
  productName: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [company, setCompany] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (pending || rating < 1) return;
    setPending(true);
    setError(null);

    try {
      const result = await submitUsabilityRating({ productName, rating, company });
      if (!result.ok) {
        setError(result.error);
        setPending(false);
        return;
      }
      setDone(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
      setPending(false);
    }
  }

  const active = hover || rating;

  if (done) {
    return (
      <p className="text-[11px] font-medium text-green-600 dark:text-green-400">
        Thanks — rating added.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        name="company"
        value={company}
        onChange={(event) => setCompany(event.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", width: 1, height: 1 }}
      />
      <div className="flex flex-wrap items-center gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            aria-label={`Rate ${value} of 5 stars`}
            title={`${value} star${value === 1 ? "" : "s"}`}
            onMouseEnter={() => setHover(value)}
            onMouseLeave={() => setHover(0)}
            onFocus={() => setHover(value)}
            onBlur={() => setHover(0)}
            onClick={() => {
              setRating(value);
              setError(null);
            }}
            className={`${compact ? "text-sm" : "text-base"} leading-none transition-colors ${
              value <= active
                ? "text-amber-400"
                : "text-gray-300 hover:text-amber-300 dark:text-neutral-700"
            }`}
          >
            ★
          </button>
        ))}
        <button
          type="submit"
          disabled={pending || rating < 1}
          className={`ml-1 rounded-full font-medium text-white transition-colors disabled:opacity-40 ${
            compact
              ? "bg-[#0071e3] px-2 py-0.5 text-[10px]"
              : "bg-[#0071e3] px-3 py-1 text-xs hover:bg-[#0077ed]"
          }`}
        >
          {pending ? "…" : "Rate"}
        </button>
      </div>
      {error && <p className="mt-1 text-[11px] text-red-600 dark:text-red-400">{error}</p>}
    </form>
  );
}
