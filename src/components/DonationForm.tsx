"use client";

import { useState } from "react";

const PRESETS = [1, 2, 5] as const;
const MIN_DOLLARS = 1;
const MAX_DOLLARS = 1000;

type Preset = (typeof PRESETS)[number] | "other";

export default function DonationForm({ stripeConfigured }: { stripeConfigured: boolean }) {
  const [selected, setSelected] = useState<Preset>(2);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const customAmount = Number(custom);
  const dollars = selected === "other" ? customAmount : selected;
  const amountCents = Math.round(dollars * 100);
  const validAmount =
    Number.isFinite(amountCents) &&
    amountCents >= MIN_DOLLARS * 100 &&
    amountCents <= MAX_DOLLARS * 100 &&
    (selected !== "other" || custom.trim() !== "");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!validAmount) {
      setError(`Enter an amount between $${MIN_DOLLARS} and $${MAX_DOLLARS}.`);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/donate/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountCents }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.url !== "string") {
        setError(data.error || "Could not start checkout. Please try again.");
        return;
      }
      window.location.assign(data.url);
    } catch {
      setError("Could not reach the donation service. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="mx-auto max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 sm:p-8"
    >
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Choose an amount</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">
        Every contribution keeps iDiscussion ad-free and independent.
      </p>

      <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {PRESETS.map((amount) => (
          <button
            key={amount}
            type="button"
            aria-pressed={selected === amount}
            onClick={() => {
              setSelected(amount);
              setError(null);
            }}
            className={`rounded-xl border py-3 text-base font-semibold transition-colors ${
              selected === amount
                ? "border-[#0071e3] bg-blue-50 text-[#0071e3] dark:border-[#0071e3] dark:bg-blue-950/40"
                : "border-gray-200 text-gray-800 hover:border-gray-300 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            }`}
          >
            ${amount}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={selected === "other"}
          onClick={() => {
            setSelected("other");
            setError(null);
          }}
          className={`rounded-xl border py-3 text-base font-semibold transition-colors ${
            selected === "other"
              ? "border-[#0071e3] bg-blue-50 text-[#0071e3] dark:border-[#0071e3] dark:bg-blue-950/40"
              : "border-gray-200 text-gray-800 hover:border-gray-300 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          }`}
        >
          Other
        </button>
      </div>

      {selected === "other" && (
        <div className="mt-4">
          <label htmlFor="custom-amount" className="block text-sm text-gray-500 dark:text-neutral-400">
            Custom amount (USD)
          </label>
          <div className="mt-1.5 flex items-center rounded-xl border border-gray-200 bg-white focus-within:border-[#0071e3] dark:border-neutral-700 dark:bg-neutral-950">
            <span className="pl-3 text-sm text-gray-400">$</span>
            <input
              id="custom-amount"
              type="number"
              inputMode="decimal"
              min={MIN_DOLLARS}
              max={MAX_DOLLARS}
              step="0.01"
              placeholder="10.00"
              value={custom}
              onChange={(event) => {
                setCustom(event.target.value);
                setError(null);
              }}
              className="w-full bg-transparent px-2 py-2.5 text-base text-gray-900 outline-none dark:text-white"
              autoFocus
            />
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || !validAmount || !stripeConfigured}
        className="mt-6 w-full rounded-full bg-[#0071e3] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#0077ed] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy
          ? "Starting checkout…"
          : validAmount
            ? `Donate $${dollars.toFixed(2)} with Stripe`
            : "Donate with Stripe"}
      </button>

      <p className="mt-4 text-center text-xs text-gray-400 dark:text-neutral-500">
        {stripeConfigured
          ? "Secure one-time payment powered by Stripe. No account required."
          : "Online donations are being set up — please check back shortly."}
      </p>
    </form>
  );
}
