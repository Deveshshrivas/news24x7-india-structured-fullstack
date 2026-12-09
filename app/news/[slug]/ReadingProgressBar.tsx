"use client";

import { useEffect, useState } from "react";

/** Thin top scroll progress indicator showing reading progress through the article. */
export default function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const article = document.querySelector(".articleMainColumn");
      if (!article) {
        setProgress(0);
        return;
      }
      const rect = article.getBoundingClientRect();
      const totalScrollable = Math.max(1, article.scrollHeight - window.innerHeight * 0.65);
      const readSoFar = Math.max(0, -rect.top + window.innerHeight * 0.25);
      const next = Math.min(100, Math.max(0, Math.round((readSoFar / totalScrollable) * 100)));
      setProgress(next);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className="articleProgressTrack" aria-hidden="true">
      <div className="articleProgressFill" style={{ width: `${progress}%` }} />
    </div>
  );
}
