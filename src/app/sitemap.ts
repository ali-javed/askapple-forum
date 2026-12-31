import type { MetadataRoute } from "next";
import { createClient } from "@/utils/supabase/server";
import { SITE_URL } from "@/utils/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${SITE_URL}/reviews`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/questions`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/new`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/reviews/new`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/rivals/new`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/search`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/donate`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  try {
    const supabase = await createClient();
    const { data: threads } = await supabase
      .from("askapple_threads")
      .select("id, last_activity_at")
      .order("last_activity_at", { ascending: false })
      .limit(5000);

    for (const thread of threads ?? []) {
      entries.push({
        url: `${SITE_URL}/t/${thread.id}`,
        lastModified: thread.last_activity_at
          ? new Date(thread.last_activity_at)
          : new Date(),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }

    const { data: reviews } = await supabase
      .from("askapple_reviews")
      .select("id, updated_at")
      .order("updated_at", { ascending: false })
      .limit(5000);

    for (const review of reviews ?? []) {
      entries.push({
        url: `${SITE_URL}/reviews/${review.id}`,
        lastModified: review.updated_at ? new Date(review.updated_at) : new Date(),
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  } catch {
    // Keep a valid sitemap even if Supabase is temporarily unavailable.
  }

  return entries;
}
