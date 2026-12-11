'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';

const NO_AD_PREFIXES = ['/admin', '/login', '/logout', '/auth', '/api', '/developer'];

export default function GoogleAdScript() {
  const pathname = usePathname();
  const hideAds = !pathname || NO_AD_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  useEffect(() => {
    if (!hideAds) return;
    document
      .querySelectorAll('.google-auto-placed, ins.adsbygoogle, iframe[id^="aswift_"], iframe[id^="google_esf"]')
      .forEach((node) => node.remove());
  }, [hideAds, pathname]);

  if (hideAds) {
    return null;
  }
  return (
    <Script
      id="google-adsense"
      strategy="afterInteractive"
      src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1979035915333459"
      crossOrigin="anonymous"
    />
  );
}
