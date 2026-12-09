// Article-page specific CSS
import "../../article-editorial.css";
import "../../article-media.css";
import "../../article-youtube.css";
import "../../article-reporter.css";
import "../../article-reader-theme.css";
import SiteFooter from "../../SiteFooter";
import SiteHeader from "../../SiteHeader";
import {youtubeVideoId} from "../../../backend/src/youtube";
import {getReporter} from "../../reporters/data";
import {getPublishedArticles} from "../../seo-data";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import ArticleReader from "./ArticleReader";
import ReadingProgressBar from "./ReadingProgressBar";
import ReadingTracker from "./ReadingTracker";
import AdPlacement from "../../ads/AdPlacement";
import AdUnit from "../../ads/AdUnit";
import ShareButtons from "./ShareButtons";
import ArticleVideoPlayer from "./ArticleVideoPlayer";
import { ArticleLeftRail, ArticleRightRail, RelatedArticlesSection } from "./ArticleSidebars";
type Article = {
  id?: string;
  slug?: string;
  title: string;
  category: string;
  categories?: string[];
  imageUrl?: string;
  youtubeUrl?: string | null;
  media?: {id: string; type: "image" | "video"; name: string; size?: number; url: string}[];
  excerpt: string;
  body: string;
  author: string;
  authorId?: string;
  publishedAt?: string;
  updatedAt?: string;
  views?: number;
};
export const dynamic = "force-dynamic";

async function getArticle(slug: string): Promise<Article | null> {
  try {
    const r = await fetch(
      `${process.env.BACKEND_URL || "http://localhost:8000"}/articles/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    );
    if (r.ok) return r.json();
  } catch {}
  return null;
}
export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) notFound();
  if (a.slug && a.slug !== slug) permanentRedirect(`/news/${encodeURIComponent(a.slug)}`);
  const paragraphs = a.body.split(/\n\s*\n/).filter(Boolean);
  const readingMinutes = Math.max(1, Math.ceil(a.body.trim().split(/\s+/).length / 180));
  const wordCount = a.body.trim().split(/\s+/).length;
  const publishedDate = a.publishedAt ? new Date(a.publishedAt) : null;
  const youtubeId = youtubeVideoId(a.youtubeUrl);
  const currentSlug = a.slug || slug;
  const excludeCurrent = <T extends { id?: string; slug?: string }>(items: T[]) =>
    items.filter((item) => item.slug !== currentSlug && (!a.id || item.id !== a.id));

  const [reporter, rawTrending, rawMostRead, rawLatest, rawRelated] = await Promise.all([
    a.authorId ? getReporter(a.authorId, 1, true).catch(() => null) : Promise.resolve(null),
    getPublishedArticles({ limit: 8, sort: "engagement" }),
    getPublishedArticles({ limit: 8, sort: "views" }),
    getPublishedArticles({ limit: 12, sort: "latest" }),
    getPublishedArticles({ category: a.category, limit: 8 }),
  ]);

  const trending = excludeCurrent(rawTrending).slice(0, 5);
  const trendingIds = new Set(trending.map((item) => item.id));
  const latestPool = excludeCurrent(rawLatest);
  const latestDistinct = latestPool.filter((item) => !trendingIds.has(item.id));
  const latest = (latestDistinct.length >= 4 ? latestDistinct : latestPool).slice(0, 5);
  const mostRead = excludeCurrent(rawMostRead).slice(0, 5);
  const related = excludeCurrent(rawRelated).slice(0, 6);
  const usedIds = new Set([
    ...trending.map((item) => item.id),
    ...latest.map((item) => item.id),
    ...related.map((item) => item.id),
  ]);
  const moreNewsCandidates = [
    ...latestPool,
    ...excludeCurrent(rawMostRead),
    ...excludeCurrent(rawTrending),
  ].filter((item, idx, arr) => {
    if (usedIds.has(item.id)) return false;
    return arr.findIndex((other) => other.id === item.id) === idx;
  });
  const moreNews = moreNewsCandidates.slice(0, 3);
  const categoryTags = [...new Set((a.categories?.length ? a.categories : [a.category]).filter(Boolean))];
  const spoken = [a.category, a.title, a.excerpt, ...paragraphs].join("। ");

  const inTextAfterIndex = paragraphs.length >= 5 ? 1 : paragraphs.length >= 2 ? 0 : -1;
  const nextTextAfterIndex = paragraphs.length >= 5 ? 3 : paragraphs.length === 4 ? 2 : paragraphs.length === 3 ? 1 : -1;
  const inlineAfterIndex = paragraphs.length >= 6 ? Math.max(4, paragraphs.length - 2) : paragraphs.length === 5 ? 2 : paragraphs.length === 4 ? 1 : -1;
  const inTextAd = (
    <AdUnit
      client="ca-pub-1979035915333459"
      slot="3539229565"
      placement="articleInText"
      format="fluid"
      layoutKey="-ht-e+18-4h+8r"
    />
  );
  const nextTextAd = (
    <AdUnit
      client="ca-pub-1979035915333459"
      slot="1937986247"
      placement="articleNextText"
      format="fluid"
      layoutKey="-gw-3+1f-3d+2z"
    />
  );
  const leftBetweenAd = <AdUnit client="ca-pub-1979035915333459" slot="2077139935" placement="articleLeftMid" />;
  const leftExtraAd = wordCount >= 800 ? <AdPlacement placement="articleLeftExtra" /> : null;
  const leftBottomAd = <AdPlacement placement="articleLeftBottom" />;
  const rightTopAd = <AdPlacement placement="articleRightTop" />;
  const rightBetweenAd = <AdUnit client="ca-pub-1979035915333459" slot="2077139935" placement="articleRightMid" />;
  const rightExtraAd = wordCount >= 800 ? <AdPlacement placement="articleRightExtra" /> : null;
  const rightBottomAd = <AdPlacement placement="articleRightBottom" />;

  return (
    <main className="articlePage">
      <ReadingProgressBar />
      {a.id && <ReadingTracker articleId={a.id}/>}
      <SiteHeader />
      <div className="articleAdLayout hasLeftAds hasRightAds">
        <ArticleLeftRail
          trending={trending}
          latest={latest}
          moreNews={moreNews}
          betweenAd={leftBetweenAd}
          extraAd={leftExtraAd}
          bottomAd={leftBottomAd}
        />
        <article className="articleMainColumn">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">होम</Link> /{" "}
            <Link href={`/latest?category=${encodeURIComponent(a.category)}`}>
              {a.category}
            </Link>
          </nav>
          <div className="articleCategoryPills">
            {categoryTags.map((cat) => (
              <Link
                key={cat}
                href={`/latest?category=${encodeURIComponent(cat)}`}
                className="category"
              >
                {cat}
              </Link>
            ))}
          </div>
          <h1>{a.title}</h1>
          <p className="dek">{a.excerpt}</p>
          <div className="byline">
            <b>{a.author}</b>
            {publishedDate && !Number.isNaN(publishedDate.getTime()) && <time dateTime={publishedDate.toISOString()}>{publishedDate.toLocaleString("hi-IN", {timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short"})} IST</time>}
            <span>लगभग {readingMinutes} मिनट में पढ़ें</span>
          </div>
          <ArticleReader text={spoken} />
          {a.imageUrl && (
            <a className="articleImageLink" href={a.imageUrl} target="_blank" rel="noopener noreferrer" aria-label="मुख्य फोटो पूरे आकार में खोलें"><img className="articleHero" src={a.imageUrl} alt={a.title} fetchPriority="high"/><span>फोटो बड़े आकार में देखें ↗</span></a>
          )}
          <div className="articleBody">
            {paragraphs.map((p, i) => (
              <div key={i}>
                <p>{p}</p>
                {i === inTextAfterIndex && paragraphs.length >= 2 && inTextAd}
                {i === nextTextAfterIndex && nextTextAd}
                {i === inlineAfterIndex && <AdPlacement placement="articleInline" />}
              </div>
            ))}
          </div>
          {youtubeId && <section className="articleYoutube" aria-label="समाचार का YouTube वीडियो">
            <h2>वीडियो देखें</h2>
            <iframe src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
              title={`${a.title} — YouTube वीडियो`} loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
            <a href={`https://www.youtube.com/watch?v=${youtubeId}`} target="_blank" rel="noopener noreferrer">YouTube पर देखें ↗</a>
          </section>}
          {!!a.media?.length && (() => {
            const videos = a.media.filter((item) => item.type === "video");
            const photos = a.media.filter((item) => item.type === "image");
            const mediaHeading = videos.length && photos.length ? "समाचार के वीडियो और फ़ोटो" : videos.length ? "समाचार के वीडियो" : "समाचार गैलरी";
            return (
              <section aria-label="Photos and videos" className="articleMediaSection">
                <h2 className="articleMediaHeading">{mediaHeading}</h2>
                <div className="articleMediaGrid">
                  {a.media.map((media, index) =>
                    media.type === "video" ? (
                      <ArticleVideoPlayer
                        key={media.id}
                        src={media.url}
                        title={a.title}
                        videoNumber={videos.findIndex((item) => item.id === media.id) + 1}
                        fallbackPoster={a.imageUrl}
                      />
                    ) : (
                      <figure key={media.id} className="articleMediaCard">
                        <a href={media.url} target="_blank" rel="noreferrer">
                          <img className="articleGalleryPhoto" src={media.url} alt={`${a.title} — photo ${index + 1}`} loading="lazy" decoding="async" />
                        </a>
                      </figure>
                    )
                  )}
                </div>
              </section>
            );
          })()}
          <ShareButtons title={a.title} />
          <AdPlacement placement="articleBottom"/>
          <footer className="articleReporter" aria-label="Post reporter">
            {reporter?.profile.photoUrl ? <img className="reporterAvatar" src={reporter.profile.photoUrl} alt={reporter.profile.name} width={80} height={80} loading="lazy"/> : <span className="articleReporterIcon" aria-hidden="true">✎</span>}
            <div>
              <span className="articleReporterLabel">इस खबर के लेखक</span>
              <strong>{reporter?.profile.name?.trim() || a.author?.trim() || "NEWS24x7 न्यूज़ डेस्क"}</strong>
              <span className="articleReporterPublication">NEWS24x7 INDIA</span>
              {reporter?.profile.designation && <span className="articleReporterPublication">{reporter.profile.designation}</span>}
            </div>
            <nav className="articleReporterActions" aria-label="Reporter links">
              {reporter && <Link className="reporterProfileLink reporterProfilePrimary" href={`/reporters/${reporter.profile.id}`}>प्रोफ़ाइल और खबरें →</Link>}
              <Link className="reporterProfileLink" href="/reporters">सभी रिपोर्टर →</Link>
            </nav>
          </footer>
          <AdPlacement placement="articleFooter"/>
          <RelatedArticlesSection category={a.category} articles={related} />
        </article>
        <ArticleRightRail
          mostRead={mostRead}
          topAd={rightTopAd}
          betweenAd={rightBetweenAd}
          extraAd={rightExtraAd}
          bottomAd={rightBottomAd}
        />
      </div>
      <SiteFooter />
    </main>
  );
}
