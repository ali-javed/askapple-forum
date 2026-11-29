import Link from "next/link";
import type { Metadata } from "next";
import Stars from "@/components/Stars";
import { createClient } from "@/utils/supabase/server";
import { timeAgo } from "@/utils/format";
import { averageRating, formatRating } from "@/utils/reviews";
import type { Review } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Compare Apple products",
  description:
    "Compare Apple devices and accessories side by side using community ratings and reviews.",
  alternates: { canonical: "/compare" },
};

type ReviewRow = Pick<
  Review,
  "id" | "product_name" | "product_type" | "title" | "rating" | "pros" | "cons" | "created_at"
>;

type Product = {
  name: string;
  type: string;
  ratings: number[];
  reviews: ReviewRow[];
  avg: number;
};

function bullets(value: string | null): string[] {
  return (value ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4);
}

function ProductColumn({ product }: { product: Product }) {
  const pros = product.reviews.flatMap((review) => bullets(review.pros)).slice(0, 4);
  const cons = product.reviews.flatMap((review) => bullets(review.cons)).slice(0, 4);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#0071e3] dark:bg-blue-950/40">
        {product.type}
      </span>
      <h3 className="mt-3 text-xl font-semibold text-gray-900 dark:text-white">{product.name}</h3>

      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-4xl font-semibold tracking-tight text-gray-900 dark:text-white">
          {formatRating(product.avg)}
        </span>
        <span className="text-sm text-gray-400">/ 5</span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Stars rating={product.avg} />
        <span className="text-xs text-gray-500 dark:text-neutral-400">
          {product.reviews.length} review{product.reviews.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="mt-6">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-green-700 dark:text-green-400">
          What users liked
        </h4>
        {pros.length > 0 ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600 dark:text-neutral-300">
            {pros.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-gray-400">No pros listed yet.</p>
        )}
      </div>

      <div className="mt-5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
          Common complaints
        </h4>
        {cons.length > 0 ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600 dark:text-neutral-300">
            {cons.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-gray-400">No cons listed yet.</p>
        )}
      </div>

      <div className="mt-6 border-t border-gray-100 pt-4 dark:border-neutral-800">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-neutral-400">
          Recent reviews
        </h4>
        <ul className="mt-2 space-y-2">
          {product.reviews.slice(0, 3).map((review) => (
            <li key={review.id}>
              <Link
                href={`/reviews/${review.id}`}
                className="block text-sm text-gray-700 hover:text-[#0071e3] dark:text-neutral-300"
              >
                <span className="mr-1 text-amber-400">★</span>
                {review.title}
                <span className="ml-2 text-xs text-gray-400">
                  {timeAgo(review.created_at)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const params = await searchParams;
  const a = Array.isArray(params.a) ? params.a[0] : params.a;
  const b = Array.isArray(params.b) ? params.b[0] : params.b;

  const supabase = await createClient();
  const { data } = await supabase
    .from("askapple_reviews")
    .select("id, product_name, product_type, title, rating, pros, cons, created_at")
    .order("created_at", { ascending: false })
    .limit(5000);

  const rows = (data ?? []) as unknown as ReviewRow[];

  const byKey = new Map<string, Omit<Product, "avg">>();
  for (const row of rows) {
    const key = row.product_name.toLowerCase();
    const product =
      byKey.get(key) ??
      ({ name: row.product_name, type: row.product_type, ratings: [], reviews: [] } as Omit<
        Product,
        "avg"
      >);
    product.ratings.push(row.rating);
    product.reviews.push(row);
    byKey.set(key, product);
  }

  const products: Product[] = [...byKey.values()]
    .map((product) => ({ ...product, avg: averageRating(product.ratings) }))
    .sort((x, y) => y.avg - x.avg || y.reviews.length - x.reviews.length);

  const first = a
    ? products.find((product) => product.name.toLowerCase() === a.toLowerCase())
    : undefined;
  const second = b
    ? products.find((product) => product.name.toLowerCase() === b.toLowerCase())
    : undefined;
  const selected = first && second && first !== second ? [first, second] : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <section className="mb-9">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#0071e3]">
          Community ratings
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-gray-900 dark:text-white">
          Compare products
        </h1>
        <p className="mt-3 max-w-2xl text-gray-500 dark:text-neutral-400">
          Pick two products to see their community ratings, praised features and common
          complaints side by side.
        </p>
      </section>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 p-12 text-center dark:border-neutral-700">
          <p className="text-sm text-gray-500 dark:text-neutral-400">
            No products have been reviewed yet.{" "}
            <Link href="/reviews/new" className="text-[#0071e3] hover:underline">
              Write the first review
            </Link>
            .
          </p>
        </div>
      ) : (
        <>
          <form
            method="get"
            className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-5 sm:flex-row sm:items-center dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="flex-1">
              <label htmlFor="compare-a" className="text-xs font-semibold text-gray-500 dark:text-neutral-400">
                Product A
              </label>
              <select
                id="compare-a"
                name="a"
                defaultValue={a ?? ""}
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white p-2.5 text-sm outline-none focus:border-[#0071e3] dark:border-neutral-700 dark:bg-neutral-950"
              >
                <option value="">Choose a product…</option>
                {products.map((product) => (
                  <option key={`a-${product.name}`} value={product.name}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>
            <span className="self-center text-sm text-gray-400 sm:mt-5">vs</span>
            <div className="flex-1">
              <label htmlFor="compare-b" className="text-xs font-semibold text-gray-500 dark:text-neutral-400">
                Product B
              </label>
              <select
                id="compare-b"
                name="b"
                defaultValue={b ?? ""}
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white p-2.5 text-sm outline-none focus:border-[#0071e3] dark:border-neutral-700 dark:bg-neutral-950"
              >
                <option value="">Choose a product…</option>
                {products.map((product) => (
                  <option key={`b-${product.name}`} value={product.name}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="self-end rounded-full bg-[#0071e3] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#0077ed] sm:mb-0.5"
            >
              Compare
            </button>
          </form>

          {selected ? (
            <section className="mt-8">
              <h2 className="mb-4 text-xl font-semibold text-gray-900 dark:text-white">
                Head to head
              </h2>
              <div className="grid gap-5 md:grid-cols-2">
                {selected.map((product) => (
                  <ProductColumn key={product.name} product={product} />
                ))}
              </div>
            </section>
          ) : (
            <section className="mt-10">
              <h2 className="mb-4 text-xl font-semibold text-gray-900 dark:text-white">
                Products reviewed
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product, index) => {
                  const other = products[(index + 1) % products.length];
                  const href =
                    products.length > 1
                      ? `/compare?a=${encodeURIComponent(product.name)}&b=${encodeURIComponent(other.name)}`
                      : `/compare?a=${encodeURIComponent(product.name)}`;
                  return (
                    <Link
                      key={product.name}
                      href={href}
                      className="rounded-2xl border border-gray-200 bg-white p-5 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900"
                    >
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#0071e3] dark:bg-blue-950/40">
                        {product.type}
                      </span>
                      <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">
                        {product.name}
                      </h3>
                      <div className="mt-3 flex items-center gap-2">
                        <Stars rating={product.avg} />
                        <span className="text-xs text-gray-500 dark:text-neutral-400">
                          {formatRating(product.avg)} · {product.reviews.length} review
                          {product.reviews.length === 1 ? "" : "s"}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
