export const aiCrawlers = [
  "GPTBot",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-SearchBot",
  "PerplexityBot",
  "Meta-ExternalAgent",
  "Meta-WebIndexer",
  "Amazonbot",
  "Bytespider",
  "PetalBot",
  "CCBot",
  "MistralAI-Training",
];

// These robots.txt tokens control content use by the provider without a distinct HTTP user agent.
export const aiRobotsTokens = [...aiCrawlers, "Google-Extended", "Applebot-Extended"];

const crawlerAgentPattern = new RegExp(`(?:^|[^a-z0-9_-])(?:${aiCrawlers.join("|")})(?=$|[^a-z0-9_-])`, "i");

export function shouldBlockAiCrawler(url, userAgent) {
  return url.split("?", 1)[0] !== "/robots.txt" && crawlerAgentPattern.test(userAgent ?? "");
}
