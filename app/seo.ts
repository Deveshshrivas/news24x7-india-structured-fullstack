export const siteName = "NEWS24x7 INDIA";
export const siteDescription =
  "NEWS24x7 INDIA पर पढ़ें भारत, राज्यों और दुनिया की ताज़ा खबरें — राजनीति, कारोबार, शिक्षा, खेल और मनोरंजन की विश्वसनीय हिंदी न्यूज़।";

const configuredUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.FRONTEND_URL ||
  "https://www.news24x7india.com";
export const siteUrl = configuredUrl
  .replace(/^https?:\/\/news24x7india\.com\/?$/i, "https://www.news24x7india.com")
  .replace(/\/$/, "");
export const defaultSocialImage =
  `${siteUrl}/News24x7india%20Logo.png`;

export function absoluteUrl(path = "/") {
  return new URL(path, `${siteUrl}/`).toString();
}

export function cleanDescription(value?: string, limit = 160) {
  const text = (value || siteDescription).replace(/\s+/g, " ").trim();
  return text.length <= limit ? text : `${text.slice(0, limit - 1).trimEnd()}…`;
}

export function cleanTitle(value: string, limit = 65) {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length <= limit ? text : `${text.slice(0, limit - 1).trimEnd()}…`;
}

export function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
