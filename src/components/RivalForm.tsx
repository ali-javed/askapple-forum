"use client";

import Link from "next/link";
import { useState } from "react";
import { getBrowserSupabaseClient } from "@/utils/supabase/browser";
import { submitRival } from "@/app/actions";
import { PRODUCT_ORDER, PRODUCT_TYPES } from "@/utils/reviews";

const PRODUCTS = [
  ...new Set(
    PRODUCT_TYPES.filter((type) => type !== "Duo").flatMap((type) => PRODUCT_ORDER[type]),
  ),
];

export default function RivalForm() {
  const [productName, setProductName] = useState(PRODUCTS[0] ?? "");
  const [customProduct, setCustomProduct] = useState("");
  const [rivalName, setRivalName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const finalProduct = productName === "__other" ? customProduct.trim() : productName;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);

    try {
      const supabase = getBrowserSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        const { error: anonError } = await supabase.auth.signInAnonymously({
          options: { data: { full_name: "Guest" } },
        });
        if (anonError) {
          setError(
            anonError.message ||
              "Could not start a guest session. Anonymous sign-ins may need to be enabled.",
          );
          setPending(false);
          return;
        }
      }

      const result = await submitRival({
        productName: finalProduct,
        productType:
          PRODUCT_TYPES.find((type) => PRODUCT_ORDER[type].includes(productName)) || "Other",
        rivalName,
      });

      if (!result.ok) {
        setError(result.error);
        setPending(false);
        return;
      }

      setDone(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
      setPending(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-green-200 bg-green-50 p-6 dark:border-green-900 dark:bg-green-950/30">
        <h2 className="text-lg font-semibold text-green-900 dark:text-green-200">
          Thanks — suggestion received.
        </h2>
        <p className="mt-2 text-sm text-green-800 dark:text-green-300">
          A moderator will review it. If it is the best match, it will appear beside {finalProduct} on
          the Reviews page. Prices are added by the team.
        </p>
        <Link
          href="/reviews"
          className="mt-4 inline-block text-sm font-medium text-[#0071e3] hover:underline"
        >
          Back to Reviews
        </Link>
      </div>
    );
  }

  const inputClass =
    "mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-[#0071e3] dark:border-neutral-700 dark:bg-neutral-950 dark:text-white";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="text-sm font-medium text-gray-800 dark:text-neutral-200" htmlFor="product">
          Apple product
        </label>
        <select
          id="product"
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
          className={inputClass}
          required
        >
          {PRODUCTS.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
          <option value="__other">Other product…</option>
        </select>
        {productName === "__other" && (
          <input
            className={inputClass}
            placeholder="Product name"
            value={customProduct}
            onChange={(e) => setCustomProduct(e.target.value)}
            maxLength={120}
            required
          />
        )}
      </div>

      <div>
        <label className="text-sm font-medium text-gray-800 dark:text-neutral-200" htmlFor="rival">
          Top rival name
        </label>
        <input
          id="rival"
          className={inputClass}
          placeholder="e.g. Samsung Galaxy S26 Ultra"
          value={rivalName}
          onChange={(e) => setRivalName(e.target.value)}
          maxLength={120}
          minLength={2}
          required
        />
        <p className="mt-1.5 text-xs text-gray-400">
          Just the name — our team adds the price and chooses the best suggestion.
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-[#0071e3] px-6 py-3 text-sm font-medium text-white hover:bg-[#0077ed] disabled:opacity-60"
      >
        {pending ? "Submitting…" : "Submit suggestion"}
      </button>
    </form>
  );
}
