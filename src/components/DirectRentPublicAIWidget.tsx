"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import DirectRentAIWidget from "./DirectRentAIWidget";

// Never mount the public assistant on admin or agent/credential portals,
// Cloudflare Pages preview domains, localhost, or unknown hostnames.
export default function DirectRentPublicAIWidget({ sitekey, pilotOnly }: { sitekey: string; pilotOnly: boolean }) {
  const path = usePathname();
  const [permitted, setPermitted] = useState(false);

  useEffect(() => {
    const { hostname, search } = window.location;
    const publicHost = hostname === "directrent.app" || hostname === "www.directrent.app";
    // Pilot URL is only a visibility switch, not authentication. The API
    // still requires a real Turnstile verification and server-side limits.
    const pilotVisible = !pilotOnly || new URLSearchParams(search).get("directrent_ai_pilot") === "1";
    setPermitted(publicHost && pilotVisible);
  }, [path, pilotOnly]);

  const publicPath = path === "/" || path === "/properties" || Boolean(path?.startsWith("/properties/"));
  return permitted && publicPath ? <DirectRentAIWidget mode="public" sitekey={sitekey} /> : null;
}
