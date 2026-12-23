import LowerHomepage from "@/components/LowerHomepage";
import Header from "@/components/Header";
import RentalCatalog from "@/components/RentalCatalog";

export default function Home() {
  return (
    <main id="home" className="overflow-hidden bg-white">
      <Header />
      <section className="bg-slate-950 text-white">
        <div className="container-px mx-auto max-w-7xl py-6 sm:py-10">
          <p className="text-sm font-bold uppercase tracking-widest text-emerald-300">Verified rentals in Tanzania</p>
          <h1 className="mt-4 max-w-3xl text-3xl font-black tracking-tight sm:text-6xl">Find a place to call home.</h1>
          <p className="mt-3 max-w-xl text-base text-slate-300 sm:text-lg">Browse available homes by neighbourhood and monthly budget. Connect with landlords through DirectRent.</p>
          <a href="#properties" className="mt-4 inline-block rounded-xl bg-emerald-300 px-5 py-3 font-bold text-slate-950">Find a home</a>
        </div>
      </section>
      <RentalCatalog />
      <LowerHomepage />
    </main>
  );
}
