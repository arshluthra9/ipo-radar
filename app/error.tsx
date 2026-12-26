'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('IPO RADAR page error:', error);
  }, [error]);

  return (
    <main className="radar-interior min-h-[70vh] bg-[#f4f8f5] px-6 py-20 text-[#17231d]">
      <section className="mx-auto flex max-w-3xl flex-col items-start justify-center rounded-3xl border border-[#dce8df] bg-white p-8 shadow-sm sm:p-14">
        <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#a35a28]">Something went wrong</p>
        <h1 className="mt-5 text-4xl font-black tracking-tight sm:text-6xl">Let’s get you<br /><span className="text-[#16a34a]">back on track.</span></h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-[#64736a]">This page could not finish loading. You can try again, or return to the IPO RADAR home page.</p>
        {error.digest && <p className="mt-4 text-xs text-[#89958d]">Reference: {error.digest}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={() => reset()} className="rounded-full bg-[#16a34a] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#08783a]">Try again</button>
          <Link href="/" className="rounded-full border border-[#dce8df] px-6 py-3 text-sm font-bold text-[#24583a] transition hover:bg-[#edf5ef]">Back to Home</Link>
        </div>
      </section>
    </main>
  );
}
