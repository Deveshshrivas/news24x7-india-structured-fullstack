/* eslint-disable @next/next/no-img-element -- uses dynamically captured video frame data URLs and backend media streams */
"use client";

import { useEffect, useRef, useState } from "react";

type ArticleVideoPlayerProps = {
  src: string;
  title: string;
  videoNumber: number;
  fallbackPoster?: string;
};

function formatDuration(seconds: number | null): string | null {
  if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) return null;
  const total = Math.round(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function isFrameVisible(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  const samplePoints = [
    [Math.floor(width * 0.25), Math.floor(height * 0.25)],
    [Math.floor(width * 0.5), Math.floor(height * 0.5)],
    [Math.floor(width * 0.75), Math.floor(height * 0.75)],
    [Math.floor(width * 0.25), Math.floor(height * 0.75)],
    [Math.floor(width * 0.75), Math.floor(height * 0.25)],
  ];
  let brightness = 0;
  for (const [x, y] of samplePoints) {
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    if (pixel[3] > 0) {
      brightness += pixel[0] + pixel[1] + pixel[2];
    }
  }
  return brightness > 24;
}

export default function ArticleVideoPlayer({
  src,
  title,
  videoNumber,
  fallbackPoster,
}: ArticleVideoPlayerProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [thumbUrl, setThumbUrl] = useState<string>("");
  const [durationSec, setDurationSec] = useState<number | null>(null);

  useEffect(() => {
    const node = cardRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setInView(true), 0);
      return () => window.clearTimeout(id);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || playing || thumbUrl) return;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) return;

    let cancelled = false;
    let retriedSeek = false;
    const probe = document.createElement("video");
    probe.muted = true;
    probe.playsInline = true;
    probe.preload = "metadata";
    probe.crossOrigin = "anonymous";

    const cleanup = () => {
      probe.onloadedmetadata = null;
      probe.onseeked = null;
      probe.onerror = null;
      try {
        probe.pause();
        probe.removeAttribute("src");
        probe.load();
      } catch {}
    };

    const timer = window.setTimeout(cleanup, 10000);

    probe.onloadedmetadata = () => {
      if (cancelled) return;
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setDurationSec(probe.duration);
      }
      const seekTarget =
        Number.isFinite(probe.duration) && probe.duration > 0
          ? Math.min(1.5, Math.max(0.15, probe.duration * 0.12))
          : 0.25;
      try {
        probe.currentTime = seekTarget;
      } catch {
        window.clearTimeout(timer);
        cleanup();
      }
    };

    probe.onseeked = () => {
      if (cancelled) return;
      window.requestAnimationFrame(() => {
        if (cancelled) return;
        try {
          const w = probe.videoWidth || 640;
          const h = probe.videoHeight || 360;
          const scale = Math.min(1, 640 / w);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(probe, 0, 0, canvas.width, canvas.height);
            if (
              !retriedSeek &&
              !isFrameVisible(ctx, canvas.width, canvas.height) &&
              Number.isFinite(probe.duration) &&
              probe.duration > 2.5
            ) {
              retriedSeek = true;
              probe.currentTime = Math.min(4, probe.duration * 0.3);
              return;
            }
            const captured = canvas.toDataURL("image/jpeg", 0.8);
            if (captured.length > 100) {
              setThumbUrl(captured);
            }
          }
        } catch {}
        window.clearTimeout(timer);
        cleanup();
      });
    };

    probe.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
    };

    probe.src = src;

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      cleanup();
    };
  }, [inView, playing, src, thumbUrl]);

  const previewImage = thumbUrl || fallbackPoster || "";
  const durationLabel = formatDuration(durationSec);

  return (
    <figure ref={cardRef} className="articleMediaCard articleVideoCard">
      <div className="articleVideoViewport">
        {playing ? (
          <video
            controls
            playsInline
            autoPlay
            preload="metadata"
            poster={previewImage || undefined}
            src={src}
            aria-label={`${title} — वीडियो ${videoNumber}`}
            onLoadedMetadata={(event) => {
              const target = event.currentTarget;
              if (Number.isFinite(target.duration) && target.duration > 0) {
                setDurationSec(target.duration);
              }
            }}
          />
        ) : (
          <button
            type="button"
            className="articleVideoPreview"
            onClick={() => setPlaying(true)}
            aria-label={`${title} — वीडियो ${videoNumber} चलाएँ`}
          >
            {previewImage ? (
              <>
                <img src={previewImage} alt="" aria-hidden="true" className="articleVideoBgBlur" />
                <img
                  src={previewImage}
                  alt={`${title} — वीडियो ${videoNumber} थंबनेल`}
                  className="articleVideoThumb"
                />
              </>
            ) : (
              <div className="articleVideoEmptyPoster" aria-hidden="true">
                <span>NEWS24x7 INDIA</span>
              </div>
            )}
            <span className="articleVideoScrim" aria-hidden="true" />
            <span className="articleVideoPlayBtn" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            {durationLabel && (
              <span className="articleVideoDurationOverlay" aria-hidden="true">
                {durationLabel}
              </span>
            )}
          </button>
        )}
      </div>
    </figure>
  );
}
