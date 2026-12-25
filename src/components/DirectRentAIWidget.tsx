"use client";
import { useState, useRef, useEffect, type FormEvent } from "react";
import { Bot, Sparkles, ChevronUp, X, ExternalLink } from "lucide-react";
import styles from "./DirectRentAIWidget.module.css";
import DirectRentTurnstile from "./DirectRentTurnstile";

// Dedicated media admin previews never bundle active assistant endpoints or
// send assistant events. Production behavior is unchanged when the flag is false.
const MEDIA_ADMIN_PREVIEW=process.env.NEXT_PUBLIC_MEDIA_ADMIN_PREVIEW==="true";
const PREVIEW_URL = MEDIA_ADMIN_PREVIEW ? "" : "http://127.0.0.1:8090";
const LOCAL_URL = MEDIA_ADMIN_PREVIEW ? "" : "http://127.0.0.1:8091";
const PUBLIC_URL = MEDIA_ADMIN_PREVIEW ? "" : "https://ai.directrent.app";
const CHANNEL_LINK = "https://whatsapp.com/channel/0029VbDFLXZFnSz3pRA9ay2x";
const SUPPORT_LINK = "mailto:support@directrent.app";
const DOWNLOAD_LINK = "https://downloads.directrent.app/directrent-latest.apk";

type AnswerLink = {
  aliases: string[];
  href: string;
  sw: string;
  en: string;
  event?: "download_click" | "channel_click";
};
type AnswerPart = { kind: "text"; text: string } | { kind: "link"; link: AnswerLink };

// Never turn arbitrary provider text, user input, or lookalike URLs into
// navigable links. Only canonical, approved destinations can be activated.
const ANSWER_LINKS: AnswerLink[] = [
  { aliases: [DOWNLOAD_LINK], href: DOWNLOAD_LINK, sw: "Pakua DirectRent kwa Android", en: "Download DirectRent for Android", event: "download_click" },
  { aliases: ["https://directrent.app", "https://directrent.app/", "https://www.directrent.app", "https://www.directrent.app/"], href: "https://directrent.app", sw: "Tembelea tovuti rasmi ya DirectRent", en: "Visit the official DirectRent website" },
  { aliases: [CHANNEL_LINK], href: CHANNEL_LINK, sw: "Jiunge na WhatsApp Channel", en: "Join our WhatsApp Channel", event: "channel_click" },
  { aliases: [SUPPORT_LINK, "support@directrent.app"], href: SUPPORT_LINK, sw: "Wasiliana na huduma kwa wateja", en: "Contact customer support" },
];

function splitAnswerLinks(answer: string): AnswerPart[] {
  const parts: AnswerPart[] = [];
  let buffer = "";
  function flushText() {
    if (buffer.trim()) parts.push({ kind: "text", text: buffer.trim() });
    buffer = "";
  }
  for (const token of answer.split(/(\s+)/u)) {
    const candidate = token.replace(/^[("'“‘]+/u, "").replace(/[.,!?;:)"'”’]+$/u, "");
    const link = ANSWER_LINKS.find(item => item.aliases.includes(candidate));
    if (!link) {
      buffer += token;
      continue;
    }
    flushText();
    parts.push({ kind: "link", link });
  }
  flushText();
  return parts;
}

const MAX_QUESTIONS = 3;
const QUICK_ACTIONS = {
  sw: ["Natafuta nyumba", "Nataka kupangisha", "Nataka kupakua app", "Jinsi ya kuomba ziara", "Jinsi ya kutumia ramani", "Usalama wa DirectRent", "Gharama za huduma", "Msaada kwa wateja"],
  en: ["Find a home", "List my property", "Download the app", "How to request a viewing", "How to use maps", "DirectRent safety", "How much are the fees?", "Customer support"],
} as const;

// Best-effort preview telemetry. Never sends messages, identifiers or credentials.
function track(event: "widget_open" | "download_click") {
  if(MEDIA_ADMIN_PREVIEW)return;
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
  const endpoint = isMock ? PREVIEW_URL : mode === "local" ? LOCAL_URL : PUBLIC_URL;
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
  const resetContext = useRef(false);
  const session = useRef<string | null>(null);
  const [remaining, setRemaining] = useState(MAX_QUESTIONS);
  const [handoff, setHandoff] = useState(false);
  const [handoffReason, setHandoffReason] = useState("");
  const [showActions, setShowActions] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const quickActionsRef = useRef<HTMLDivElement>(null);
  const latestAnswerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const log = logRef.current;
    if (!open || !log) return;
    if (busy) {
      log.scrollTop = log.scrollHeight;
    } else if (showActions && quickActionsRef.current) {
      // Expand the menu into the visible transcript on small screens, without
      // moving the background page or shrinking the conversation area.
      const offset = quickActionsRef.current.getBoundingClientRect().top - log.getBoundingClientRect().top;
      log.scrollTop += offset - 12;
    } else if (latestAnswerRef.current) {
      // Start at the latest reply, not its tail. Long answers remain scrollable.
      const offset = latestAnswerRef.current.getBoundingClientRect().top - log.getBoundingClientRect().top;
      log.scrollTop += offset - 12;
    } else {
      log.scrollTop = 0;
    }
  }, [open, turns, busy, showActions]);
  const sw = lang === "sw";
  const needsChallenge = mode === "public" && !session.current && !challenge;
  async function send(question: string, quickAction = false) {
    if(MEDIA_ADMIN_PREVIEW)return;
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
        body: JSON.stringify({session_id:session.current, message:q, language:lang, ...(semanticEnabled && semanticOptIn ? {contextual_opt_in:true} : {}), ...(mode === "public" && quickAction ? {quick_action:true} : {}), ...(mode === "public" && resetContext.current ? {reset_context:true} : {})}),
        credentials:"omit", redirect:"error", signal:AbortSignal.timeout(18000)
      });
      if (response.status === 429) {
        setRemaining(0); setHandoff(true); setHandoffReason("rate"); setShowActions(false); return;
      }
      if (!response.ok) throw new Error("Assistant unavailable");
      const data = await response.json();
      if (data.mode !== expectedMode || typeof data.answer !== "string" || data.answer.length > 2000 || typeof data.handoff !== "boolean" || !Number.isInteger(data.remaining) || data.remaining < 0 || data.remaining > MAX_QUESTIONS || (data.remaining === 0) !== data.handoff) throw new Error("Invalid response");
      resetContext.current = false;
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
    if(MEDIA_ADMIN_PREVIEW)return;
    if (isMock) { if (event === "download_click") track("download_click"); return; }
    if (!session.current) return;
    void fetch(endpoint + "/assistant/event", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({event, session_id:session.current}),
      credentials: "omit", redirect: "error", keepalive: true,
    }).catch(() => {});
  }
  const handoffCopy = handoffReason === "limit"
    ? {
      title: sw ? "Safari yako na DirectRent inaendelea! 🏡" : "Your DirectRent journey continues! 🏡",
      body: sw ? "Asante kwa kuzungumza nasi! Tumefikia kikomo cha maswali matatu kwa kipindi hiki. Pakua app kutafuta au kutangaza nyumba, jiunge na WhatsApp Channel kwa taarifa mpya, au wasiliana na timu yetu kwa msaada. Karibu tena! 💚" : "Thanks for chatting with us! We've reached the three-question limit for this session. Download the app to find or list a home, join our WhatsApp Channel for updates, or contact our team for help. You're always welcome! 💚",
    }
    : handoffReason === "privacy" ? {
      title: sw ? "Usalama wako ni muhimu kwetu 🛡️" : "Your safety matters to us 🛡️",
      body: sw ? "Kwa usalama wako, hatuwezi kuendelea na swali hili hapa. Tafadhali usishiriki taarifa binafsi, OTP au nywila. Timu yetu ipo tayari kukuelekeza kupitia Msaada. Karibu pia kutumia app na Channel yetu rasmi." : "For your safety, we can't continue with this question here. Please don't share personal data, OTPs or passwords. Our team is happy to guide you via Support. You're also welcome to explore our app and official Channel.",
    }
    : ["pricing","support","unknown","scope"].includes(handoffReason) ? {
      title: sw ? "Tupo hapa kwa ajili yako! 🤝" : "We're here for you! 🤝",
      body: sw ? "Asante kwa swali lako! Timu yetu iko tayari kukuelekeza zaidi kupitia Msaada hapa chini. Unaweza pia kupakua DirectRent au kujiunga na WhatsApp Channel kupata taarifa za huduma zetu. Karibu sana! 💚" : "Thanks for your question! Our team is happy to help you further via Support below. You can also download DirectRent or join our WhatsApp Channel for service updates. We're glad you're here! 💚",
    }
    : handoffReason === "rate" ? {
      title: sw ? "Asante kwa subira yako! 💚" : "Thank you for your patience! 💚",
      body: sw ? "Huduma ya mazungumzo ina shughuli nyingi kwa sasa. Wakati huu, karibu kupakua app, kujiunga na WhatsApp Channel au kuwasiliana na timu yetu kwa msaada." : "Our chat service is busy right now. In the meantime, you're welcome to download the app, join our WhatsApp Channel or contact our team for help.",
    }
    : {
      title: sw ? "Asante kwa kuwa nasi! 🏡" : "Thank you for being here! 🏡",
      body: sw ? "Tunafurahi kuwa sehemu ya safari yako ya makazi. Pakua DirectRent au jiunge na WhatsApp Channel kwa taarifa mpya. Timu yetu ipo tayari kukusaidia. Karibu tena! 💚" : "We're glad to be part of your housing journey. Download DirectRent or join our WhatsApp Channel for updates. Our team is happy to help. You're always welcome! 💚",
    };
  function toggle() {
    if (!open && isMock) track("widget_open");
    setOpen(!open);
  }
  if(MEDIA_ADMIN_PREVIEW)return null;
  return <aside className="fixed bottom-2 right-2 z-50 max-w-[calc(100vw_-_1rem)] text-sm sm:bottom-5 sm:right-5">
    {open ? <section aria-label={sw?"Msaidizi wa DirectRent":"DirectRent assistant"} className="flex h-[min(740px,calc(100dvh_-_1rem))] w-[420px] max-w-full flex-col overflow-hidden rounded-2xl border border-teal-100 bg-white text-slate-900 shadow-2xl sm:h-[min(740px,calc(100dvh_-_2.5rem))]">
      <header className="flex shrink-0 items-center gap-3 bg-teal-900 px-3 py-2 text-white">
        <span aria-hidden="true" className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-teal-200/40 bg-gradient-to-br from-teal-200 via-cyan-100 to-white text-teal-900 shadow-sm">
          <Bot size={25} strokeWidth={1.8}/>
          <Sparkles size={12} strokeWidth={2.4} className="absolute -right-1 -top-1 rounded-full bg-teal-900 p-px text-cyan-200"/>
        </span>
        <div className="min-w-0 flex-1"><strong className="block text-base">DirectRent AI</strong><p className="text-xs text-teal-100">{mode==="public"?(sw?"Msaidizi wa makazi":"Rental assistant"):(sw?"Msaidizi wa makazi · Majaribio":"Rental assistant · Preview")}</p></div>
        <button type="button" onClick={()=>setOpen(false)} aria-label={sw?"Funga chat":"Close chat"} className="rounded-lg p-2 hover:bg-teal-800"><X size={21}/></button>
      </header>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 border-b px-3 py-1.5">
        <label className="flex items-center gap-1 text-xs text-slate-600">{sw?"Lugha":"Language"} <select disabled={busy} value={lang} onChange={e=>setLang(e.target.value==="en"?"en":"sw")} className="rounded-md border bg-white p-1 text-slate-900"><option value="sw">Kiswahili</option><option value="en">English</option></select></label>
        {!handoff && <span className="text-[11px] font-medium text-slate-600">{sw?"Yaliyobaki: ":"Remaining: "}{remaining}</span>}
        <button type="button" disabled={busy||handoff} onClick={()=>{setTurns([]);setMessage("");setError(false);setShowActions(true);setSemanticOptIn(false);resetContext.current=true}} className="text-xs text-teal-800 underline disabled:opacity-50">{sw?"Anza upya":"Reset chat"}</button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-slate-50/40 px-3 py-3" ref={logRef}>
        <div aria-live="polite" role="log" className="space-y-3">
          {turns.length===0 && <p className="rounded-xl rounded-tl-sm bg-teal-50 p-3 text-[15px] leading-relaxed">{sw?"Habari! Karibu DirectRent. Unatafuta makazi au una nyumba ya kupangisha? Nipo hapa kukuelekeza.":"Hello! Welcome to DirectRent. Looking for a home or listing a property? I'm here to help."}</p>}
          {turns.map((t,i)=><div key={i} className="space-y-2">
            <p className="ml-8 whitespace-pre-wrap break-words rounded-xl rounded-tr-sm bg-teal-800 p-3 text-[15px] leading-relaxed text-white">{t.q}</p>
            <div ref={i===turns.length-1?latestAnswerRef:undefined} className="mr-2 space-y-1.5 break-words rounded-xl rounded-tl-sm bg-teal-50 p-3 text-[15px] leading-relaxed">
              {splitAnswerLinks(t.a).map((part,j)=>part.kind === "text"
                ? <p key={j} className="whitespace-pre-wrap">{part.text}</p>
                : <a key={j} href={part.link.href} target={part.link.href.startsWith("mailto:")?undefined:"_blank"} rel="noopener noreferrer" onClick={()=>{if(part.link.event) trackClick(part.link.event)}} className="flex min-h-[32px] w-fit max-w-full items-center gap-1.5 rounded-md text-sm font-medium text-teal-800 underline decoration-teal-500 underline-offset-2 hover:text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
                  <span>{sw?part.link.sw:part.link.en}</span><ExternalLink aria-hidden="true" className="shrink-0" size={14}/>
                </a>)}
            </div>
          </div>)}
          {handoff && <div role="status" className="rounded-lg border border-teal-200 bg-teal-50/70 p-3 text-sm leading-relaxed text-teal-900"><strong className="mb-1 block text-sm">{handoffCopy.title}</strong>{handoffCopy.body}</div>}
        </div>
        {!handoff && <>
          {mode==="public" && !session.current && <div className="mt-3"><DirectRentTurnstile key={challengeCycle} sitekey={sitekey} sw={sw} onToken={setChallenge}/></div>}
          <div ref={quickActionsRef} className="mt-3">
            <button type="button" aria-expanded={showActions} aria-controls="directrent-ai-quick-questions" onClick={()=>setShowActions(v=>!v)} className="flex min-h-[40px] w-full items-center justify-between rounded-lg border border-teal-200 bg-white px-3 py-2 text-left text-sm font-medium text-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700">
              {sw?"Maswali ya haraka":"Quick questions"} <span aria-hidden="true">{showActions?"−":"+"}</span>
            </button>
            <div id="directrent-ai-quick-questions" hidden={!showActions}>
              {needsChallenge && <p role="status" className="mt-2 text-xs text-teal-800">{sw?"Kamilisha uthibitishaji wa usalama hapo juu ili kuuliza swali.":"Complete the security check above to ask a question."}</p>}
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {QUICK_ACTIONS[lang].map(question => <button key={question} type="button" disabled={busy||remaining<=0||needsChallenge} onClick={()=>{setMessage(question);void send(question, true)}} className="min-h-[44px] rounded-lg border border-teal-200 bg-white px-2 py-2 text-left text-xs text-teal-900 hover:bg-teal-50 disabled:opacity-50">{question}</button>)}
              </div>
            </div>
          </div>
        </>}
        {busy && <p className="mt-3 text-xs text-teal-800" role="status">{sw?"Inasubiri jibu...":"Waiting for reply..."}</p>}
        {error && <p className="mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-800" role="status">{sw?"Huduma haipatikani kwa sasa. Jaribu tena au wasiliana nasi.":"Service unavailable. Try again or contact us."}</p>}
      </div>
      <div className="max-h-[45%] shrink-0 overflow-y-auto overscroll-contain border-t bg-white px-2.5 py-2">
        {!handoff && <>
          {semanticEnabled && <div className="mb-2 rounded-lg border border-teal-200 bg-teal-50/60 px-2 py-1.5">
            <label className="flex cursor-pointer items-start gap-2">
              <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-teal-700" checked={semanticOptIn} disabled={busy} onChange={e=>{setSemanticOptIn(e.target.checked);if (!e.target.checked) resetContext.current=true;}}/>
              <span className="min-w-0">
                <strong className="block text-xs font-semibold text-teal-900">{sw?"Ruhusu AI kuelewa mazungumzo yako (hiari)":"Allow AI to understand your conversation (optional)"}</strong>
                <span className="block text-[11px] leading-snug text-slate-700">{sw?"Weka tiki upate majibu yanayoelewa swali lako na mazungumzo yaliyotangulia. Maswali yaliyokaguliwa na muktadha mfupi hutumwa OpenAI; bila tiki, unapata mwongozo wa kawaida.":"Tick for answers that understand your question and recent conversation. Screened questions and brief context are sent to OpenAI; without consent, standard guidance remains available."}</span>
              </span>
            </label>
            <a className="ml-6 text-[11px] text-teal-800 underline" href="/privacy" target="_blank" rel="noopener noreferrer">{sw?"Faragha":"Privacy"}</a>
          </div>}
          <form onSubmit={submit} className="flex gap-2"><input aria-label={sw?"Swali":"Question"} className="min-w-0 flex-1 rounded-lg border border-slate-300 p-2 text-base focus:border-teal-700 focus:outline-none" disabled={busy||needsChallenge} value={message} maxLength={1000} onChange={e=>setMessage(e.target.value)} placeholder={sw?"Uliza kuhusu DirectRent...":"Ask about DirectRent..."}/><button disabled={busy||!message.trim()||remaining<=0||needsChallenge} className="rounded-lg bg-teal-800 px-3 font-medium text-white disabled:opacity-50">{sw?"Tuma":"Send"}</button></form>
          <p className="my-1.5 text-[11px] leading-snug text-slate-600">{sw?"Usitume taarifa binafsi, OTP au nywila.":"Do not send personal data, OTPs or passwords."} {mode==="public"?(sw?"Majibu yanatumia taarifa za umma.":"Replies use public information."):(sw?"Ni majaribio.":"Preview only.")}</p>
        </>}
        <div className="grid grid-cols-3 gap-1.5">
          <a href={SUPPORT_LINK} aria-label={sw?"Wasiliana na mtoa huduma":"Contact customer support"} className="grid min-h-[40px] place-items-center rounded-lg border border-teal-700 px-1.5 py-1.5 text-center text-xs font-medium text-teal-900 hover:bg-teal-50">{sw?"Msaada":"Support"}</a>
          <a href={CHANNEL_LINK} target="_blank" rel="noopener noreferrer" aria-label={sw?"Jiunge WhatsApp Channel":"Join WhatsApp Channel"} onClick={()=>trackClick("channel_click")} className="grid min-h-[40px] place-items-center rounded-lg border border-green-700 bg-green-50 px-1.5 py-1.5 text-center text-xs font-medium text-green-900 hover:bg-green-100">WhatsApp Channel</a>
          <a onClick={()=>trackClick("download_click")} href={DOWNLOAD_LINK} aria-label={sw?"Pakua DirectRent kwa Android":"Download DirectRent for Android"} className="grid min-h-[40px] place-items-center rounded-lg bg-teal-800 px-1.5 py-1.5 text-center text-xs font-medium text-white hover:bg-teal-900">{sw?"Pakua app":"Download app"}</a>
        </div>
      </div>
    </section> : <button type="button" aria-expanded={false} aria-label={sw?"Fungua DirectRent AI":"Open DirectRent AI"} onClick={toggle} className={"ml-auto flex items-center gap-2.5 rounded-full border border-teal-700 bg-teal-900 p-1.5 pr-4 text-left text-white shadow-lg shadow-teal-900/20 transition-colors hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 "+styles.floatingLauncher}>
      <span aria-hidden="true" className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal-200 via-cyan-100 to-white text-teal-900">
        <Bot size={26} strokeWidth={1.9}/><Sparkles size={12} className="absolute -right-0.5 -top-0.5 rounded-full bg-teal-900 p-px text-cyan-200"/>
      </span>
      <span className="leading-tight"><span className="block text-sm font-semibold">DirectRent AI</span><span className="block text-[11px] text-teal-100">{sw?"Uliza swali":"Ask a question"}</span></span>
      <ChevronUp aria-hidden="true" size={15} className="ml-0.5 text-teal-200"/>
    </button>}
  </aside>;
}
