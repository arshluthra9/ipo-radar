'use client';

import { useState } from 'react';

type SubscriptionData = {
  company: string;
  qib: string;
  nii: string;
  retail: string;
  employee: string;
  shareholder: string;
  total: string;
  updated: string;
};

export default function SubscriptionPage() {
  const [records, setRecords] = useState<SubscriptionData[]>([]);
  const [company, setCompany] = useState('');
  const [qib, setQib] = useState('');
  const [nii, setNii] = useState('');
  const [retail, setRetail] = useState('');
  const [employee, setEmployee] = useState('');
  const [shareholder, setShareholder] = useState('');
  const [updated, setUpdated] = useState('');

  function addRecord(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!company.trim()) return;

    const values = [qib, nii, retail, employee, shareholder];

    if (values.some((value) => value !== '' && Number(value) < 0)) return;

    const total = values.reduce(
      (sum, value) => sum + (value === '' ? 0 : Number(value)),
      0
    );

    setRecords([
      ...records,
      {
        company: company.trim(),
        qib,
        nii,
        retail,
        employee,
        shareholder,
        total: total.toFixed(2),
        updated,
      },
    ]);

    setCompany('');
    setQib('');
    setNii('');
    setRetail('');
    setEmployee('');
    setShareholder('');
    setUpdated('');
  }

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-6 py-12 text-[#20251f]">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 border-b border-[#deded4] pb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
            Primary market activity
          </p>
          <h1 className="text-4xl font-black tracking-tight md:text-5xl">
            IPO Subscription
          </h1>
          <p className="mt-3 max-w-2xl text-[#686b62]">
            Examine demand across investor categories and understand how
            subscription activity develops during an IPO.
          </p>
        </div>

        <section className="mb-8 border border-[#deded4] bg-white p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
                Subscription dashboard
              </p>
              <h2 className="mt-2 text-2xl font-bold">
                Investor category demand
              </h2>
              <p className="mt-2 text-sm text-[#686b62]">
                Figures are expressed in times subscribed, not percentages.
              </p>
            </div>
            <span className="border border-[#deded4] px-3 py-2 text-xs font-semibold text-[#686b62]">
              DATA ENTRY / DEMO
            </span>
          </div>
        </section>

        <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
          <section className="border border-[#deded4] bg-white p-6">
            <p className="mb-2 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              Data management
            </p>
            <h2 className="mb-6 text-xl font-bold">Add subscription data</h2>

            <form onSubmit={addRecord} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  IPO company
                </label>
                <input
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Company name"
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                />
              </div>

              {[
                { label: 'QIB subscription (×)', value: qib, setter: setQib },
                {
                  label: 'NII / HNI subscription (×)',
                  value: nii,
                  setter: setNii,
                },
                {
                  label: 'Retail subscription (×)',
                  value: retail,
                  setter: setRetail,
                },
                {
                  label: 'Employee subscription (×)',
                  value: employee,
                  setter: setEmployee,
                },
                {
                  label: 'Shareholder subscription (×)',
                  value: shareholder,
                  setter: setShareholder,
                },
              ].map((field) => (
                <div key={field.label}>
                  <label className="mb-2 block text-sm font-semibold">
                    {field.label}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={field.value}
                    onChange={(e) => field.setter(e.target.value)}
                    placeholder="Enter value"
                    className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                  />
                </div>
              ))}

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Last updated
                </label>
                <input
                  value={updated}
                  onChange={(e) => setUpdated(e.target.value)}
                  placeholder="e.g. Day 2, 3:30 PM"
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#28734d] px-5 py-3 font-bold text-white transition hover:bg-[#205d3e]"
              >
                + Add record
              </button>
            </form>
          </section>

          <section className="border border-[#deded4] bg-white p-6">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
                  IPO demand
                </p>
                <h2 className="mt-2 text-2xl font-bold">
                  Subscription records
                </h2>
              </div>
              <span className="text-sm text-[#686b62]">
                {records.length} records
              </span>
            </div>

            {records.length === 0 ? (
              <div className="border border-dashed border-[#c9c9bd] px-5 py-16 text-center">
                <p className="text-lg font-bold">No subscription records</p>
                <p className="mt-2 text-sm text-[#686b62]">
                  Verified data will appear here once connected.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#deded4] text-xs uppercase text-[#686b62]">
                      <th className="py-3 pr-4">IPO</th>
                      <th className="py-3 pr-4">QIB</th>
                      <th className="py-3 pr-4">NII</th>
                      <th className="py-3 pr-4">Retail</th>
                      <th className="py-3 pr-4">Employee</th>
                      <th className="py-3 pr-4">Shareholder</th>
                      <th className="py-3 pr-4">Category sum</th>
                      <th className="py-3">Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record, index) => (
                      <tr
                        key={`${record.company}-${index}`}
                        className="border-b border-[#eeeDE5]"
                      >
                        <td className="py-4 pr-4 font-bold">
                          {record.company}
                        </td>
                        <td className="py-4 pr-4">{record.qib || '—'}</td>
                        <td className="py-4 pr-4">{record.nii || '—'}</td>
                        <td className="py-4 pr-4">{record.retail || '—'}</td>
                        <td className="py-4 pr-4">{record.employee || '—'}</td>
                        <td className="py-4 pr-4">
                          {record.shareholder || '—'}
                        </td>
                        <td className="py-4 pr-4 font-bold">{record.total}×</td>
                        <td className="py-4">{record.updated || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="mt-8 border-l-2 border-[#28734d] bg-[#eeeee7] p-5">
          <p className="text-sm font-bold">Important data note</p>
          <p className="mt-2 text-sm leading-6 text-[#686b62]">
            The category sum above is only the arithmetic sum of the entered
            figures. It is not the official overall IPO subscription ratio.
            Official overall subscription is calculated using category-wise
            shares offered and bids received. Live exchange or registrar data
            has not been connected yet.
          </p>
        </div>

        <p className="mt-8 text-xs leading-6 text-[#77796f]">
          Records are currently temporary and reset on refresh. Database
          storage, verified data sources and day-wise history will be added
          later.
        </p>
      </div>
    </main>
  );
}
