import "./developer.css";
import type { Metadata } from "next";
import Link from "next/link";
import BrandLogo from "../BrandLogo";
import SiteFooter from "../SiteFooter";
import { absoluteUrl, siteName } from "../seo";

const PORTFOLIO_URL = "https://deveshshrivas.github.io/";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Devesh Shrivas — Software Engineer | ${siteName}`,
  description:
    "Portfolio of Devesh Shrivas — Software Engineer focused on AI automation, full-stack applications, APIs, RAG workflows, and production infrastructure.",
  alternates: { canonical: "/developer" },
  openGraph: {
    type: "profile",
    title: "Devesh Shrivas — Software Engineer | AI & Automation",
    description:
      "AI automation, full-stack engineering, RAG workflows, backend systems and production infrastructure.",
    url: absoluteUrl("/developer"),
  },
};

const expertise = [
  {
    code: "01",
    title: "AI Automation & RAG Workflows",
    body: "Designing practical AI systems, Retrieval-Augmented Generation (RAG) workflows, and n8n automation pipelines using Python and modern LLM tooling.",
  },
  {
    code: "02",
    title: "Full-Stack Web Engineering",
    body: "Building fast, SEO-ready web platforms with React, Next.js App Router, TypeScript, Express, Python, and Django.",
  },
  {
    code: "03",
    title: "Scalable APIs & Databases",
    body: "Engineering resilient REST APIs with Zod validation, JWT role-based access control, and hybrid MySQL/MongoDB storage engines.",
  },
  {
    code: "04",
    title: "Production Infrastructure & Media",
    body: "Deploying reliable servers with range-capable video/audio streaming, image optimization pipelines, real-time SSE notifications, and AdSense integration.",
  },
];

const platformModules = [
  {
    title: "Newsroom CMS & RBAC",
    body: "Multi-role dashboard for Super Admin, Admin, Chief Editor, Reporters, and Ad Managers with draft, review, and publish controls.",
  },
  {
    title: "Audio & Media Pipeline",
    body: "Web Speech Hindi audio news reader, lazy thumbnail video player, optimized WebP delivery, and digital E-Paper PDF editions.",
  },
  {
    title: "Real-Time Operations",
    body: "Live breaking-news ticker, Server-Sent Events (SSE) notifications, and Admin-only Contact & Grievance redressal inbox.",
  },
  {
    title: "SEO & Monetization",
    body: "Dynamic category routing, bilingual Hindi/English admin workspace, structured JSON-LD metadata, and custom + AdSense placements.",
  },
];

const techStack = [
  "Python",
  "Django",
  "React",
  "Next.js",
  "TypeScript",
  "Node.js / Express",
  "RAG Workflows",
  "n8n Automation",
  "MySQL & MongoDB",
  "Production Infrastructure",
];

export default function DeveloperPage() {
  return (
    <main className="developerPage">
      <header className="articleTop">
        <Link className="brand" href="/">
          <BrandLogo />
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: "18px", flexWrap: "wrap" }}>
          <Link href="/">← होम पर वापस</Link>
          <a href={PORTFOLIO_URL} target="_blank" rel="noopener noreferrer">
            Portfolio ↗
          </a>
        </div>
      </header>

      <section className="devHero">
        <div className="devHeroInner">
          <span className="devEyebrow">DEVELOPER &amp; PLATFORM ARCHITECT</span>
          <h1>Devesh Shrivas — Software Engineer | AI &amp; Automation</h1>
          <p className="devHeroLead">
            AI automation, full-stack applications, APIs, RAG workflows, and production
            infrastructure — engineered and maintained for NEWS24x7 INDIA.
          </p>
          <div className="devTechTags" aria-label="Core technologies">
            {techStack.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
          <div className="devActions">
            <a
              href={PORTFOLIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="devBtnPrimary"
            >
              पोर्टफोलियो नए टैब में खोलें ↗
            </a>
            <a href="#live-portfolio" className="devBtnSecondary">
              लाइव प्रीव्यू देखें ↓
            </a>
            <Link href="/contact" className="devBtnSecondary">
              संपर्क करें →
            </Link>
          </div>
        </div>
      </section>

      <div className="devBody">
        <section id="live-portfolio" aria-labelledby="portfolio-heading">
          <div className="devSectionHead">
            <div>
              <span>LIVE PORTFOLIO</span>
              <h2 id="portfolio-heading">Devesh Shrivas — Official Portfolio</h2>
            </div>
            <a href={PORTFOLIO_URL} target="_blank" rel="noopener noreferrer" className="devBrowserOpen">
              Open {PORTFOLIO_URL} ↗
            </a>
          </div>
          <div className="devBrowserFrame">
            <div className="devBrowserBar">
              <div className="devBrowserDots" aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
              <span className="devBrowserUrl">{PORTFOLIO_URL}</span>
              <a
                href={PORTFOLIO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="devBrowserOpen"
              >
                Fullscreen ↗
              </a>
            </div>
            <iframe
              src={PORTFOLIO_URL}
              title="Devesh Shrivas — Software Engineer | AI & Automation Portfolio"
              className="devIframe"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="clipboard-write"
            />
          </div>
          <p className="devIframeNote">
            यदि आपका ब्राउज़र एम्बेड लोड नहीं करता है, तो सीधे{" "}
            <a href={PORTFOLIO_URL} target="_blank" rel="noopener noreferrer">
              {PORTFOLIO_URL}
            </a>{" "}
            पर पोर्टफोलियो खोलें।
          </p>
        </section>

        <section aria-labelledby="expertise-heading">
          <div className="devSectionHead">
            <div>
              <span>CORE CAPABILITIES</span>
              <h2 id="expertise-heading">Engineering &amp; AI Focus</h2>
            </div>
          </div>
          <div className="devGrid">
            {expertise.map((item) => (
              <article key={item.code} className="devCard">
                <span className="devCardIndex">{item.code}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="architecture-heading">
          <div className="devSectionHead">
            <div>
              <span>NEWS24x7 INDIA STACK</span>
              <h2 id="architecture-heading">What Powers This News Platform</h2>
            </div>
          </div>
          <div className="devArchGrid">
            {platformModules.map((mod) => (
              <article key={mod.title} className="devArchCard">
                <h3>{mod.title}</h3>
                <p>{mod.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="devCtaBanner" aria-label="Connect with developer">
          <div>
            <h2>Looking to build full-stack web apps or AI automation?</h2>
            <p>
              Explore full project details, architecture notes, and contact channels directly on
              Devesh Shrivas&apos;s portfolio or message through NEWS24x7 INDIA.
            </p>
          </div>
          <div className="devActions" style={{ marginTop: 0 }}>
            <a
              href={PORTFOLIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="devBtnPrimary"
            >
              Visit Portfolio ↗
            </a>
            <Link href="/contact" className="devBtnSecondary">
              Contact Page →
            </Link>
          </div>
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
