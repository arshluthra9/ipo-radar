'use client';

import { useState } from 'react';

export default function AllotmentPage() {
  const [company, setCompany] = useState('');
  const [application, setApplication] = useState('');
  const [pan, setPan] = useState('');
  const [status, setStatus] = useState(false);

  function checkApplication() {
    setStatus(true);
  }

  return (
    <main className="min-h-screen bg-[#f7f6f1] text-[#20251f]">
      <section className="mx-auto max-w-7xl px-6 py-16 sm:py-20">
        <p className="text-xs font-bold uppercase tracking-[2.5px] text-[#28734d]">
          Investor tools / Allotment
        </p>

        <h1 className="mt-5 text-4xl font-semibold tracking-[-1.8px] sm:text-6xl">
          IPO Allotment
          <br />
          <span className="font-serif font-normal italic text-[#28734d]">
            Check your application.
          </span>
        </h1>

        <p className="mt-6 max-w-xl text-base leading-7 text-[#686b62]">
          Organise your IPO application details and find the official registrar
          or exchange website to check your allotment status.
        </p>

        <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_0.8fr]">
          <div className="border border-[#deded4] p-7 sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              Application details
            </p>

            <div className="mt-8 space-y-6">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#686b62]">
                  IPO / Company name
                </label>
                <input
                  value={company}
                  onChange={(e) => {
                    setCompany(e.target.value);
                    setStatus(false);
                  }}
                  placeholder="Enter IPO name"
                  className="mt-2 w-full border border-[#d0d0c5] bg-transparent px-4 py-3 text-sm outline-none focus:border-[#28734d]"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#686b62]">
                  Application number
                </label>
                <input
                  value={application}
                  onChange={(e) => {
                    setApplication(e.target.value);
                    setStatus(false);
                  }}
                  placeholder="Enter application number"
                  className="mt-2 w-full border border-[#d0d0c5] bg-transparent px-4 py-3 text-sm outline-none focus:border-[#28734d]"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#686b62]">
                  PAN number
                </label>
                <input
                  value={pan}
                  onChange={(e) => {
                    setPan(e.target.value.toUpperCase());
                    setStatus(false);
                  }}
                  placeholder="Enter PAN"
                  maxLength={10}
                  className="mt-2 w-full border border-[#d0d0c5] bg-transparent px-4 py-3 text-sm uppercase outline-none focus:border-[#28734d]"
                />
                <p className="mt-2 text-xs text-[#77796f]">
                  Your PAN is used only as an input here. It is not sent to a
                  registrar or stored by this page.
                </p>
              </div>

              <button
                onClick={checkApplication}
                disabled={!company.trim() || !application.trim() || !pan.trim()}
                className="w-full bg-[#28734d] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#1d593a] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Prepare allotment check ↗
              </button>
            </div>

            {status && (
              <div className="mt-6 border border-[#d0d0c5] bg-[#eeede6] p-5">
                <p className="font-semibold">Details ready</p>
                <p className="mt-2 text-sm leading-6 text-[#686b62]">
                  Your application details have been entered. This demo does not
                  connect to registrar databases, so it cannot confirm
                  allotment. Use the official registrar or exchange website for
                  the actual result.
                </p>
              </div>
            )}
          </div>

          <aside className="h-fit bg-[#eeede6] p-7 sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              How to check
            </p>
            <h2 className="mt-4 text-2xl font-semibold">
              Verify through official sources.
            </h2>

            <div className="mt-8 space-y-6">
              {[
                [
                  '01',
                  'Find the registrar',
                  'Identify the official registrar for your IPO.',
                ],
                [
                  '02',
                  'Enter your details',
                  'Use the application number or PAN on its official portal.',
                ],
                [
                  '03',
                  'View the result',
                  'Check the allotment status published by the registrar.',
                ],
              ].map(([number, title, description]) => (
                <div
                  key={number}
                  className="flex gap-4 border-t border-[#d4d4c9] pt-5"
                >
                  <span className="text-xs font-bold text-[#28734d]">
                    {number}
                  </span>
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-[#77796f]">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>

        <p className="mt-10 border-t border-[#deded4] pt-6 text-xs leading-6 text-[#77796f]">
          IPO RADAR does not currently retrieve allotment results. Never share
          your PAN or application details with unofficial websites.
        </p>
      </section>
    </main>
  );
}
