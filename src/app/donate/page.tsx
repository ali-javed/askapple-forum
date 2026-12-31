import type { Metadata } from "next";
import DonationForm from "@/components/DonationForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Donate",
  description: "Support iDiscussion, the independent, community-run Apple support forum.",
  alternates: { canonical: "/donate" },
};

export default async function DonatePage({
  searchParams,
}: {
  searchParams: Promise<{ donated?: string; cancelled?: string }>;
}) {
  const params = await searchParams;
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <section className="mb-10 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#0071e3]">
          Support the community
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl dark:text-white">
          Donate to iDiscussion
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base text-gray-500 dark:text-neutral-400">
          iDiscussion is run by volunteers, with no ads and no affiliation with Apple. Your
          donation helps keep the forum independent and available to everyone.
        </p>
      </section>

      {params.donated === "1" && (
        <div
          role="status"
          className="mx-auto mb-8 max-w-lg rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-center text-sm text-green-800 dark:border-green-900/50 dark:bg-green-950/30 dark:text-green-300"
        >
          Thank you for supporting iDiscussion! Your payment has been received.
        </div>
      )}
      {params.cancelled === "1" && (
        <div
          role="status"
          className="mx-auto mb-8 max-w-lg rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-center text-sm text-gray-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
        >
          Donation cancelled — no charge was made. You can try again whenever you like.
        </div>
      )}

      <DonationForm stripeConfigured={stripeConfigured} />
    </div>
  );
}
