"use client";

import Link from "next/link";
import { useState } from "react";
import UsabilityForm from "@/components/UsabilityForm";
import { submitRival } from "@/app/actions";
import { PRODUCT_ORDER, PRODUCT_TYPES } from "@/utils/reviews";

const PRODUCTS = [...new Set(PRODUCT_TYPES.flatMap((type) => PRODUCT_ORDER[type]))];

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
          Top competitor suggestion submitted.
        </p>
        <div className="mt-4 rounded-xl border border-green-200 bg-white/60 p-4 dark:border-green-900 dark:bg-neutral-950/40">
          <p className="text-xs font-medium text-gray-700 dark:text-neutral-200">
            Rate usability for {rivalName}
          </p>
          <div className="mt-2">
            <UsabilityForm productName={rivalName} />
          </div>
          <Link
            href={`/reviews/new?product=${encodeURIComponent(rivalName)}&type=Other`}
            className="mt-3 inline-block text-sm font-medium text-[#0071e3] hover:underline"
          >
            Write a review for {rivalName}
          </Link>
        </div>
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
        <label className="text-sm font-medium text-gray-800 dark:text-neutral-200" htmlFor="competitor">
          Top competitor
        </label>
        <input
          id="competitor"
          className={inputClass}
          placeholder="e.g. Samsung Galaxy S26 Ultra"
          value={rivalName}
          onChange={(e) => setRivalName(e.target.value)}
          maxLength={120}
          minLength={2}
          required
        />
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
