"use client";

import { FormEvent, useState } from "react";

type FormMode = "contact" | "grievance";

export default function ContactForm({ mode = "contact" }: { mode?: FormMode }) {
  const isGrievance = mode === "grievance";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState(isGrievance ? "शिकायत" : "सामान्य पूछताछ");
  const [referenceUrl, setReferenceUrl] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSent(false);
    const source: FormMode = isGrievance || subject === "शिकायत" ? "grievance" : "contact";
    try {
      const response = await fetch("/api/backend/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject: isGrievance ? "शिकायत (Grievance)" : subject,
          reference_url: referenceUrl.trim(),
          message: message.trim(),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          data?.detail ||
            (isGrievance
              ? "शिकायत दर्ज नहीं हो सकी। कृपया सभी जानकारी जांचें।"
              : "संदेश भेजा नहीं जा सका। कृपया सभी जानकारी जांचें।"),
        );
      }
      setSent(true);
      setName("");
      setEmail("");
      setPhone("");
      setReferenceUrl("");
      setMessage("");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "सर्वर से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="contactForm" onSubmit={submit}>
      <h2>{isGrievance ? "शिकायत दर्ज करें" : "संदेश भेजें"}</h2>
      <label>
        नाम
        <input
          name="name"
          required
          minLength={2}
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="आपका पूरा नाम"
        />
      </label>
      <label>
        ईमेल
        <input
          name="email"
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.com"
        />
      </label>
      <label>
        {isGrievance ? "फ़ोन नंबर" : "फ़ोन नंबर (वैकल्पिक)"}
        <input
          name="phone"
          type="tel"
          maxLength={24}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+91 98XXXXXXXX"
        />
      </label>
      {!isGrievance && (
        <label>
          विषय
          <select name="subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="सामान्य पूछताछ">सामान्य पूछताछ</option>
            <option value="खबर भेजें">खबर भेजें</option>
            <option value="विज्ञापन">विज्ञापन</option>
            <option value="शिकायत">शिकायत</option>
          </select>
        </label>
      )}
      {(isGrievance || subject === "शिकायत") && (
        <label>
          खबर का शीर्षक या लिंक
          <input
            name="referenceUrl"
            maxLength={500}
            value={referenceUrl}
            onChange={(e) => setReferenceUrl(e.target.value)}
            placeholder="https://www.news24x7india.com/news/..."
          />
        </label>
      )}
      <label>
        {isGrievance ? "शिकायत और प्रमाण का विवरण" : "संदेश"}
        <textarea
          name="message"
          required
          minLength={5}
          maxLength={3000}
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={isGrievance ? "खबर पर आपत्ति और संबंधित विवरण लिखें..." : "अपना संदेश लिखें..."}
        />
      </label>
      <button type="submit" disabled={submitting}>
        {submitting
          ? isGrievance
            ? "दर्ज किया जा रहा है..."
            : "भेजा जा रहा है..."
          : isGrievance
            ? "शिकायत दर्ज करें →"
            : "संदेश भेजें"}
      </button>
      {error && (
        <p className="errorMsg" role="alert">
          {error}
        </p>
      )}
      {sent && (
        <p className="successMsg" role="status">
          {isGrievance
            ? "धन्यवाद! आपकी शिकायत सफलतापूर्वक दर्ज हो गई है।"
            : "धन्यवाद! आपका संदेश प्राप्त हुआ, हमारी टीम जल्द आपसे संपर्क करेगी।"}
        </p>
      )}
    </form>
  );
}
