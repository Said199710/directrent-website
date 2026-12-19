"use client";
import { useState, useRef, type FormEvent } from "react";

const PREVIEW_URL = "http://127.0.0.1:8090";
const QUICK_ACTIONS = {
  sw: ["Natafuta nyumba", "Nataka kupangisha", "Nataka kupakua app", "Usalama wa DirectRent", "Gharama za huduma", "Msaada kwa wateja"],
  en: ["Find a home", "List my property", "Download the app", "DirectRent safety", "How much are the fees?", "Customer support"],
} as const;

// Best-effort preview telemetry. Never sends messages, identifiers or credentials.
function track(event: "widget_open" | "download_click") {
  void fetch(PREVIEW_URL + "/preview/events", {
    method: "POST", headers: {"Content-Type":"application/json"},
    body: JSON.stringify({event}), credentials: "omit", redirect: "error",
    keepalive: true,
  }).catch(() => {});
}

export default function DirectRentAIWidget() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<"sw" | "en">("sw");
  const [message, setMessage] = useState("");
  const [turns, setTurns] = useState<{q:string;a:string}[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const pending = useRef(false);
  const sw = lang === "sw";
  async function send(question: string) {
    const q = question.trim();
    if (!q || q.length > 1000 || turns.length >= 10 || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch(PREVIEW_URL + "/v1/chat", {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({message:q, language:lang}),
        credentials:"omit", redirect:"error", signal:AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error("Preview unavailable");
      const data = await response.json();
      if (data.mode !== "mock" || typeof data.answer !== "string" || data.answer.length > 2000) throw new Error("Invalid response");
      setTurns(old => [...old, {q,a:data.answer}]);
      setMessage("");
    } catch {
      setError(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void send(message);
  }
  function toggle() {
    if (!open) track("widget_open");
    setOpen(!open);
  }
  return <aside className="fixed bottom-4 right-4 z-50 max-w-[calc(100vw-2rem)] text-sm">
    {open && <section aria-label="DirectRent AI preview" className="mb-3 flex max-h-[calc(100dvh-6rem)] w-80 max-w-full flex-col gap-3 overflow-y-auto rounded-2xl border bg-white p-4 text-slate-900 shadow-xl">
      <header className="flex items-center justify-between"><strong>DirectRent AI · Preview</strong><button type="button" onClick={()=>setOpen(false)} aria-label="Close chat">✕</button></header>
      <label>Language <select disabled={busy} value={lang} onChange={e=>setLang(e.target.value==="en"?"en":"sw")}><option value="sw">Kiswahili</option><option value="en">English</option></select></label>
      <p>{sw?"Usitume taarifa binafsi au nywila. Majibu ni ya majaribio.":"Do not send personal information or passwords. Replies are for testing."}</p>
      {turns.length === 0 && <div className="rounded-lg bg-teal-50 p-2">{sw?"Habari! Karibu DirectRent. Ninaweza kukusaidiaje?":"Hello! Welcome to DirectRent. How can I help?"}</div>}
      <div className="grid grid-cols-2 gap-2">
        {QUICK_ACTIONS[lang].map(question => <button key={question} type="button" disabled={busy || turns.length>=10} onClick={()=>{setMessage(question); void send(question)}} className="rounded-lg border border-teal-700 p-2 text-left text-xs font-medium text-teal-900 hover:bg-teal-50 disabled:opacity-50">{question}</button>)}
      </div>
      <div role="log" aria-live="polite" className="max-h-52 space-y-2 overflow-auto">
        {turns.map((t,i)=><div key={i} className="space-y-1"><p className="break-words rounded-lg bg-slate-100 p-2">{t.q}</p><p className="rounded-lg bg-teal-50 p-2">{t.a}</p></div>)}
      </div>
      <p role="status">{busy?(sw?"Inasubiri jibu...":"Waiting for reply..."):error?(sw?"Huduma ya majaribio haipatikani. Jaribu tena.":"Preview unavailable. Try again."):""}</p>
      <form onSubmit={submit} className="flex gap-2"><input aria-label={sw?"Swali":"Question"} className="min-w-0 flex-1 rounded border p-2" disabled={busy} value={message} maxLength={1000} onChange={e=>setMessage(e.target.value)} placeholder={sw?"Uliza kuhusu DirectRent":"Ask about DirectRent"}/><button disabled={busy||!message.trim()||turns.length>=10} className="rounded bg-teal-800 px-3 text-white disabled:opacity-50">{sw?"Tuma":"Send"}</button></form>
      <button type="button" disabled={busy} onClick={()=>{setTurns([]);setMessage("");setError(false)}} className="underline">{sw?"Futa mazungumzo":"Clear conversation"}</button>
      <a onClick={()=>track("download_click")} href="https://downloads.directrent.app/directrent-latest.apk" className="rounded bg-teal-800 p-2 text-center text-white">{sw?"Pakua DirectRent (Android)":"Download DirectRent (Android)"}</a>
    </section>}
    <button type="button" aria-expanded={open} onClick={toggle} className="ml-auto block rounded-full bg-teal-800 px-5 py-3 font-semibold text-white shadow-lg">DirectRent AI</button>
  </aside>;
}
