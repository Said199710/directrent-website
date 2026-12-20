"use client";
import { useState, useRef, useEffect, type FormEvent } from "react";
import { Bot, Sparkles, ChevronUp, X } from "lucide-react";
import styles from "./DirectRentAIWidget.module.css";
import DirectRentTurnstile from "./DirectRentTurnstile";

const PREVIEW_URL = "http://127.0.0.1:8090";
const CHANNEL_LINK = "https://whatsapp.com/channel/0029VbDFLXZFnSz3pRA9ay2x";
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

export default function DirectRentAIWidget({ mode = "mock", sitekey = "" }: {
  mode?: "mock" | "local" | "public"; sitekey?: string;
}) {
  const isMock = mode === "mock";
  const endpoint = isMock ? PREVIEW_URL : mode === "local" ? "http://127.0.0.1:8091" : "https://ai.directrent.app";
  const route = isMock ? "/preview" : "/assistant";
  const expectedMode = isMock ? "mock" : "public";
  const semanticEnabled = mode === "public" && process.env.NEXT_PUBLIC_AI_SEMANTIC_ENABLED === "true";
  const [semanticOptIn, setSemanticOptIn] = useState(false);
  const [challenge, setChallenge] = useState<string | null>(null);
  const [challengeCycle, setChallengeCycle] = useState(0);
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
  const [handoffReason, setHandoffReason] = useState("");
  const [showActions, setShowActions] = useState(true);
  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open && logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [open, turns, busy]);
  const sw = lang === "sw";
  const needsChallenge = mode === "public" && !session.current && !challenge;
  async function send(question: string) {
    const q = question.trim();
    if (!q || q.length > 1000 || handoff || remaining <= 0 || pending.current || needsChallenge) return;
    pending.current = true;
    setBusy(true);
    setError(false);
    try {
      if (!session.current) {
        const start = await fetch(endpoint + route + "/session", {
          method: "POST", credentials: "omit", redirect: "error", signal: AbortSignal.timeout(10000),
          ...(isMock ? {} : {headers:{"Content-Type":"application/json"},
            body:JSON.stringify({challenge:mode==="local" ? "directrent-local-test" : challenge})}),
        });
        if (start.status === 429) {
          setRemaining(0);
          setHandoff(true);
          setHandoffReason("rate");
          setShowActions(false);
          return;
        }
        if (!start.ok) { setChallenge(null); setChallengeCycle(v=>v+1); throw new Error("Assistant unavailable"); }
        const created = await start.json();
        if (created.mode !== expectedMode || typeof created.session_id !== "string" || !/^[A-Za-z0-9_-]{32}$/.test(created.session_id)) throw new Error("Invalid session");
        session.current = created.session_id;
      }
      const response = await fetch(endpoint + route + "/chat", {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({session_id:session.current, message:q, language:lang, ...(semanticEnabled && semanticOptIn ? {semantic_opt_in:true} : {})}),
        credentials:"omit", redirect:"error", signal:AbortSignal.timeout(18000)
      });
      if (response.status === 429) {
        setRemaining(0); setHandoff(true); setHandoffReason("rate"); setShowActions(false); return;
      }
      if (!response.ok) throw new Error("Assistant unavailable");
      const data = await response.json();
      if (data.mode !== expectedMode || typeof data.answer !== "string" || data.answer.length > 2000 || typeof data.handoff !== "boolean" || !Number.isInteger(data.remaining) || data.remaining < 0 || data.remaining > MAX_QUESTIONS || (data.remaining === 0) !== data.handoff) throw new Error("Invalid response");
      setRemaining(data.remaining);
      setHandoff(data.handoff);
      setHandoffReason(typeof data.reason === "string" ? data.reason : "");
      setTurns(old => [...old, {q,a:data.answer}]);
      setMessage("");
      setShowActions(false);
    } catch {
      if (mode==="public" && !session.current) { setChallenge(null); setChallengeCycle(v=>v+1); }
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
  function trackClick(event: "download_click" | "channel_click") {
    if (isMock) { if (event === "download_click") track("download_click"); return; }
    if (!session.current) return;
    void fetch(endpoint + "/assistant/event", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({event, session_id:session.current}),
      credentials: "omit", redirect: "error", keepalive: true,
    }).catch(() => {});
  }
  const handoffText = handoffReason === "limit"
    ? (sw?"Umefikia kikomo cha maswali matatu.":"You have reached the three-question limit.")
    : handoffReason === "privacy" ? (sw?"Kwa usalama, mazungumzo yamesimamishwa.":"For your safety, the conversation has ended.")
    : ["pricing","support","unknown","scope"].includes(handoffReason) ? (sw?"Swali hili linahitaji msaada wa mtoa huduma.":"This question needs customer support.")
    : handoffReason === "rate" ? (sw?"Huduma ina shughuli nyingi kwa sasa.":"The assistant is busy right now.")
    : (sw?"Asante kwa kuzungumza nasi!":"Thanks for chatting with us!");
  function toggle() {
    if (!open && isMock) track("widget_open");
    setOpen(!open);
  }
  return <aside className="fixed bottom-3 right-3 z-50 max-w-[calc(100vw-1.5rem)] text-sm sm:bottom-5 sm:right-5">
    {open && <section aria-label={sw?"Msaidizi wa DirectRent":"DirectRent assistant"} className="mb-3 flex h-[min(640px,calc(100dvh-6rem))] w-[360px] max-w-full flex-col overflow-hidden rounded-2xl border border-teal-100 bg-white text-slate-900 shadow-2xl">
      <header className="flex shrink-0 items-center gap-3 bg-teal-900 px-4 py-3 text-white">
        <span aria-hidden="true" className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-teal-200/40 bg-gradient-to-br from-teal-200 via-cyan-100 to-white text-teal-900 shadow-sm">
          <Bot size={27} strokeWidth={1.8}/>
          <Sparkles size={12} strokeWidth={2.4} className="absolute -right-1 -top-1 rounded-full bg-teal-900 p-px text-cyan-200"/>
        </span>
        <div className="min-w-0 flex-1"><strong className="block text-base">DirectRent AI</strong><p className="text-xs text-teal-100">{mode==="public"?(sw?"Msaidizi wa makazi":"Rental assistant"):(sw?"Msaidizi wa makazi · Majaribio":"Rental assistant · Preview")}</p></div>
        <button type="button" onClick={()=>setOpen(false)} aria-label={sw?"Funga chat":"Close chat"} className="rounded-lg p-2 hover:bg-teal-800">✕</button>
      </header>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2">
        <label className="flex items-center gap-2 text-xs text-slate-600">{sw?"Lugha":"Language"} <select disabled={busy} value={lang} onChange={e=>setLang(e.target.value==="en"?"en":"sw")} className="rounded-md border bg-white p-1 text-slate-900"><option value="sw">Kiswahili</option><option value="en">English</option></select></label>
        <button type="button" disabled={busy||handoff} onClick={()=>{setTurns([]);setMessage("");setError(false);setShowActions(true);setSemanticOptIn(false)}} className="text-xs text-teal-800 underline disabled:opacity-50">{sw?"Anza upya":"Reset chat"}</button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3" ref={logRef}>
        <div aria-live="polite" role="log" className="space-y-3">
          {turns.length===0 && <p className="rounded-xl rounded-tl-sm bg-teal-50 p-3">{sw?"Habari! Karibu DirectRent. Unatafuta makazi au una nyumba ya kupangisha? Nipo hapa kukuelekeza.":"Hello! Welcome to DirectRent. Looking for a home or listing a property? I'm here to help."}</p>}
          {turns.map((t,i)=><div key={i} className="space-y-2"><p className="ml-8 break-words rounded-xl rounded-tr-sm bg-teal-800 p-3 text-white">{t.q}</p><p className="mr-4 break-words rounded-xl rounded-tl-sm bg-teal-50 p-3 leading-relaxed">{t.a}</p></div>)}
        </div>
        {busy && <p className="mt-3 text-xs text-teal-800" role="status">{sw?"Inasubiri jibu...":"Waiting for reply..."}</p>}
        {error && <p className="mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-800" role="status">{sw?"Huduma haipatikani kwa sasa. Jaribu tena au wasiliana nasi.":"Service unavailable. Try again or contact us."}</p>}
      </div>
      <div className="max-h-[65%] shrink-0 overflow-y-auto border-t bg-white p-3">
        {handoff ? <div role="status" className="mb-3 rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs leading-relaxed text-teal-900"><strong className="block text-sm">{sw?"Mazungumzo ya AI yamekamilika":"AI chat complete"}</strong>{handoffText} {sw?"Kwa msaada zaidi, wasiliana na mtoa huduma wa DirectRent.":"Please contact DirectRent customer support for further help."}</div> : <>
        {mode==="public" && !session.current && <DirectRentTurnstile key={challengeCycle} sitekey={sitekey} sw={sw} onToken={setChallenge}/>}
        <p className="mb-2 text-xs text-slate-600">{sw?`Maswali yaliyobaki: ${remaining}`:`Questions remaining: ${remaining}`}</p>
        <button type="button" aria-expanded={showActions} onClick={()=>setShowActions(v=>!v)} className="mb-2 text-xs font-medium text-teal-800">{sw?"Maswali ya haraka":"Quick questions"} {showActions?"−":"+"}</button>
        {showActions && !needsChallenge && <div className="mb-3 grid max-h-28 grid-cols-2 gap-1.5 overflow-y-auto">
          {QUICK_ACTIONS[lang].map(question => <button key={question} type="button" disabled={busy||remaining<=0||needsChallenge} onClick={()=>{setMessage(question);void send(question)}} className="rounded-lg border border-teal-200 px-2 py-1.5 text-left text-xs text-teal-900 hover:bg-teal-50 disabled:opacity-50">{question}</button>)}
        </div>}
        {semanticEnabled && <label className="mb-2 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 text-[11px] leading-snug text-slate-700"><input type="checkbox" className="mt-0.5 shrink-0 accent-teal-700" checked={semanticOptIn} disabled={busy} onChange={e=>setSemanticOptIn(e.target.checked)}/><span>{sw?"Naruhusu swali lisiloeleweka, baada ya uchujaji, kuchakatwa na OpenAI kwa uelewa zaidi. Ni hiari; usiweke taarifa binafsi.":"Allow an unclear question, after screening, to be processed by OpenAI for better understanding. Optional; do not include personal details."} <a className="underline" href="/privacy" target="_blank" rel="noopener noreferrer">{sw?"Faragha":"Privacy"}</a></span></label>}
        <form onSubmit={submit} className="flex gap-2"><input aria-label={sw?"Swali":"Question"} className="min-w-0 flex-1 rounded-lg border border-slate-300 p-2 focus:border-teal-700 focus:outline-none" disabled={busy||needsChallenge} value={message} maxLength={1000} onChange={e=>setMessage(e.target.value)} placeholder={sw?"Uliza kuhusu DirectRent...":"Ask about DirectRent..."}/><button disabled={busy||!message.trim()||remaining<=0||needsChallenge} className="rounded-lg bg-teal-800 px-3 font-medium text-white disabled:opacity-50">{sw?"Tuma":"Send"}</button></form>
        </>}
        <p className="my-2 text-[11px] leading-snug text-slate-600">{mode==="public"?(semanticEnabled?(sw?"Usitume taarifa binafsi, OTP au nywila. Majibu yanatoka kwenye taarifa za umma. OpenAI hutumiwa tu kwa ridhaa yako na huduma ikiwa imewashwa.":"Do not send personal data, OTPs or passwords. Replies use public information. OpenAI is used only with your consent and when the service is enabled."):(sw?"Usitume taarifa binafsi, OTP au nywila. Majibu yanatoka kwenye taarifa za umma; maandishi yako hayatumiwi kwa modeli.":"Do not send personal data, OTPs or passwords. Replies use public information; your text is not sent to the model.")):(sw?"Usitume taarifa binafsi, OTP au nywila. Majibu ni ya majaribio.":"Do not send personal data, OTPs or passwords. Preview replies only.")}</p>
        <div className="mb-2 grid grid-cols-2 gap-2">
          <a href={SUPPORT_LINK} className="grid place-items-center rounded-lg border border-teal-700 px-2 py-2 text-center text-xs font-medium text-teal-900 hover:bg-teal-50">{sw?"Wasiliana na mtoa huduma":"Contact customer support"}</a>
          <a href={CHANNEL_LINK} target="_blank" rel="noopener noreferrer" onClick={()=>trackClick("channel_click")} className="grid place-items-center rounded-lg border border-green-700 bg-green-50 px-2 py-2 text-center text-xs font-medium text-green-900 hover:bg-green-100">{sw?"Jiunge WhatsApp Channel":"Join WhatsApp Channel"}</a>
        </div>
        <a onClick={()=>trackClick("download_click")} href="https://downloads.directrent.app/directrent-latest.apk" className="block rounded-lg bg-teal-800 px-3 py-2 text-center font-medium text-white hover:bg-teal-900">{sw?"Pakua DirectRent (Android)":"Download DirectRent (Android)"}</a>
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
