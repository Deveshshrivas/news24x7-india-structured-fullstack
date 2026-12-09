"use client";
import { useEffect, useRef } from "react";

declare global {
  interface Window { adsbygoogle?: Record<string, unknown>[]; }
}

export default function GoogleAd({ client, slot, format = "auto", fullWidth = true, style, layoutKey }: {
  client: string; slot: string; format?: string; fullWidth?: boolean; style?: React.CSSProperties; layoutKey?: string;
}) {
  const element = useRef<HTMLModElement>(null);

  useEffect(() => {
    // GoogleAdScript in the root layout owns loading the script once.
    const ins = element.current;
    if (!ins) return;

    let visible = false;

    const tryRequest = () => {
      if (!visible || ins.dataset.requested || ins.dataset.adsbygoogleStatus) return false;
      if (ins.offsetWidth <= 0) return false;
      ins.dataset.requested = "true";
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (error) {
        console.error("AdSense error:", error);
      }
      return true;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          visible = true;
          if (tryRequest()) {
            observer.disconnect();
            resizeObserver?.disconnect();
          }
        }
      },
      { rootMargin: "250px" },
    );

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (tryRequest()) {
              observer.disconnect();
              resizeObserver?.disconnect();
            }
          })
        : null;

    observer.observe(ins);
    resizeObserver?.observe(ins);
    return () => {
      observer.disconnect();
      resizeObserver?.disconnect();
    };
  }, [client, slot]);

  return (
    <ins
      ref={element}
      className="adsbygoogle"
      style={{ display: "block", width: "100%", ...(style || {}) }}
      data-ad-client={client}
      data-ad-slot={slot}
      data-ad-format={format}
      data-ad-layout-key={layoutKey}
      data-full-width-responsive={format === "fluid" ? undefined : fullWidth ? "true" : "false"}
    />
  );
}
