"use client";
import { useState, useRef, useEffect, type FormEvent } from "react";
import { Bot, Sparkles, ChevronUp, X } from "lucide-react";
import styles from "./DirectRentAIWidget.module.css";

const PREVIEW_URL = "http://127.0.0.1:8090";
const SUPPORT_LINK = "mailto:support@directrent.app";
const MAX_QUESTIONS = 3;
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
  const session = useRef<string | null>(null);
  const [remaining, setRemaining] = useState(MAX_QUESTIONS);
  const [handoff, setHandoff] = useState(false);
  const [showActions, setShowActions] = useState(true);
  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open && logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [open, turns, busy]);
  const sw = lang === "sw";
  async function send(question: string) {
    const q = question.trim();
    if (!q || q.length > 1000 || handoff || remaining <= 0 || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(false);
    try {
      if (!session.current) {
        const start = await fetch(PREVIEW_URL + "/preview/session", {
          method: "POST", credentials: "omit", redirect: "error", signal: AbortSignal.timeout(8000)
        });
        if (start.status === 429) {
          setRemaining(0);
          setHandoff(true);
          setShowActions(false);
          return;
        }
        if (!start.ok) throw new Error("Preview unavailable");
        const created = await start.json();
        if (created.mode !== "mock" || typeof created.session_id !== "string" || !/^[A-Za-z0-9_-]{32}$/.test(created.session_id)) throw new Error("Invalid session");
        session.current = created.session_id;
      }
      const response = await fetch(PREVIEW_URL + "/preview/chat", {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({session_id:session.current, message:q, language:lang}),
        credentials:"omit", redirect:"error", signal:AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error("Preview unavailable");
      const data = await response.json();
      if (data.mode !== "mock" || typeof data.answer !== "string" || data.answer.length > 2000 || typeof data.handoff !== "boolean" || !Number.isInteger(data.remaining) || data.remaining < 0 || data.remaining > MAX_QUESTIONS || (data.remaining === 0) !== data.handoff) throw new Error("Invalid response");
      setRemaining(data.remaining);
      setHandoff(data.handoff);
      setTurns(old => [...old, {q,a:data.answer}]);
      setMessage("");
      setShowActions(false);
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
  return <aside className="fixed bottom-3 right-3 z-50 max-w-[calc(100vw-1.5rem)] text-sm sm:bottom-5 sm:right-5">
    {open && <section aria-label={sw?"Msaidizi wa DirectRent":"DirectRent assistant"} className="mb-3 flex h-[min(640px,calc(100dvh-6rem))] w-[360px] max-w-full flex-col overflow-hidden rounded-2xl border border-teal-100 bg-white text-slate-900 shadow-2xl">
      <header className="flex shrink-0 items-center gap-3 bg-teal-900 px-4 py-3 text-white">
        <span aria-hidden="true" className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-teal-200/40 bg-gradient-to-br from-teal-200 via-cyan-100 to-white text-teal-900 shadow-sm">
          <Bot size={27} strokeWidth={1.8}/>
          <Sparkles size={12} strokeWidth={2.4} className="absolute -right-1 -top-1 rounded-full bg-teal-900 p-px text-cyan-200"/>
        </span>
        <div className="min-w-0 flex-1"><strong className="block text-base">DirectRent AI</strong><p className="text-xs text-teal-100">{sw?"Msaidizi wa makazi · Majaribio":"Rental assistant · Preview"}</p></div>
        <button type="button" onClick={()=>setOpen(false)} aria-label={sw?"Funga chat":"Close chat"} className="rounded-lg p-2 hover:bg-teal-800">✕</button>
      </header>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2">
        <label className="flex items-center gap-2 text-xs text-slate-600">{sw?"Lugha":"Language"} <select disabled={busy} value={lang} onChange={e=>setLang(e.target.value==="en"?"en":"sw")} className="rounded-md border bg-white p-1 text-slate-900"><option value="sw">Kiswahili</option><option value="en">English</option></select></label>
        <button type="button" disabled={busy||handoff} onClick={()=>{setTurns([]);setMessage("");setError(false);setShowActions(true)}} className="text-xs text-teal-800 underline disabled:opacity-50">{sw?"Anza upya":"Reset chat"}</button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3" ref={logRef}>
        <div aria-live="polite" role="log" className="space-y-3">
          {turns.length===0 && <p className="rounded-xl rounded-tl-sm bg-teal-50 p-3">{sw?"Habari! Karibu DirectRent. Unatafuta makazi au una nyumba ya kupangisha? Nipo hapa kukuelekeza.":"Hello! Welcome to DirectRent. Looking for a home or listing a property? I'm here to help."}</p>}
          {turns.map((t,i)=><div key={i} className="space-y-2"><p className="ml-8 break-words rounded-xl rounded-tr-sm bg-teal-800 p-3 text-white">{t.q}</p><p className="mr-4 break-words rounded-xl rounded-tl-sm bg-teal-50 p-3 leading-relaxed">{t.a}</p></div>)}
        </div>
        {busy && <p className="mt-3 text-xs text-teal-800" role="status">{sw?"Inasubiri jibu...":"Waiting for reply..."}</p>}
        {error && <p className="mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-800" role="status">{sw?"Huduma ya majaribio haipatikani. Jaribu tena.":"Preview unavailable. Try again."}</p>}
      </div>
      <div className="shrink-0 border-t bg-white p-3">
        {handoff ? <div role="status" className="mb-3 rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs leading-relaxed text-teal-900"><strong className="block text-sm">{sw?"Mazungumzo ya AI yamekamilika":"AI chat complete"}</strong>{sw?"Asante kwa kuzungumza nasi! Kwa msaada zaidi, wasiliana na mtoa huduma wa DirectRent.":"Thanks for chatting with us! Please contact DirectRent customer support for further help."}</div> : <>
        <p className="mb-2 text-xs text-slate-600">{sw?`Maswali yaliyobaki: ${remaining}`:`Questions remaining: ${remaining}`}</p>
        <button type="button" aria-expanded={showActions} onClick={()=>setShowActions(v=>!v)} className="mb-2 text-xs font-medium text-teal-800">{sw?"Maswali ya haraka":"Quick questions"} {showActions?"−":"+"}</button>
        {showActions && <div className="mb-3 grid max-h-28 grid-cols-2 gap-1.5 overflow-y-auto">
          {QUICK_ACTIONS[lang].map(question => <button key={question} type="button" disabled={busy||remaining<=0} onClick={()=>{setMessage(question);void send(question)}} className="rounded-lg border border-teal-200 px-2 py-1.5 text-left text-xs text-teal-900 hover:bg-teal-50 disabled:opacity-50">{question}</button>)}
        </div>}
        <form onSubmit={submit} className="flex gap-2"><input aria-label={sw?"Swali":"Question"} className="min-w-0 flex-1 rounded-lg border border-slate-300 p-2 focus:border-teal-700 focus:outline-none" disabled={busy} value={message} maxLength={1000} onChange={e=>setMessage(e.target.value)} placeholder={sw?"Uliza kuhusu DirectRent...":"Ask about DirectRent..."}/><button disabled={busy||!message.trim()||remaining<=0} className="rounded-lg bg-teal-800 px-3 font-medium text-white disabled:opacity-50">{sw?"Tuma":"Send"}</button></form>
        </>}
        <p className="my-2 text-[11px] leading-snug text-slate-600">{sw?"Usitume taarifa binafsi, OTP au nywila. Majibu ni ya majaribio.":"Do not send personal data, OTPs or passwords. Preview replies only."}</p>
        <a href={SUPPORT_LINK} className="mb-2 block rounded-lg border border-teal-700 px-3 py-2 text-center font-medium text-teal-900 hover:bg-teal-50">{sw?"Wasiliana na mtoa huduma":"Contact customer support"}</a>
        <a onClick={()=>track("download_click")} href="https://downloads.directrent.app/directrent-latest.apk" className="block rounded-lg bg-teal-800 px-3 py-2 text-center font-medium text-white hover:bg-teal-900">{sw?"Pakua DirectRent (Android)":"Download DirectRent (Android)"}</a>
      </div>
    </section>}
    <button type="button" aria-expanded={open} aria-label={sw?(open?"Funga DirectRent AI":"Fungua DirectRent AI"):(open?"Close DirectRent AI":"Open DirectRent AI")} onClick={toggle} className={`ml-auto flex items-center gap-2.5 rounded-full border border-teal-700 bg-teal-900 p-1.5 pr-4 text-left text-white shadow-lg shadow-teal-900/20 transition-colors hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 ${open?"":styles.floatingLauncher}`}>
      <span aria-hidden="true" className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal-200 via-cyan-100 to-white text-teal-900">
        {open?<X size={22} strokeWidth={2}/>:<><Bot size={26} strokeWidth={1.9}/><Sparkles size={12} strokeWidth={2.4} className="absolute -right-0.5 -top-0.5 rounded-full bg-teal-900 p-px text-cyan-200"/></>}
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold">DirectRent AI</span>
        <span className="block text-[11px] text-teal-100">{open?(sw?"Funga mazungumzo":"Close chat"):(sw?"Uliza swali":"Ask a question")}</span>
      </span>
      {!open && <ChevronUp aria-hidden="true" size={15} className="ml-0.5 text-teal-200"/>}
    </button>
  </aside>;
}
