import BrandLogo from "../BrandLogo";
import Link from "next/link";
import ContactForm from "../contact/ContactForm";
import { getSiteSettings } from "../lib/settings";

export const dynamic = "force-dynamic";

export default async function Grievance() {
  const settings = await getSiteSettings();
  const officerEmail = settings.contactEmail?.trim() || "news@news24x7india.com";

  return (
    <main className="infoPage">
      <header className="articleTop">
        <Link className="brand" href="/">
          <BrandLogo />
        </Link>
        <Link href="/">← होम</Link>
      </header>
      <section className="infoHero">
        <span>GRIEVANCE REDRESSAL</span>
        <h1>शिकायत निवारण</h1>
        <p>प्रकाशित सामग्री से संबंधित शिकायत दर्ज करने की पारदर्शी प्रक्रिया।</p>
      </section>
      <section className="infoContent">
        <h2>शिकायत कैसे दर्ज करें?</h2>
        <ol className="steps">
          <li>
            <b>खबर की पहचान दें</b>
            <p>खबर का शीर्षक, लिंक और प्रकाशन तिथि लिखें।</p>
          </li>
          <li>
            <b>समस्या स्पष्ट करें</b>
            <p>किस तथ्य या सामग्री पर आपत्ति है, उसका सटीक विवरण दें।</p>
          </li>
          <li>
            <b>सहायक प्रमाण जोड़ें</b>
            <p>संबंधित दस्तावेज या विश्वसनीय स्रोत उपलब्ध कराएँ।</p>
          </li>
          <li>
            <b>संपर्क विवरण दें</b>
            <p>नाम, ईमेल और फोन नंबर दर्ज करें ताकि हम जवाब दे सकें।</p>
          </li>
        </ol>
        <div className="notice">
          <b>Grievance Officer</b>
          <p>
            ईमेल:{" "}
            <a href={`mailto:${officerEmail}`}>{officerEmail}</a>
            <br />
            प्रतिक्रिया समय: अधिकतम 15 कार्य दिवस
          </p>
        </div>
        <div className="grievanceFormWrap">
          <ContactForm mode="grievance" />
        </div>
      </section>
    </main>
  );
}
