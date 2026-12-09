import Link from "next/link";
import BrandLogo from "./BrandLogo";
import { getSiteSettings, type SiteSettings } from "./lib/settings";

/** Shared site footer fetched from site settings, matching the homepage footer. */
export default async function SiteFooter({ settings }: { settings?: SiteSettings }) {
  const activeSettings = settings ?? (await getSiteSettings());
  return (
    <footer className="siteFooter">
      <div className="shell footergrid">
        <div>
          <div className="brand inverse">
            <BrandLogo />
          </div>
          <p>{activeSettings.description}</p>
        </div>
        <div>
          <h4>महत्वपूर्ण लिंक</h4>
          <Link href="/about">हमारे बारे में</Link>
          <Link href="/contact">संपर्क करें</Link>
          <Link href="/reporters">हमारे रिपोर्टर</Link>
          <Link href="/grievance">शिकायत निवारण</Link>
          <Link href="/privacy">गोपनीयता नीति</Link>
          <Link href="/developer">डेवलपर</Link>
        </div>
        <div>
          <h4>संपर्क</h4>
          <p style={{ whiteSpace: "pre-line" }}>{activeSettings.address}</p>
          <p>{activeSettings.contactEmail}</p>
          {activeSettings.contactPhone && <p>{activeSettings.contactPhone}</p>}
        </div>
        <div>
          <h4>हमसे जुड़ें</h4>
          <div className="socials">
            {activeSettings.socialFacebook && (
              <a href={activeSettings.socialFacebook} target="_blank" rel="noreferrer" aria-label="Facebook">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
            )}
            {activeSettings.socialYoutube && (
              <a href={activeSettings.socialYoutube} target="_blank" rel="noopener noreferrer" aria-label="YouTube">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33 2.78 2.78 0 0 0 1.94 2c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.33 29 29 0 0 0-.46-5.33z" />
                  <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
                </svg>
              </a>
            )}
            {activeSettings.socialInstagram && (
              <a href={activeSettings.socialInstagram} target="_blank" rel="noreferrer" aria-label="Instagram">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
            )}
            {activeSettings.socialX && (
              <a href={activeSettings.socialX} target="_blank" rel="noreferrer" aria-label="X">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                  <path d="M18.9 3.5h3l-6.5 7.5L23 20.5h-6l-4.7-6.2l-5.4 6.2h-3l6.9-7.9L3 3.5h6.2l4.3 5.7zM16.2 18.5h1.7L6.8 5.5H5l11.2 13z" />
                </svg>
              </a>
            )}
          </div>
        </div>
      </div>
      <div className="copyright">
        © {new Date().getFullYear()} {activeSettings.siteName}. सर्वाधिकार सुरक्षित। •{" "}
        <Link href="/developer">Developer: Devesh Shrivas</Link>
      </div>
    </footer>
  );
}
