export default function CareersPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-24 text-white">
      <section className="mx-auto max-w-5xl text-center">
        <p className="inline-flex rounded-full bg-white/10 px-5 py-2 text-sm font-bold">
          Careers
        </p>
        <h1 className="mt-8 text-5xl font-black md:text-7xl">
          Build the future of renting in Tanzania.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300">
          DirectRent is building a trusted PropTech platform for tenants,
          landlords and property operators.
        </p>
        <article className="mx-auto mt-10 max-w-2xl rounded-3xl border border-slate-700 bg-slate-900 p-6 text-left md:p-9" lang="sw">
          <p className="text-sm font-bold uppercase tracking-wider text-green-400">Dar es Salaam</p>
          <h2 className="mt-2 text-3xl font-bold">Kuwa wakala wa DirectRent</h2>
          <p className="mt-4 leading-7 text-slate-200">
            Tembelea nyumba kwa miadi, hakiki taarifa na uwasilishe ripoti.
            Chagua wilaya, kata na muda unaopatikana.
          </p>
          <ol className="mt-5 list-decimal space-y-3 pl-5 leading-6 text-slate-300">
            <li>Ingia kama “Wakala au mwombaji” kwa akaunti yako ya mpangaji au mwenye nyumba yenye barua pepe iliyothibitishwa.</li>
            <li>Kamilisha uhakiki wa utambulisho kwenye app. Usitume nyaraka kwa barua pepe au WhatsApp.</li>
            <li>Ukichaguliwa, soma mafunzo na ujibu maswali matano. Fuatilia uamuzi wa mwisho kwenye portal.</li>
          </ol>
          {process.env.NEXT_PUBLIC_MEDIA_ADMIN_PREVIEW==="true"?<p className="mt-6 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-100">Staging preview: production agent applications are unavailable here.</p>:<a href="https://api.directrent.app/credentials/uwakala" className="mt-6 inline-flex rounded-full bg-blue-600 px-7 py-3 font-bold text-white hover:bg-blue-700">
            Omba uwakala
          </a>}
          <p className="mt-4 text-sm text-slate-300">Huna akaunti? Pakua DirectRent na ujisajili kwenye app kwanza. Usitoe fedha, PIN au OTP kwa mtu yeyote.</p>
        </article>
        <a
          href="mailto:careers@directrent.app"
          className="mt-10 inline-flex rounded-full bg-blue-600 px-10 py-4 font-bold text-white"
        >
          careers@directrent.app
        </a>
      </section>
    </main>
  );
}
