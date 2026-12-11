
'use client';

import { useState, type FormEvent } from 'react';

type SubscriptionData = {
  id: string;
  company: string;
  qib: string;
  nii: string;
  retail: string;
  employee: string;
  shareholder: string;
  total: string;
  updated: string;
};

const fields = [
  { key: 'qib', label: 'QIB subscription (×)' },
  { key: 'nii', label: 'NII / HNI subscription (×)' },
  { key: 'retail', label: 'Retail subscription (×)' },
  { key: 'employee', label: 'Employee subscription (×)' },
  { key: 'shareholder', label: 'Shareholder subscription (×)' },
] as const;

export default function SubscriptionPage() {
  const [records, setRecords] = useState<SubscriptionData[]>([]);
  const [company, setCompany] = useState('');
  const [qib, setQib] = useState('');
  const [nii, setNii] = useState('');
  const [retail, setRetail] = useState('');
  const [employee, setEmployee] = useState('');
  const [shareholder, setShareholder] = useState('');
  const [updated, setUpdated] = useState('');
  const [error, setError] = useState('');

  const values = [
    { label: 'QIB', value: qib },
    { label: 'NII / HNI', value: nii },
    { label: 'Retail', value: retail },
    { label: 'Employee', value: employee },
    { label: 'Shareholder', value: shareholder },
  ];

  function addRecord(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (!company.trim()) {
      setError('Please enter an IPO company name.');
      return;
    }

    for (const field of values) {
      if (
        field.value.trim() !== '' &&
        (!Number.isFinite(Number(field.value)) ||
          Number(field.value) < 0)
      ) {
        setError(`Enter a valid non-negative value for ${field.label}.`);
        return;
      }
    }

    const total = values.reduce(
      (sum, field) =>
        sum + (field.value.trim() === '' ? 0 : Number(field.value)),
      0
    );

    const newRecord: SubscriptionData = {
      id: crypto.randomUUID(),
      company: company.trim(),
      qib,
      nii,
      retail,
      employee,
      shareholder,
      total: total.toFixed(2),
      updated: updated.trim(),
    };

    setRecords((current) => [...current, newRecord]);

    setCompany('');
    setQib('');
    setNii('');
    setRetail('');
    setEmployee('');
    setShareholder('');
    setUpdated('');
  }

  function removeRecord(id: string) {
    setRecords((current) => current.filter((record) => record.id !== id));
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

            <h2 className="mb-6 text-xl font-bold">
              Add subscription data
            </h2>

            <form onSubmit={addRecord} className="space-y-4">
              <div>
                <label
                  htmlFor="ipo-company"
                  className="mb-2 block text-sm font-semibold"
                >
                  IPO company
                </label>

                <input
                  id="ipo-company"
                  type="text"
                  required
                  maxLength={100}
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Company name"
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                />
              </div>

              {fields.map((field) => {
                const value =
                  field.key === 'qib'
                    ? qib
                    : field.key === 'nii'
                      ? nii
                      : field.key === 'retail'
                        ? retail
                        : field.key === 'employee'
                          ? employee
                          : shareholder;

                const setter =
                  field.key === 'qib'
                    ? setQib
                    : field.key === 'nii'
                      ? setNii
                      : field.key === 'retail'
                        ? setRetail
                        : field.key === 'employee'
                          ? setEmployee
                          : setShareholder;

                return (
                  <div key={field.key}>
                    <label
                      htmlFor={`subscription-${field.key}`}
                      className="mb-2 block text-sm font-semibold"
                    >
                      {field.label}
                    </label>

                    <input
                      id={`subscription-${field.key}`}
                      type="number"
                      min="0"
                      step="0.01"
                      value={value}
                      onChange={(e) => setter(e.target.value)}
                      placeholder="Enter value"
                      className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                    />
                  </div>
                );
              })}

              <div>
                <label
                  htmlFor="subscription-updated"
                  className="mb-2 block text-sm font-semibold"
                >
                  Last updated
                </label>

                <input
                  id="subscription-updated"
                  type="text"
                  maxLength={80}
                  value={updated}
                  onChange={(e) => setUpdated(e.target.value)}
                  placeholder="e.g. Day 2, 3:30 PM"
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full bg-[#28734d] px-5 py-3 font-bold text-white transition hover:bg-[#205d3e]"
              >
                + Add record
              </button>
            </form>
          </section>

          <section className="min-w-0 border border-[#deded4] bg-white p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
                  IPO demand
                </p>

                <h2 className="mt-2 text-2xl font-bold">
                  Subscription records
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-sm text-[#686b62]">
                  {records.length} records
                </span>

                {records.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRecords([])}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>
            </div>

            {records.length === 0 ? (
              <div className="border border-dashed border-[#c9c9bd] px-5 py-16 text-center">
                <p className="text-lg font-bold">
                  No subscription records
                </p>

                <p className="mt-2 text-sm text-[#686b62]">
                  Verified data will appear here once connected.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <caption className="sr-only">
                    Manually entered IPO subscription records
                  </caption>

                  <thead>
                    <tr className="border-b border-[#deded4] text-xs uppercase text-[#686b62]">
                      <th scope="col" className="py-3 pr-4">IPO</th>
                      <th scope="col" className="py-3 pr-4">QIB</th>
                      <th scope="col" className="py-3 pr-4">NII</th>
                      <th scope="col" className="py-3 pr-4">Retail</th>
                      <th scope="col" className="py-3 pr-4">Employee</th>
                      <th scope="col" className="py-3 pr-4">Shareholder</th>
                      <th scope="col" className="py-3 pr-4">Category sum</th>
                      <th scope="col" className="py-3 pr-4">Updated</th>
                      <th scope="col" className="py-3">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {records.map((record) => (
                      <tr
                        key={record.id}
                        className="border-b border-[#eeeDE5]"
                      >
                        <th
                          scope="row"
                          className="py-4 pr-4 text-left font-bold"
                        >
                          {record.company}
                        </th>

                        <td className="py-4 pr-4">{record.qib || '—'}</td>
                        <td className="py-4 pr-4">{record.nii || '—'}</td>
                        <td className="py-4 pr-4">{record.retail || '—'}</td>
                        <td className="py-4 pr-4">{record.employee || '—'}</td>
                        <td className="py-4 pr-4">{record.shareholder || '—'}</td>
                        <td className="py-4 pr-4 font-bold">
                          {record.total}×
                        </td>
                        <td className="py-4 pr-4">{record.updated || '—'}</td>

                        <td className="py-4">
                          <button
                            type="button"
                            onClick={() => removeRecord(record.id)}
                            aria-label={`Remove ${record.company}`}
                            className="text-xs font-semibold text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        </td>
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
