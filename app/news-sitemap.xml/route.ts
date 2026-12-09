import {absoluteUrl, siteName} from "../seo";

export const dynamic = "force-dynamic";

type NewsSitemapArticle = {
  slug: string;
  title: string;
  publishedAt: string;
};

function escapeXml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export async function GET() {
  const backend = (process.env.BACKEND_URL || "http://localhost:8000").replace(/\/$/, "");

  try {
    const response = await fetch(`${backend}/articles/news-sitemap`, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Articles API returned ${response.status}`);

    const {items} = await response.json() as {items: NewsSitemapArticle[]};
    const entries = items
      .filter(({slug, title, publishedAt}) => slug && title?.trim() && publishedAt)
      .map(({slug, title, publishedAt}) => `  <url>
    <loc>${escapeXml(absoluteUrl(`/news/${encodeURIComponent(slug)}`))}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(siteName)}</news:name>
        <news:language>hi</news:language>
      </news:publication>
      <news:publication_date>${escapeXml(publishedAt)}</news:publication_date>
      <news:title>${escapeXml(title.trim())}</news:title>
    </news:news>
  </url>`);

    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${entries.join("\n")}
</urlset>`,
      {headers: {"Content-Type": "application/xml; charset=utf-8", "Cache-Control": "no-store"}},
    );
  } catch (error) {
    console.error("Failed to generate news sitemap", error);
    return new Response("News sitemap temporarily unavailable", {
      status: 503,
      headers: {"Cache-Control": "no-store", "Retry-After": "60"},
    });
  }
}
