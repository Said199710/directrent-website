"use client";
import { useEffect, useRef, useState } from "react";
export default function TourFrame() {
  const anchor = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [desktopScale, setDesktopScale] = useState(0.6);
  useEffect(() => {
    const fit = () => setDesktopScale(Math.min(1, Math.max(0.28,
      (window.innerHeight - 64) / 1190,
    )));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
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
        <div className="tour-viewport" style={{ "--tour-scale": desktopScale } as React.CSSProperties}>
        {visible ? <iframe className="tour-frame" src="/app-tour-v2/index.html" title="DirectRent app tour with demo data" referrerPolicy="no-referrer" loading="lazy" /> : <div className="tour-frame tour-frame-placeholder"><p>Explore the DirectRent app</p><a href="/app-tour-v2/index.html">Open demo</a></div>}
        </div>
        <noscript><a href="/app-tour-v2/index.html">Open the DirectRent app tour</a></noscript>
        <a className="tour-fallback" href="/app-tour-v2/index.html" target="_blank" rel="noopener noreferrer">Open the app tour separately</a>
      </div>
    </section>
  );
}
