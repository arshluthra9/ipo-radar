import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="radar-interior min-h-[70vh] bg-[#f4f8f5] px-6 py-20 text-[#17231d]">
      <section className="mx-auto flex max-w-3xl flex-col items-start justify-center rounded-3xl border border-[#dce8df] bg-white p-8 shadow-sm sm:p-14">
        <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#08783a]">404 / Page not found</p>
        <h1 className="mt-5 text-5xl font-black tracking-tight sm:text-7xl">Lost your<br /><span className="text-[#16a34a]">bearings?</span></h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-[#64736a]">This page may have moved, the link may be outdated, or the address may be incorrect. Head back to the IPO RADAR research desk.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="rounded-full bg-[#16a34a] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#08783a]">Back to Home</Link>
          <Link href="/explorer" className="rounded-full border border-[#dce8df] px-6 py-3 text-sm font-bold text-[#24583a] transition hover:bg-[#edf5ef]">Explore IPOs</Link>
        </div>
      </section>
    </main>
  );
}
