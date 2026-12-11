import type {MetadataRoute} from "next";
import {absoluteUrl, siteUrl} from "./seo";
import {aiRobotsTokens} from "../crawler-policy.mjs";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {userAgent: aiRobotsTokens, disallow: "/"},
      {userAgent: "*", allow: ["/", "/api/backend/articles/*/image"], disallow: ["/admin", "/login", "/auth/", "/api/", "/logout"]},
    ],
    sitemap: [absoluteUrl("/sitemap.xml"), absoluteUrl("/news-sitemap.xml")],
    host: siteUrl,
  };
}
