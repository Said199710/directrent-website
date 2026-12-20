"use client";

import { useEffect, useRef, useState } from "react";

type TurnstileAPI = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    action: string;
    callback: (token: string) => void;
    "expired-callback": () => void;
    "error-callback": () => void;
    theme: "light";
    size: "compact" | "flexible";
  }) => string;
  remove: (id: string) => void;
};
declare global { interface Window { turnstile?: TurnstileAPI } }

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<TurnstileAPI> | undefined;

function loadTurnstile(): Promise<TurnstileAPI> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!loading) {
    loading = new Promise<TurnstileAPI>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT;
      script.async = true;
      script.defer = true;
      const timer = window.setTimeout(() => {
        script.remove();
        reject(new Error("Verification unavailable"));
      }, 10000);
      script.onload = () => {
        window.clearTimeout(timer);
        window.turnstile ? resolve(window.turnstile) : reject(new Error("Verification unavailable"));
      };
      script.onerror = () => {
        window.clearTimeout(timer);
        script.remove();
        reject(new Error("Verification unavailable"));
      };
      document.head.appendChild(script);
    }).catch(error => { loading = undefined; throw error; });
  }
  return loading;
}

export default function DirectRentTurnstile({ sitekey, sw, onToken }: {
  sitekey: string; sw: boolean; onToken: (token: string | null) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [generation, setGeneration] = useState(0);
  useEffect(() => {
    let disposed = false;
    let widget: string | undefined;
    let api: TurnstileAPI | undefined;
    onToken(null);
    setFailed(false);
    void loadTurnstile().then(value => {
      if (disposed || !container.current) return;
      api = value;
      widget = api.render(container.current, {
        sitekey, action: "directrent_ai", theme: "light", size: container.current.clientWidth < 300 ? "compact" : "flexible",
        callback: token => { if (!disposed) { setFailed(false); onToken(token); } },
        "expired-callback": () => { if (!disposed) { onToken(null); setFailed(true); } },
        "error-callback": () => { if (!disposed) { onToken(null); setFailed(true); } },
      });
    }).catch(() => { if (!disposed) { onToken(null); setFailed(true); } });
    return () => {
      disposed = true;
      if (widget !== undefined && api) api.remove(widget);
    };
  }, [sitekey, onToken, generation]);
  return <div className="mb-2 shrink-0 overflow-hidden">
    <div ref={container} aria-label={sw?"Uthibitishaji wa usalama":"Security verification"}/>
    {failed && <button type="button" onClick={() => setGeneration(v=>v+1)} className="text-xs text-teal-800 underline">{sw?"Jaribu uthibitishaji tena":"Retry verification"}</button>}
  </div>;
}
