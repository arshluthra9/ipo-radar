
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type IPO = {
  id: string;
  company_name: string;
  slug: string | null;
  symbol: string | null;
  market: string;
  exchange: string | null;
  ipo_type: string | null;
  status: string;
  price_band: string | null;
  issue_size: number | null;
  lot_size: number | null;
  open_date: string | null;
  close_date: string | null;
  allotment_date: string | null;
  listing_date: string | null;
  description: string | null;
};

type GMP = {
  id: string;
  ipo_id: string | null;
  gmp_value: number | null;
  source: string | null;
  recorded_at: string | null;
};

type IPOForm = {
  company_name: string;
  slug: string;
  symbol: string;
  market: string;
  exchange: string;
  ipo_type: string;
  status: string;
  price_band: string;
  issue_size: string;
  lot_size: string;
  open_date: string;
  close_date: string;
  allotment_date: string;
  listing_date: string;
  description: string;
};

const emptyIPO: IPOForm = {
  company_name: '',
  slug: '',
  symbol: '',
  market: 'India',
  exchange: '',
  ipo_type: 'Mainboard',
  status: 'upcoming',
  price_band: '',
  issue_size: '',
  lot_size: '',
  open_date: '',
  close_date: '',
  allotment_date: '',
  listing_date: '',
  description: '',
};

function localDateTime(value?: string | null) {
  const date = value ? new Date(value) : new Date();
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function formatDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}

const inputClass =
  'w-full rounded-lg border border-[#deded5] bg-white px-3 py-2.5 text-sm text-[#20251f] outline-none focus:border-[#28734d]';

const buttonClass =
  'rounded-lg bg-[#28734d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#205c3d] disabled:cursor-not-allowed disabled:opacity-50';

const secondaryButton =
  'rounded-lg border border-[#deded5] px-4 py-2.5 text-sm font-semibold text-[#20251f] transition hover:bg-[#eeeee7]';

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('Overview');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [ipos, setIpos] = useState<IPO[]>([]);
  const [gmps, setGmps] = useState<GMP[]>([]);

  const [ipoFormOpen, setIpoFormOpen] = useState(false);
  const [editingIPO, setEditingIPO] = useState<string | null>(null);
  const [ipoForm, setIpoForm] = useState<IPOForm>(emptyIPO);
  const [ipoSearch, setIpoSearch] = useState('');
  const [ipoFilter, setIpoFilter] = useState('all');

  const [gmpFormOpen, setGmpFormOpen] = useState(false);
  const [editingGMP, setEditingGMP] = useState<string | null>(null);
  const [gmpForm, setGmpForm] = useState({
    ipo_id: '',
    gmp_value: '',
    source: '',
    recorded_at: localDateTime(),
  });

  async function loadData() {
    setLoading(true);
    setError('');

    const [ipoResult, gmpResult] = await Promise.all([
      supabase.from('ipos').select('*').order('created_at', { ascending: false }),
      supabase.from('ipo_gmp').select('*').order('recorded_at', { ascending: false }),
    ]);

    if (ipoResult.error) {
      setError('Could not load IPO records: ' + ipoResult.error.message);
      setLoading(false);
      return;
    }

    if (gmpResult.error) {
      setError('Could not load GMP records: ' + gmpResult.error.message);
      setLoading(false);
      return;
    }

    setIpos((ipoResult.data || []) as IPO[]);
    setGmps((gmpResult.data || []) as GMP[]);
    setLoading(false);
  }

  useEffect(() => {
    async function verifyAdmin() {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        window.location.replace('/login');
        return;
      }

      const { data: admin, error: adminError } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', authData.user.id)
        .maybeSingle();

      if (adminError || !admin) {
        window.location.replace('/dashboard');
        return;
      }

      await loadData();
    }

    verifyAdmin();
  }, []);

  function startNewIPO() {
    setEditingIPO(null);
    setIpoForm(emptyIPO);
    setIpoFormOpen(true);
    setError('');
    setSuccess('');
  }

  function startEditIPO(ipo: IPO) {
    setEditingIPO(ipo.id);
    setIpoForm({
      company_name: ipo.company_name || '',
      slug: ipo.slug || '',
      symbol: ipo.symbol || '',
      market: ipo.market || 'India',
      exchange: ipo.exchange || '',
      ipo_type: ipo.ipo_type || '',
      status: ipo.status || 'upcoming',
      price_band: ipo.price_band || '',
      issue_size: ipo.issue_size?.toString() || '',
      lot_size: ipo.lot_size?.toString() || '',
      open_date: ipo.open_date || '',
      close_date: ipo.close_date || '',
      allotment_date: ipo.allotment_date || '',
      listing_date: ipo.listing_date || '',
      description: ipo.description || '',
    });
    setIpoFormOpen(true);
    setError('');
    setSuccess('');
  }

  async function saveIPO(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    const payload = {
      company_name: ipoForm.company_name.trim(),
      slug: ipoForm.slug.trim() || null,
      symbol: ipoForm.symbol.trim() || null,
      market: ipoForm.market,
      exchange: ipoForm.exchange.trim() || null,
      ipo_type: ipoForm.ipo_type || null,
      status: ipoForm.status,
      price_band: ipoForm.price_band.trim() || null,
      issue_size: ipoForm.issue_size ? Number(ipoForm.issue_size) : null,
      lot_size: ipoForm.lot_size ? Number(ipoForm.lot_size) : null,
      open_date: ipoForm.open_date || null,
      close_date: ipoForm.close_date || null,
      allotment_date: ipoForm.allotment_date || null,
      listing_date: ipoForm.listing_date || null,
      description: ipoForm.description.trim() || null,
      updated_at: new Date().toISOString(),
    };

    const result = editingIPO
      ? await supabase.from('ipos').update(payload).eq('id', editingIPO)
      : await supabase.from('ipos').insert(payload);

    if (result.error) {
      setError('Could not save IPO: ' + result.error.message);
    } else {
      setSuccess(editingIPO ? 'IPO updated successfully.' : 'IPO added successfully.');
      setIpoFormOpen(false);
      setEditingIPO(null);
      await loadData();
    }

    setSaving(false);
  }

  async function deleteIPO(id: string) {
    if (!window.confirm('Delete this IPO? Related GMP records may also be deleted if the database relationship uses CASCADE.')) {
      return;
    }

    setError('');
    setSuccess('');

    const { error } = await supabase.from('ipos').delete().eq('id', id);

    if (error) {
      setError('Could not delete IPO: ' + error.message);
    } else {
      setSuccess('IPO deleted.');
      await loadData();
    }
  }

  function startNewGMP() {
    setEditingGMP(null);
    setGmpForm({
      ipo_id: ipos[0]?.id || '',
      gmp_value: '',
      source: '',
      recorded_at: localDateTime(),
    });
    setGmpFormOpen(true);
    setError('');
    setSuccess('');
  }

  function startEditGMP(gmp: GMP) {
    setEditingGMP(gmp.id);
    setGmpForm({
      ipo_id: gmp.ipo_id || '',
      gmp_value: gmp.gmp_value?.toString() || '',
      source: gmp.source || '',
      recorded_at: localDateTime(gmp.recorded_at),
    });
    setGmpFormOpen(true);
    setError('');
    setSuccess('');
  }

  async function saveGMP(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!gmpForm.ipo_id) {
      setError('Please select an IPO.');
      return;
    }

    if (gmpForm.gmp_value.trim() === '' || !Number.isFinite(Number(gmpForm.gmp_value))) {
      setError('Please enter a valid GMP value.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    const payload = {
      ipo_id: gmpForm.ipo_id,
      gmp_value: Number(gmpForm.gmp_value),
      source: gmpForm.source.trim() || null,
      recorded_at: gmpForm.recorded_at
        ? new Date(gmpForm.recorded_at).toISOString()
        : new Date().toISOString(),
    };

    const result = editingGMP
      ? await supabase.from('ipo_gmp').update(payload).eq('id', editingGMP)
      : await supabase.from('ipo_gmp').insert(payload);

    if (result.error) {
      setError('Could not save GMP record: ' + result.error.message);
    } else {
      setSuccess(editingGMP ? 'GMP record updated.' : 'GMP record added.');
      setGmpFormOpen(false);
      setEditingGMP(null);
      await loadData();
    }

    setSaving(false);
  }

  async function deleteGMP(id: string) {
    if (!window.confirm('Delete this GMP record?')) return;

    setError('');
    setSuccess('');

    const { error } = await supabase.from('ipo_gmp').delete().eq('id', id);

    if (error) {
      setError('Could not delete GMP record: ' + error.message);
    } else {
      setSuccess('GMP record deleted.');
      await loadData();
    }
  }

  const filteredIPOs = ipos.filter((ipo) => {
    const matchesSearch = ipo.company_name
      .toLowerCase()
      .includes(ipoSearch.toLowerCase());

    const matchesStatus =
      ipoFilter === 'all' || ipo.status === ipoFilter;

    return matchesSearch && matchesStatus;
  });

  function getIPOName(id: string | null) {
    return ipos.find((ipo) => ipo.id === id)?.company_name || 'Unlinked IPO';
  }

  const upcomingCount = ipos.filter(
    (ipo) => ipo.status === 'upcoming'
  ).length;

  const openCount = ipos.filter(
    (ipo) => ipo.status === 'open'
  ).length;

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-4 py-8 text-[#20251f] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
              IPO RADAR / CONTROL ROOM
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Admin Dashboard
            </h1>
            <p className="mt-2 text-sm text-[#73766e]">
              Manage IPO listings and grey market premium records.
            </p>
          </div>

          <button onClick={loadData} className={secondaryButton}>
            Refresh data
          </button>
        </div>

        <div className="mb-6 flex flex-wrap gap-2 border-b border-[#deded5] pb-4">
          {['Overview', 'IPO Listings', 'GMP Management'].map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setError('');
                setSuccess('');
              }}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                activeTab === tab
                  ? 'bg-[#28734d] text-white'
                  : 'text-[#62665e] hover:bg-[#eaeae2]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            {success}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-[#e4e3da] bg-white p-10 text-center text-sm text-[#73766e]">
            Loading admin data...
          </div>
        ) : (
          <>
            {activeTab === 'Overview' && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: 'Total IPOs', value: ipos.length },
                    { label: 'Upcoming IPOs', value: upcomingCount },
                    { label: 'Open IPOs', value: openCount },
                    { label: 'GMP Records', value: gmps.length },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-[#e4e3da] bg-white p-6"
                    >
                      <p className="text-sm text-[#73766e]">{item.label}</p>
                      <p className="mt-3 text-3xl font-bold tabular-nums">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 grid gap-5 lg:grid-cols-2">
                  <section className="rounded-xl border border-[#e4e3da] bg-white p-6">
                    <h2 className="text-lg font-bold">IPO Listings</h2>
                    <p className="mt-1 text-sm text-[#73766e]">
                      Add and maintain company IPO information.
                    </p>
                    <button
                      onClick={() => {
                        setActiveTab('IPO Listings');
                        startNewIPO();
                      }}
                      className={`${buttonClass} mt-5`}
                    >
                      Add New IPO
                    </button>
                  </section>

                  <section className="rounded-xl border border-[#e4e3da] bg-white p-6">
                    <h2 className="text-lg font-bold">GMP Management</h2>
                    <p className="mt-1 text-sm text-[#73766e]">
                      Record and update grey market premium data.
                    </p>
                    <button
                      onClick={() => {
                        setActiveTab('GMP Management');
                        startNewGMP();
                      }}
                      disabled={ipos.length === 0}
                      className={`${buttonClass} mt-5`}
                    >
                      Add GMP Record
                    </button>
                  </section>
                </div>

                <p className="mt-5 text-xs leading-5 text-[#85877f]">
                  GMP and IPO information entered here is manually managed.
                  These records are not automatically verified or updated by
                  a live market feed.
                </p>
              </>
            )}

            {activeTab === 'IPO Listings' && (
              <section className="rounded-xl border border-[#e4e3da] bg-white p-5 sm:p-6">
                <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-xl font-bold">IPO Listings</h2>
                    <p className="mt-1 text-sm text-[#73766e]">
                      {ipos.length} IPO records in the database
                    </p>
                  </div>
                  <button onClick={startNewIPO} className={buttonClass}>
                    + Add New IPO
                  </button>
                </div>

                {ipoFormOpen && (
                  <form
                    onSubmit={saveIPO}
                    className="mb-7 rounded-xl border border-[#deded5] bg-[#fafaf7] p-5"
                  >
                    <h3 className="mb-4 text-lg font-bold">
                      {editingIPO ? 'Edit IPO' : 'Add New IPO'}
                    </h3>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {[
                        ['company_name', 'Company Name'],
                        ['slug', 'URL Slug'],
                        ['symbol', 'Symbol'],
                        ['market', 'Market'],
                        ['exchange', 'Exchange'],
                        ['ipo_type', 'IPO Type'],
                        ['price_band', 'Price Band'],
                        ['issue_size', 'Issue Size'],
                        ['lot_size', 'Lot Size'],
                      ].map(([key, label]) => (
                        <label key={key} className="text-sm font-medium">
                          {label}
                          <input
                            className={`${inputClass} mt-1`}
                            required={key === 'company_name' || key === 'market'}
                            type="text"
                            value={ipoForm[key as keyof IPOForm]}
                            onChange={(e) =>
                              setIpoForm((prev) => ({
                                ...prev,
                                [key]: e.target.value,
                              }))
                            }
                          />
                        </label>
                      ))}

                      <label className="text-sm font-medium">
                        Status
                        <select
                          className={`${inputClass} mt-1`}
                          value={ipoForm.status}
                          onChange={(e) =>
                            setIpoForm((prev) => ({
                              ...prev,
                              status: e.target.value,
                            }))
                          }
                        >
                          <option value="upcoming">Upcoming</option>
                          <option value="open">Open</option>
                          <option value="closed">Closed</option>
                          <option value="listed">Listed</option>
                          <option value="withdrawn">Withdrawn</option>
                        </select>
                      </label>

                      {[
                        ['open_date', 'Open Date'],
                        ['close_date', 'Close Date'],
                        ['allotment_date', 'Allotment Date'],
                        ['listing_date', 'Listing Date'],
                      ].map(([key, label]) => (
                        <label key={key} className="text-sm font-medium">
                          {label}
                          <input
                            className={`${inputClass} mt-1`}
                            type="date"
                            value={ipoForm[key as keyof IPOForm]}
                            onChange={(e) =>
                              setIpoForm((prev) => ({
                                ...prev,
                                [key]: e.target.value,
                              }))
                            }
                          />
                        </label>
                      ))}

                      <label className="text-sm font-medium sm:col-span-2 lg:col-span-3">
                        Description
                        <textarea
                          className={`${inputClass} mt-1`}
                          rows={3}
                          value={ipoForm.description}
                          onChange={(e) =>
                            setIpoForm((prev) => ({
                              ...prev,
                              description: e.target.value,
                            }))
                          }
                        />
                      </label>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-3">
                      <button disabled={saving} className={buttonClass}>
                        {saving ? 'Saving...' : 'Save IPO'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIpoFormOpen(false)}
                        className={secondaryButton}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="mb-4 flex flex-col gap-3 sm:flex-row">
                  <input
                    className={inputClass}
                    placeholder="Search company name..."
                    value={ipoSearch}
                    onChange={(e) => setIpoSearch(e.target.value)}
                  />
                  <select
                    className={`${inputClass} sm:max-w-48`}
                    value={ipoFilter}
                    onChange={(e) => setIpoFilter(e.target.value)}
                  >
                    <option value="all">All statuses</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                    <option value="listed">Listed</option>
                    <option value="withdrawn">Withdrawn</option>
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="border-b border-[#e4e3da] text-xs uppercase tracking-wider text-[#73766e]">
                      <tr>
                        <th className="py-3 pr-4">Company</th>
                        <th className="py-3 pr-4">Market</th>
                        <th className="py-3 pr-4">Price Band</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 pr-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredIPOs.map((ipo) => (
                        <tr key={ipo.id} className="border-b border-[#efeee8]">
                          <td className="py-4 pr-4 font-semibold">
                            {ipo.company_name}
                          </td>
                          <td className="py-4 pr-4">{ipo.market}</td>
                          <td className="py-4 pr-4">{ipo.price_band || '—'}</td>
                          <td className="py-4 pr-4 capitalize">{ipo.status}</td>
                          <td className="py-4 pr-4">
                            <div className="flex gap-2">
                              <button
                                onClick={() => startEditIPO(ipo)}
                                className="font-semibold text-[#28734d]"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteIPO(ipo.id)}
                                className="font-semibold text-red-600"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {filteredIPOs.length === 0 && (
                    <p className="py-8 text-center text-sm text-[#73766e]">
                      No IPO records found.
                    </p>
                  )}
                </div>
              </section>
            )}

            {activeTab === 'GMP Management' && (
              <section className="rounded-xl border border-[#e4e3da] bg-white p-5 sm:p-6">
                <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-xl font-bold">GMP Management</h2>
                    <p className="mt-1 text-sm text-[#73766e]">
                      {gmps.length} GMP records in the database
                    </p>
                  </div>
                  <button
                    onClick={startNewGMP}
                    disabled={ipos.length === 0}
                    className={buttonClass}
                  >
                    + Add GMP Record
                  </button>
                </div>

                {ipos.length === 0 && (
                  <p className="mb-5 rounded-lg bg-[#f7f6f1] p-4 text-sm text-[#73766e]">
                    Add an IPO listing first before creating a linked GMP record.
                  </p>
                )}

                {gmpFormOpen && (
                  <form
                    onSubmit={saveGMP}
                    className="mb-7 rounded-xl border border-[#deded5] bg-[#fafaf7] p-5"
                  >
                    <h3 className="mb-4 text-lg font-bold">
                      {editingGMP ? 'Edit GMP Record' : 'Add GMP Record'}
                    </h3>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="text-sm font-medium">
                        Select IPO
                        <select
                          className={`${inputClass} mt-1`}
                          required
                          value={gmpForm.ipo_id}
                          onChange={(e) =>
                            setGmpForm((prev) => ({
                              ...prev,
                              ipo_id: e.target.value,
                            }))
                          }
                        >
                          <option value="">Choose an IPO</option>
                          {ipos.map((ipo) => (
                            <option key={ipo.id} value={ipo.id}>
                              {ipo.company_name}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="text-sm font-medium">
                        GMP Value (₹)
                        <input
                          className={`${inputClass} mt-1`}
                          type="number"
                          step="0.01"
                          required
                          value={gmpForm.gmp_value}
                          onChange={(e) =>
                            setGmpForm((prev) => ({
                              ...prev,
                              gmp_value: e.target.value,
                            }))
                          }
                          placeholder="Example: 120"
                        />
                      </label>

                      <label className="text-sm font-medium">
                        Source
                        <input
                          className={`${inputClass} mt-1`}
                          type="text"
                          value={gmpForm.source}
                          onChange={(e) =>
                            setGmpForm((prev) => ({
                              ...prev,
                              source: e.target.value,
                            }))
                          }
                          placeholder="Source name or URL"
                        />
                      </label>

                      <label className="text-sm font-medium">
                        Recorded At
                        <input
                          className={`${inputClass} mt-1`}
                          type="datetime-local"
                          value={gmpForm.recorded_at}
                          onChange={(e) =>
                            setGmpForm((prev) => ({
                              ...prev,
                              recorded_at: e.target.value,
                            }))
                          }
                        />
                      </label>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-3">
                      <button disabled={saving} className={buttonClass}>
                        {saving ? 'Saving...' : 'Save GMP Record'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setGmpFormOpen(false)}
                        className={secondaryButton}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead className="border-b border-[#e4e3da] text-xs uppercase tracking-wider text-[#73766e]">
                      <tr>
                        <th className="py-3 pr-4">IPO Company</th>
                        <th className="py-3 pr-4">GMP Value</th>
                        <th className="py-3 pr-4">Source</th>
                        <th className="py-3 pr-4">Recorded At</th>
                        <th className="py-3 pr-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {gmps.map((gmp) => (
                        <tr key={gmp.id} className="border-b border-[#efeee8]">
                          <td className="py-4 pr-4 font-semibold">
                            {getIPOName(gmp.ipo_id)}
                          </td>
                          <td className="py-4 pr-4">
                            {gmp.gmp_value === null
                              ? '—'
                              : `₹${gmp.gmp_value}`}
                          </td>
                          <td className="py-4 pr-4">{gmp.source || '—'}</td>
                          <td className="py-4 pr-4">
                            {formatDate(gmp.recorded_at)}
                          </td>
                          <td className="py-4 pr-4">
                            <div className="flex gap-2">
                              <button
                                onClick={() => startEditGMP(gmp)}
                                className="font-semibold text-[#28734d]"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteGMP(gmp.id)}
                                className="font-semibold text-red-600"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {gmps.length === 0 && (
                    <p className="py-8 text-center text-sm text-[#73766e]">
                      No GMP records yet. Add your first record above.
                    </p>
                  )}
                </div>
              </section>
            )}
          </>
        )}

        <p className="mt-8 text-center text-xs text-[#85877f]">
          IPO RADAR Admin · Research. Understand. Track.
        </p>
      </div>
    </main>
  );
}
