"use client";

import { useCallback, useEffect, useState } from "react";
import type { AdminLanguage } from "./AdminDashboard";

export type InquiryItem = {
  id: string;
  source: "contact" | "grievance";
  name: string;
  email: string;
  phone: string;
  subject: string;
  referenceUrl: string;
  message: string;
  status: "new" | "in_progress" | "resolved";
  adminNote: string;
  handledBy: string;
  createdAt: string;
  updatedAt: string;
};

type Counts = {
  total: number;
  newCount: number;
  grievanceCount: number;
  contactCount: number;
};

function safeHref(raw: string) {
  if (/^https?:\/\//i.test(raw) || raw.startsWith("/")) return raw;
  return null;
}

export default function InquiryManager({
  language,
  notify,
}: {
  language: AdminLanguage;
  notify: (message: string) => void;
}) {
  const text = useCallback((hi: string, en: string) => (language === "en" ? en : hi), [language]);
  const [items, setItems] = useState<InquiryItem[]>([]);
  const [counts, setCounts] = useState<Counts>({
    total: 0,
    newCount: 0,
    grievanceCount: 0,
    contactCount: 0,
  });
  const [sourceFilter, setSourceFilter] = useState<"all" | "grievance" | "contact">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "new" | "in_progress" | "resolved">("all");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const fetchInquiries = useCallback(
    async (src: typeof sourceFilter, st: typeof statusFilter) => {
      const params = new URLSearchParams();
      if (src !== "all") params.set("source", src);
      if (st !== "all") params.set("status", st);
      const query = params.toString();
      const response = await fetch(`/api/backend/inquiries${query ? `?${query}` : ""}`, {
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.detail || text("संपर्क और शिकायतें लोड नहीं हो सकीं", "Could not load inquiries"),
        );
      }
      const nextItems: InquiryItem[] = data.items ?? [];
      return {
        nextItems,
        nextCounts: data.counts ?? {
          total: nextItems.length,
          newCount: 0,
          grievanceCount: 0,
          contactCount: 0,
        },
      };
    },
    [text],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { nextItems, nextCounts } = await fetchInquiries(sourceFilter, statusFilter);
      setItems(nextItems);
      setCounts(nextCounts);
      setNotes(Object.fromEntries(nextItems.map((item) => [item.id, item.adminNote || ""])));
      setError("");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : text("संपर्क और शिकायतें लोड नहीं हो सकीं", "Could not load inquiries"),
      );
    } finally {
      setLoading(false);
    }
  }, [fetchInquiries, sourceFilter, statusFilter, text]);

  useEffect(() => {
    let cancelled = false;
    fetchInquiries(sourceFilter, statusFilter)
      .then(({ nextItems, nextCounts }) => {
        if (cancelled) return;
        setItems(nextItems);
        setCounts(nextCounts);
        setNotes(Object.fromEntries(nextItems.map((item) => [item.id, item.adminNote || ""])));
        setError("");
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(
            caught instanceof Error
              ? caught.message
              : text("संपर्क और शिकायतें लोड नहीं हो सकीं", "Could not load inquiries"),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchInquiries, sourceFilter, statusFilter, text]);

  async function updateStatus(item: InquiryItem, status: InquiryItem["status"]) {
    setBusyId(item.id);
    try {
      const response = await fetch(`/api/backend/inquiries/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          admin_note: notes[item.id] ?? item.adminNote ?? "",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || text("अपडेट नहीं हो सका", "Update failed"));
      }
      notify(text("स्थिति और नोट सेव हो गए", "Status and note saved"));
      await load();
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : text("अपडेट नहीं हो सका", "Update failed"));
    } finally {
      setBusyId("");
    }
  }

  async function remove(id: string) {
    if (
      !confirm(
        text(
          "क्या आप इस संदेश/शिकायत को स्थायी रूप से हटाना चाहते हैं?",
          "Permanently remove this contact/grievance entry?",
        ),
      )
    ) {
      return;
    }
    setBusyId(id);
    try {
      const response = await fetch(`/api/backend/inquiries/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.detail || text("हटाया नहीं जा सका", "Delete failed"));
      }
      notify(text("प्रविष्टि हटाई गई", "Entry deleted"));
      await load();
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : text("हटाया नहीं जा सका", "Delete failed"));
    } finally {
      setBusyId("");
    }
  }

  const statusLabel = (s: InquiryItem["status"]) =>
    s === "resolved"
      ? text("सुलझाया गया", "Resolved")
      : s === "in_progress"
        ? text("प्रक्रियाधीन", "In progress")
        : text("नया", "New");

  return (
    <section className="workspace">
      <div className="workspaceHead">
        <div>
          <h2>{text("संपर्क और शिकायतें", "Contacts & Grievances")}</h2>
          <p>
            {text(
              "केवल एडमिन और सुपर एडमिन के लिए — कॉन्टैक्ट व शिकायत पेज पर भेजे गए सभी संदेश",
              "Admin & Super Admin only — messages submitted from Contact & Grievance pages",
            )}
          </p>
        </div>
        <span className="liveCount">
          {counts.newCount} {text("नए", "New")} / {counts.total} {text("कुल", "Total")}
        </span>
      </div>

      <div className="inquiryFilters">
        <div className="inquiryTabs" role="tablist" aria-label={text("प्रकार चुनें", "Filter by source")}>
          <button
            type="button"
            className={sourceFilter === "all" ? "primary" : ""}
            onClick={() => setSourceFilter("all")}
          >
            {text("सभी", "All")} ({counts.total})
          </button>
          <button
            type="button"
            className={sourceFilter === "grievance" ? "primary" : ""}
            onClick={() => setSourceFilter("grievance")}
          >
            {text("शिकायतें", "Grievances")} ({counts.grievanceCount})
          </button>
          <button
            type="button"
            className={sourceFilter === "contact" ? "primary" : ""}
            onClick={() => setSourceFilter("contact")}
          >
            {text("संपर्क", "Contact")} ({counts.contactCount})
          </button>
        </div>

        <select
          aria-label={text("स्थिति फ़िल्टर", "Status filter")}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
        >
          <option value="all">{text("सभी स्थितियाँ", "All statuses")}</option>
          <option value="new">{text("नया", "New")}</option>
          <option value="in_progress">{text("प्रक्रियाधीन", "In progress")}</option>
          <option value="resolved">{text("सुलझाया गया", "Resolved")}</option>
        </select>
      </div>

      {error && (
        <p className="categoryError" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="panel" style={{ padding: 24 }}>
          {text("लोड हो रहा है…", "Loading…")}
        </div>
      ) : items.length === 0 ? (
        <div className="categoryEmpty">
          {text("अभी कोई संदेश या शिकायत नहीं मिली है।", "No contacts or grievances found.")}
        </div>
      ) : (
        <div className="inquiryList">
          {items.map((item) => {
            const href = item.referenceUrl ? safeHref(item.referenceUrl) : null;
            return (
              <article key={item.id} className="inquiryCard">
                <div className="inquiryCardTop">
                  <div className="inquiryBadges">
                    <span className={`inquiryBadge ${item.source}`}>
                      {item.source === "grievance"
                        ? text("शिकायत", "Grievance")
                        : text("संपर्क", "Contact")}
                    </span>
                    <span className={`inquiryStatus ${item.status}`}>{statusLabel(item.status)}</span>
                    <strong>{item.subject}</strong>
                  </div>
                  <time dateTime={item.createdAt}>
                    {new Date(item.createdAt).toLocaleString("hi-IN", {
                      timeZone: "Asia/Kolkata",
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </time>
                </div>

                <div className="inquiryMeta">
                  <span>
                    <b>{text("नाम:", "Name:")}</b> {item.name}
                  </span>
                  <span>
                    <b>{text("ईमेल:", "Email:")}</b>{" "}
                    <a href={`mailto:${item.email}`}>{item.email}</a>
                  </span>
                  {item.phone && (
                    <span>
                      <b>{text("फ़ोन:", "Phone:")}</b>{" "}
                      <a href={`tel:${item.phone}`}>{item.phone}</a>
                    </span>
                  )}
                  {item.handledBy && (
                    <span>
                      <b>{text("अंतिम अपडेट:", "Handled by:")}</b> {item.handledBy}
                    </span>
                  )}
                </div>

                {item.referenceUrl && (
                  <p className="inquiryRef">
                    <b>{text("खबर / संदर्भ:", "Reference:")}</b>{" "}
                    {href ? (
                      <a href={href} target="_blank" rel="noopener noreferrer">
                        {item.referenceUrl}
                      </a>
                    ) : (
                      item.referenceUrl
                    )}
                  </p>
                )}

                <p className="inquiryMessage">{item.message}</p>

                <div className="inquiryActions">
                  <input
                    type="text"
                    value={notes[item.id] ?? ""}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    placeholder={text("एडमिन नोट जोड़ें (वैकल्पिक)...", "Add admin note (optional)...")}
                  />
                  <select
                    aria-label={text("स्थिति बदलें", "Change status")}
                    value={item.status}
                    disabled={busyId === item.id}
                    onChange={(e) =>
                      void updateStatus(item, e.target.value as InquiryItem["status"])
                    }
                  >
                    <option value="new">{text("नया", "New")}</option>
                    <option value="in_progress">{text("प्रक्रियाधीन", "In progress")}</option>
                    <option value="resolved">{text("सुलझाया गया", "Resolved")}</option>
                  </select>
                  <button
                    type="button"
                    className="primary"
                    disabled={busyId === item.id}
                    onClick={() => void updateStatus(item, item.status)}
                  >
                    {text("सेव करें", "Save note")}
                  </button>
                  <button
                    type="button"
                    className="danger"
                    disabled={busyId === item.id}
                    onClick={() => void remove(item.id)}
                  >
                    {text("हटाएँ", "Remove")}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
