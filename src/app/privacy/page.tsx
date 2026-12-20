export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-white px-6 py-24 text-slate-950">
      <section className="mx-auto max-w-4xl">
        <h1 className="text-5xl font-black">Privacy Policy</h1>
        <p className="mt-6 text-slate-600">
          DirectRent protects user privacy by collecting only information required
          to support verified rental discovery, landlord communication, viewing
          requests, tenant onboarding and fraud prevention.
        </p>

        <div className="mt-10 space-y-8 text-slate-700">
          <div>
            <h2 className="text-2xl font-black text-slate-950">Information We Collect</h2>
            <p className="mt-3">We may collect name, phone number, email, role, property details, verification documents, viewing requests and app usage data.</p>
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-950">How We Use Data</h2>
            <p className="mt-3">We use data to verify listings, improve safety, connect tenants with landlords, manage requests and improve the DirectRent platform.</p>
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-950">Website feedback, comments and statistics</h2>
            <p className="mt-3">Website feedback is private to authorized administrators. Property comments are reviewed before they become public. Please do not include contact details or exact addresses in comments. We count searches by a fixed neighbourhood category, no-result searches, property views and download or store clicks. Analytics events do not contain raw search text, contact details or precise locations. Clicks do not confirm app installs. Short-lived, hashed network identifiers help limit spam and are separate from usage counts.</p>
          </div>
          {process.env.NEXT_PUBLIC_AI_PUBLIC_ENABLED === "true" && <div>
            <h2 className="text-2xl font-black text-slate-950">DirectRent AI assistant</h2>
            <p className="mt-3">Do not submit personal details, passwords or payment information in the assistant. Visitor questions are processed by DirectRent using approved public information. By default, visitor messages are not sent to the AI model. If you explicitly opt in to conversational understanding, eligible typed questions and up to two preceding screened, consented turns may be sent to OpenAI to generate a tailored public-service answer. Quick questions may use standard answers without invoking the model. Context can be held temporarily in server memory for the short assistant session, is not stored in the session database, and is discarded on session closure, expiry or a subsequent request after withdrawal/reset. A restart may clear context. Screening reduces but cannot eliminate the risk of personal information being included; please do not submit private details. No session identifier or company database is sent to OpenAI. AI answers can be inaccurate, so check the official app or support for uncertain information. The API is requested not to store application state; OpenAI may retain content for abuse monitoring under its <a className="underline" href="https://developers.openai.com/api/docs/guides/your-data">API data controls</a>. You can use local guidance without opting in. The assistant session store contains short-lived hashed session and verification identifiers and aggregate usage counts, not chat transcripts. Verified-session download and WhatsApp Channel link clicks are counted once per event type and do not confirm installations or channel follows. Cloudflare Turnstile provides abuse protection; see the <a className="underline" href="https://www.cloudflare.com/privacypolicy/">Cloudflare privacy policy</a>. For assistance beyond public information, contact customer support.</p>
          </div>}
          <div>
            <h2 className="text-2xl font-black text-slate-950">Contact</h2>
            <p className="mt-3">For privacy requests, contact support@directrent.app.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
