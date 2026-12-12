
'use client';

import { useCallback, useEffect, useState } from 'react';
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
  created_at: string;
  updated_at: string;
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

const emptyForm: IPOForm = {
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

const inputClass =
  'w-full border border-[#deded4] bg-white px-4 py-3 text-sm text-[#20251f] outline-none focus:border-[#28734d]';

const labelClass =
  'mb-2 block text-xs font-bold uppercase tracking-wider text-[#686b62]';

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export default function AdminPage() {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [ipos, setIpos] = useState<IPO[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<IPOForm>(emptyForm);

  const loadIPOs = useCallback(async () => {
    setLoading(true);
    setError('');

    const { data, error } = await supabase
      .from('ipos')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setError(error.message);
      setIpos([]);
    } else {
      setIpos((data || []) as IPO[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    async function checkAdmin() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        window.location.replace('/login');
        return;
      }

      const { data, error } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error || !data) {
        window.location.replace('/dashboard');
        return;
      }

      setAuthorized(true);
      setChecking(false);
    }

    checkAdmin();
  }, []);

  useEffect(() => {
    if (authorized) {
      loadIPOs();
    }
  }, [authorized, loadIPOs]);

  function updateField(
    field: keyof IPOForm,
    value: string
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function openNewForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setMessage('');
    setShowForm(true);
  }

  function openEditForm(ipo: IPO) {
    setEditingId(ipo.id);
    setForm({
      company_name: ipo.company_name || '',
      slug: ipo.slug || '',
      symbol: ipo.symbol || '',
      market: ipo.market || 'India',
      exchange: ipo.exchange || '',
      ipo_type: ipo.ipo_type || 'Mainboard',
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

    setError('');
    setMessage('');
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveIPO(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.company_name.trim()) {
      setError('Company name is required.');
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    const payload = {
      company_name: form.company_name.trim(),
      slug: form.slug.trim() || makeSlug(form.company_name),
      symbol: form.symbol.trim() || null,
      market: form.market,
      exchange: form.exchange.trim() || null,
      ipo_type: form.ipo_type || null,
      status: form.status,
      price_band: form.price_band.trim() || null,
      issue_size: form.issue_size ? Number(form.issue_size) : null,
      lot_size: form.lot_size ? Number(form.lot_size) : null,
      open_date: form.open_date || null,
      close_date: form.close_date || null,
      allotment_date: form.allotment_date || null,
      listing_date: form.listing_date || null,
      description: form.description.trim() || null,
      updated_at: new Date().toISOString(),
    };

    const result = editingId
      ? await supabase
          .from('ipos')
          .update(payload)
          .eq('id', editingId)
      : await supabase
          .from('ipos')
          .insert(payload);

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    setMessage(
      editingId
        ? 'IPO updated successfully.'
        : 'IPO added successfully.'
    );

    setSaving(false);
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);

    await loadIPOs();
  }

  async function deleteIPO(ipo: IPO) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${ipo.company_name}? This cannot be undone.`
    );

    if (!confirmed) return;

    setError('');
    setMessage('');

    const { error } = await supabase
      .from('ipos')
      .delete()
      .eq('id', ipo.id);

    if (error) {
      setError(error.message);
      return;
    }

    setMessage(`${ipo.company_name} deleted successfully.`);
    await loadIPOs();
  }

  const filteredIPOs = ipos.filter((ipo) => {
    const matchesSearch =
      ipo.company_name.toLowerCase().includes(search.toLowerCase()) ||
      (ipo.symbol || '').toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' || ipo.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f6f1] text-[#20251f]">
        Checking administrator access...
      </main>
    );
  }

  if (!authorized) return null;

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-5 py-10 text-[#20251f] sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col justify-between gap-5 border-b border-[#deded4] pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
              IPO RADAR · Administration
            </p>
            <h1 className="text-4xl font-black sm:text-5xl">
              IPO Manager
            </h1>
            <p className="mt-3 text-sm text-[#686b62]">
              Manage IPO listings and their information.
            </p>
          </div>

          <button
            onClick={openNewForm}
            className="bg-[#28734d] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#205d3e]"
          >
            + Add New IPO
          </button>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="border border-[#deded4] bg-white p-6">
            <p className="text-sm text-[#686b62]">Total IPO records</p>
            <p className="mt-2 text-3xl font-black">{ipos.length}</p>
          </div>

          <div className="border border-[#deded4] bg-white p-6">
            <p className="text-sm text-[#686b62]">Upcoming IPOs</p>
            <p className="mt-2 text-3xl font-black">
              {ipos.filter((ipo) => ipo.status === 'upcoming').length}
            </p>
          </div>

          <div className="border border-[#deded4] bg-white p-6">
            <p className="text-sm text-[#686b62]">Open IPOs</p>
            <p className="mt-2 text-3xl font-black">
              {ipos.filter((ipo) => ipo.status === 'open').length}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            {message}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={saveIPO}
            className="mb-10 border border-[#deded4] bg-white p-6 sm:p-8"
          >
            <div className="mb-7 flex items-center justify-between gap-4">
              <h2 className="text-2xl font-black">
                {editingId ? 'Edit IPO' : 'Add New IPO'}
              </h2>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setForm(emptyForm);
                }}
                className="text-sm font-semibold text-[#686b62] hover:text-[#20251f]"
              >
                Cancel
              </button>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={labelClass}>Company name *</label>
                <input
                  required
                  className={inputClass}
                  value={form.company_name}
                  onChange={(e) => updateField('company_name', e.target.value)}
                  placeholder="Company name"
                />
              </div>

              <div>
                <label className={labelClass}>Slug</label>
                <input
                  className={inputClass}
                  value={form.slug}
                  onChange={(e) => updateField('slug', e.target.value)}
                  placeholder="company-name"
                />
              </div>

              <div>
                <label className={labelClass}>Symbol</label>
                <input
                  className={inputClass}
                  value={form.symbol}
                  onChange={(e) => updateField('symbol', e.target.value)}
                  placeholder="COMPANY"
                />
              </div>

              <div>
                <label className={labelClass}>Market</label>
                <select
                  className={inputClass}
                  value={form.market}
                  onChange={(e) => updateField('market', e.target.value)}
                >
                  <option>India</option>
                  <option>United States</option>
                  <option>United Kingdom</option>
                  <option>Other</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Exchange</label>
                <input
                  className={inputClass}
                  value={form.exchange}
                  onChange={(e) => updateField('exchange', e.target.value)}
                  placeholder="NSE, BSE, NASDAQ..."
                />
              </div>

              <div>
                <label className={labelClass}>IPO type</label>
                <select
                  className={inputClass}
                  value={form.ipo_type}
                  onChange={(e) => updateField('ipo_type', e.target.value)}
                >
                  <option>Mainboard</option>
                  <option>SME</option>
                  <option>Other</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Status</label>
                <select
                  className={inputClass}
                  value={form.status}
                  onChange={(e) => updateField('status', e.target.value)}
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                  <option value="listed">Listed</option>
                  <option value="withdrawn">Withdrawn</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Price band</label>
                <input
                  className={inputClass}
                  value={form.price_band}
                  onChange={(e) => updateField('price_band', e.target.value)}
                  placeholder="₹100–₹120"
                />
              </div>

              <div>
                <label className={labelClass}>Issue size</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  className={inputClass}
                  value={form.issue_size}
                  onChange={(e) => updateField('issue_size', e.target.value)}
                  placeholder="Amount in crore"
                />
              </div>

              <div>
                <label className={labelClass}>Lot size</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  className={inputClass}
                  value={form.lot_size}
                  onChange={(e) => updateField('lot_size', e.target.value)}
                  placeholder="Number of shares"
                />
              </div>

              <div>
                <label className={labelClass}>Opening date</label>
                <input
                  type="date"
                  className={inputClass}
                  value={form.open_date}
                  onChange={(e) => updateField('open_date', e.target.value)}
                />
              </div>

              <div>
                <label className={labelClass}>Closing date</label>
                <input
                  type="date"
                  className={inputClass}
                  value={form.close_date}
                  onChange={(e) => updateField('close_date', e.target.value)}
                />
              </div>

              <div>
                <label className={labelClass}>Allotment date</label>
                <input
                  type="date"
                  className={inputClass}
                  value={form.allotment_date}
                  onChange={(e) => updateField('allotment_date', e.target.value)}
                />
              </div>

              <div>
                <label className={labelClass}>Listing date</label>
                <input
                  type="date"
                  className={inputClass}
                  value={form.listing_date}
                  onChange={(e) => updateField('listing_date', e.target.value)}
                />
              </div>
            </div>

            <div className="mt-5">
              <label className={labelClass}>Description</label>
              <textarea
                rows={4}
                className={inputClass}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Company and IPO description..."
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-7 bg-[#28734d] px-8 py-3 font-bold text-white transition hover:bg-[#205d3e] disabled:opacity-50"
            >
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Save Changes'
                  : 'Add IPO'}
            </button>
          </form>
        )}

        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <input
            className={`${inputClass} sm:max-w-md`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company or symbol..."
          />

          <select
            className={`${inputClass} sm:max-w-xs`}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="upcoming">Upcoming</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
            <option value="listed">Listed</option>
            <option value="withdrawn">Withdrawn</option>
          </select>

          <button
            onClick={loadIPOs}
            disabled={loading}
            className="border border-[#deded4] bg-white px-5 py-3 text-sm font-bold hover:border-[#28734d] disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        <div className="overflow-x-auto border border-[#deded4] bg-white">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="border-b border-[#deded4] bg-[#eeeee7]">
              <tr>
                <th className="p-4">Company</th>
                <th className="p-4">Market</th>
                <th className="p-4">Price band</th>
                <th className="p-4">Status</th>
                <th className="p-4">Closing date</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredIPOs.map((ipo) => (
                <tr key={ipo.id} className="border-b border-[#deded4]">
                  <td className="p-4">
                    <p className="font-bold">{ipo.company_name}</p>
                    <p className="mt-1 text-xs text-[#999a91]">
                      {ipo.symbol || 'No symbol'}
                    </p>
                  </td>
                  <td className="p-4">{ipo.market}</td>
                  <td className="p-4">{ipo.price_band || '—'}</td>
                  <td className="p-4">
                    <span className="inline-block bg-[#eeeee7] px-3 py-1 text-xs font-bold capitalize">
                      {ipo.status}
                    </span>
                  </td>
                  <td className="p-4">{ipo.close_date || '—'}</td>
                  <td className="p-4">
                    <div className="flex gap-3">
                      <button
                        onClick={() => openEditForm(ipo)}
                        className="font-bold text-[#28734d] hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteIPO(ipo)}
                        className="font-bold text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && filteredIPOs.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="p-10 text-center text-[#686b62]"
                  >
                    No IPO records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-[#999a91]">
          Showing {filteredIPOs.length} of {ipos.length} IPO records.
          Changes are saved directly to Supabase.
        </p>
      </div>
    </main>
  );
}
