import "../all-news.css";
import SiteHeader from "../SiteHeader";
export const dynamic='force-dynamic';
import type { Metadata } from "next";
import Link from "next/link";
import AllNews from "./AllNews";
import {
  absoluteUrl,
  cleanDescription,
  defaultSocialImage,
  safeJsonLd,
} from "../seo";
import { getPublishedArticles } from "../seo-data";

export async function generateMetadata(): Promise<Metadata> {
  const title = "सभी समाचार";
  const description = cleanDescription(
    "NEWS24x7 INDIA की सभी ताज़ा हिंदी खबरें — भारत, राज्यों, दुनिया, राजनीति, कारोबार, खेल और मनोरंजन की हर अपडेट एक जगह पढ़ें।",
  );
  const image = defaultSocialImage;
  return {
    title,
    description,
    alternates: { canonical: "/latest" },
    openGraph: {
      type: "website",
      title,
      description,
      url: absoluteUrl("/latest"),
      images: [{ url: image, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function Latest() {
  const articles = await getPublishedArticles({ limit: 20 });
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "सभी समाचार",
    url: absoluteUrl("/latest"),
    inLanguage: "hi-IN",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: articles.length,
      itemListElement: articles.map((article, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/news/${encodeURIComponent(article.slug)}`),
        name: article.title,
      })),
    },
  };
  return (
    <main className="listing allNewsPage">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }}
      />
      <SiteHeader />
      <AllNews />
    </main>
  );
}
