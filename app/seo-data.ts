export type SeoArticleSummary = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  imageUrl?: string;
  author?: string;
  publishedAt?: string;
  updatedAt?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  seoImageUrl?: string;
};

const fetchPublishedArticles = cache(
  async (limit: number, category?: string, sort = "latest"): Promise<SeoArticleSummary[]> => {
    const backend = (
      process.env.BACKEND_URL || "http://localhost:8000"
    ).replace(/\/$/, "");
    const query = new URLSearchParams({
      page: "1",
      limit: String(Math.min(50, Math.max(1, limit))),
      sort,
      compact: "true",
    });
    if (category) query.set("category", category);
    try {
      const response = await fetch(`${backend}/articles?${query}`, {
        cache: "no-store",
      });
      if (!response.ok) return [];
      const data = await response.json();
      return data.items ?? [];
    } catch {
      return [];
    }
  },
);

export function getPublishedArticles({
  limit = 10,
  category,
  sort = "latest",
}: { limit?: number; category?: string; sort?: "latest" | "views" | "engagement" } = {}) {
  return fetchPublishedArticles(limit, category, sort);
}
import { cache } from "react";
