"use client";
import { useEffect, useRef, useState } from "react";
export default function TourFrame() {
  const anchor = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!anchor.current) return;
    if (!("IntersectionObserver" in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true); observer.disconnect();
      }
    });
    observer.observe(anchor.current);
    return () => observer.disconnect();
  }, []);
  return (
    <section className="tour" id="app" aria-label="DirectRent app showcase">
      <div className="shell tour-shell">
        <div ref={anchor} className="tour-loader-anchor" />
        <div className="tour-viewport">
        {visible ? <iframe className="tour-frame" src="/app-tour-v3/index.html" title="DirectRent app tour with demo data" referrerPolicy="no-referrer" loading="lazy" /> : <div className="tour-frame tour-frame-placeholder"><p>Explore the DirectRent app</p><a href="/app-tour-v3/index.html">Open demo</a></div>}
        </div>
        <noscript><a href="/app-tour-v3/index.html">Open the DirectRent app tour</a></noscript>
        <a className="tour-fallback" href="/app-tour-v3/index.html" target="_blank" rel="noopener noreferrer">Open the app tour separately</a>
      </div>
    </section>
  );
}
