/* eslint-disable @next/next/no-img-element -- article thumbnails can come from dynamic backend streams */
import Link from "next/link";
import type { ReactNode } from "react";
import type { SeoArticleSummary } from "../../seo-data";

const exploreCategories = [
  { label: "मध्य प्रदेश", href: "/category/madhya-pradesh" },
  { label: "राजनीति", href: "/category/politics" },
  { label: "अपराध", href: "/category/crime" },
  { label: "कारोबार", href: "/category/business" },
  { label: "शिक्षा", href: "/category/education" },
  { label: "खेल", href: "/category/sports" },
  { label: "मनोरंजन", href: "/category/entertainment" },
  { label: "लाइफस्टाइल", href: "/category/lifestyle" },
  { label: "देश-दुनिया", href: "/latest?category=%E0%A4%A6%E0%A5%87%E0%A4%B6-%E0%A4%A6%E0%A5%81%E0%A4%A8%E0%A4%BF%E0%A4%AF%E0%A4%BE" },
];

function formatShortDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("hi-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
  });
}

function storyHref(slug: string) {
  return `/news/${encodeURIComponent(slug)}`;
}

export function ArticleLeftRail({
  trending,
  latest,
  moreNews = [],
  topAd,
  betweenAd,
  extraAd,
  bottomAd,
}: {
  trending: SeoArticleSummary[];
  latest: SeoArticleSummary[];
  moreNews?: SeoArticleSummary[];
  topAd?: ReactNode;
  betweenAd?: ReactNode;
  extraAd?: ReactNode;
  bottomAd?: ReactNode;
}) {
  const hasBottomSection = Boolean(bottomAd || moreNews.length);
  return (
    <aside className="articleRail articleRailLeft" aria-label="आज की ट्रेंडिंग और ताज़ा खबरें">
      {topAd && <div className="railAdSlot">{topAd}</div>}

      {!!trending.length && (
        <section className="railBox railTrending">
          <div className="railHeader">
            <h2>
              <span className="railPulseDot" aria-hidden="true" />
              आज की ट्रेंडिंग
            </h2>
            <Link href="/latest">सभी देखें →</Link>
          </div>
          <div className="railStoryList">
            {trending.map((item, idx) => (
              <Link key={item.id} href={storyHref(item.slug)} className="railStoryItem">
                <div className="railThumbWrap">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.title} loading="lazy" decoding="async" />
                  ) : (
                    <span className="railThumbFallback">24×7</span>
                  )}
                  <b className="railRankTag">{String(idx + 1).padStart(2, "0")}</b>
                </div>
                <div className="railStoryCopy">
                  <span className="railCat">{item.category}</span>
                  <h3>{item.title}</h3>
                  {item.publishedAt && <time dateTime={item.publishedAt}>{formatShortDate(item.publishedAt)}</time>}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {betweenAd && <div className="railAdSlot">{betweenAd}</div>}

      {!!latest.length && (
        <section className="railBox railLatest">
          <div className="railHeader">
            <h2>ताज़ा खबरें</h2>
            <Link href="/latest">और पढ़ें →</Link>
          </div>
          <div className="railCompactList">
            {latest.map((item) => (
              <Link key={item.id} href={storyHref(item.slug)} className="railCompactItem">
                <div className="railCompactMeta">
                  <span>{item.category}</span>
                  {item.publishedAt && <time dateTime={item.publishedAt}>{formatShortDate(item.publishedAt)}</time>}
                </div>
                <h3>{item.title}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      {extraAd && <div className="railAdSlot">{extraAd}</div>}

      {hasBottomSection && (
        <div className="railBottomZone">
          <div className="railStickyDock">
            {bottomAd && <div className="railAdSlot">{bottomAd}</div>}
            {!!moreNews.length && (
              <section className="railBox railMoreNews">
                <div className="railHeader">
                  <h2>और भी पढ़ें</h2>
                  <Link href="/latest">सभी देखें →</Link>
                </div>
                <div className="railCompactList">
                  {moreNews.map((item) => (
                    <Link key={item.id} href={storyHref(item.slug)} className="railCompactItem">
                      <div className="railCompactMeta">
                        <span>{item.category}</span>
                        {item.publishedAt && <time dateTime={item.publishedAt}>{formatShortDate(item.publishedAt)}</time>}
                      </div>
                      <h3>{item.title}</h3>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

export function ArticleRightRail({
  mostRead,
  topAd,
  betweenAd,
  extraAd,
  bottomAd,
}: {
  mostRead: SeoArticleSummary[];
  topAd?: ReactNode;
  betweenAd?: ReactNode;
  extraAd?: ReactNode;
  bottomAd?: ReactNode;
}) {
  return (
    <aside className="articleRail articleRailRight" aria-label="सबसे ज़्यादा पढ़ी गई खबरें और श्रेणियाँ">
      {topAd && <div className="railAdSlot">{topAd}</div>}

      {!!mostRead.length && (
        <section className="railBox railMostRead">
          <div className="railHeader">
            <h2>सबसे ज़्यादा पढ़ी गई</h2>
            <Link href="/latest">संग्रह →</Link>
          </div>
          <div className="railRankList">
            {mostRead.map((item, idx) => (
              <Link key={item.id} href={storyHref(item.slug)} className="railRankItem">
                <b>{String(idx + 1).padStart(2, "0")}</b>
                <div>
                  <span className="railCat">{item.category}</span>
                  <h3>{item.title}</h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {betweenAd && <div className="railAdSlot">{betweenAd}</div>}

      <section className="railBox railCategories">
        <div className="railHeader">
          <h2>प्रमुख श्रेणियाँ</h2>
        </div>
        <div className="railCategoryChips">
          {exploreCategories.map((cat) => (
            <Link key={cat.label} href={cat.href}>
              {cat.label}
            </Link>
          ))}
        </div>
      </section>

      {extraAd && <div className="railAdSlot">{extraAd}</div>}

      <div className="railBottomZone">
        <div className="railStickyDock">
          {bottomAd && <div className="railAdSlot">{bottomAd}</div>}
          <section className="railBox railUtilityCard">
            <span className="railUtilityEyebrow">NEWS24x7 INDIA • डिजिटल</span>
            <h2>आज का डिजिटल ई-पेपर पढ़ें</h2>
            <p>हर दिन की प्रमुख खबरें अखबार के रूप में एक ही स्थान पर पढ़ें और PDF सहेजें।</p>
            <div className="railUtilityActions">
              <Link href="/e-paper" className="railUtilityPrimary">
                ई-पेपर खोलें ↗
              </Link>
              <a
                href="https://www.youtube.com/c/news24x7india/videos"
                target="_blank"
                rel="noopener noreferrer"
                className="railUtilitySecondary"
              >
                ● LIVE TV
              </a>
            </div>
          </section>
        </div>
      </div>
    </aside>
  );
}

export function RelatedArticlesSection({
  category,
  articles,
}: {
  category: string;
  articles: SeoArticleSummary[];
}) {
  if (!articles.length) return null;
  return (
    <section className="articleRelatedSection" aria-labelledby="related-news-heading">
      <div className="articleRelatedHead">
        <div>
          <span>और पढ़ें • {category}</span>
          <h2 id="related-news-heading">संबंधित समाचार</h2>
        </div>
        <Link href={`/latest?category=${encodeURIComponent(category)}`}>सभी {category} खबरें →</Link>
      </div>
      <div className="articleRelatedGrid">
        {articles.map((item) => (
          <Link key={item.id} href={storyHref(item.slug)} className="articleRelatedCard">
            <div className="articleRelatedThumb">
              {item.imageUrl ? (
                <img src={item.imageUrl} alt={item.title} loading="lazy" decoding="async" />
              ) : (
                <span>NEWS24×7</span>
              )}
              <b className="articleRelatedCat">{item.category}</b>
            </div>
            <div className="articleRelatedBody">
              <h3>{item.title}</h3>
              <p>{item.excerpt}</p>
              {item.publishedAt && (
                <small>{formatShortDate(item.publishedAt)}</small>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
