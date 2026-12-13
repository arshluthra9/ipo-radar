
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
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

type Financial = {
  id: string; ipo_id: string | null; financial_year: string;
  revenue: number | null; profit: number | null; assets: number | null;
  liabilities: number | null; net_worth: number | null;
  financial_scope: string | null; period_end: string | null; period_type: string | null;
  statement_status: string | null; document_type: string | null; document_page: string | null;
  currency: string | null; unit: string | null; notes: string | null; source_name: string | null; source_url: string | null;
};

type Subscription = {
  id: string;
  ipo_id: string | null;
  category: string;
  subscription_times: number | null;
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

const inputClass =
  'w-full rounded-lg border border-[#deded5] bg-white px-3 py-2.5 text-sm text-[#20251f] outline-none focus:border-[#28734d]';

const buttonClass =
  'rounded-lg bg-[#28734d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#205c3d] disabled:cursor-not-allowed disabled:opacity-50';

const secondaryButton =
  'rounded-lg border border-[#deded5] px-4 py-2.5 text-sm font-semibold text-[#20251f] hover:bg-[#eeeee7]';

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

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('Overview');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [ipos, setIpos] = useState<IPO[]>([]);
  const [gmps, setGmps] = useState<GMP[]>([]);
  const [financials, setFinancials] = useState<Financial[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [automationStatus, setAutomationStatus] = useState<any>(null);
  const [automationLoading, setAutomationLoading] = useState(false);
  const [automationError, setAutomationError] = useState('');
  const [financialFormOpen, setFinancialFormOpen] = useState(false);
  const [editingFinancial, setEditingFinancial] = useState<string | null>(null);
  const [financialForm, setFinancialForm] = useState({ ipo_id: '', financial_year: '', revenue: '', profit: '', assets: '', liabilities: '', net_worth: '', financial_scope: 'consolidated', period_end: '', period_type: 'annual', statement_status: 'audited', document_type: 'RHP', document_page: '', currency: 'INR', unit: 'INR crore', notes: '', source_name: '', source_url: '' });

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

  const [subscriptionFormOpen, setSubscriptionFormOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<string | null>(null);
  const [subscriptionForm, setSubscriptionForm] = useState({
    ipo_id: '',
    category: 'Retail',
    subscription_times: '',
    recorded_at: localDateTime(),
  });

  async function loadAutomationStatus() {
    setAutomationLoading(true);
    setAutomationError('');
    const { data, error } = await supabase.rpc('get_ipo_automation_status');
    if (error) setAutomationError(error.message);
    else setAutomationStatus(data);
    setAutomationLoading(false);
  }

  async function loadData() {
    setLoading(true);
    setError('');

    const [ipoResult, gmpResult, subscriptionResult, financialResult] = await Promise.all([
      supabase.from('ipos').select('*').order('created_at', { ascending: false }),
      supabase.from('ipo_gmp').select('*').order('recorded_at', { ascending: false }),
      supabase.from('ipo_subscriptions').select('*').order('recorded_at', { ascending: false }),
      supabase.from('ipo_financials').select('*').order('financial_year', { ascending: false }),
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

    if (subscriptionResult.error) {
      setError('Could not load subscription records: ' + subscriptionResult.error.message);
      setLoading(false);
      return;
    }

    if (financialResult.error) {
      setError('Could not load financial records: ' + financialResult.error.message);
      setLoading(false);
      return;
    }
    setIpos((ipoResult.data || []) as IPO[]);
    setGmps((gmpResult.data || []) as GMP[]);
    setSubscriptions((subscriptionResult.data || []) as Subscription[]);
    setFinancials((financialResult.data || []) as Financial[]);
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
      await loadAutomationStatus();
    }

    verifyAdmin();
  }, []);

  function getIPOName(id: string | null) {
    return ipos.find((ipo) => ipo.id === id)?.company_name || 'Unlinked IPO';
  }

  // IPO MANAGEMENT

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
    if (!window.confirm('Delete this IPO? Related records may also be affected by database foreign-key rules.')) return;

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

  // FINANCIALS MANAGEMENT
  function startNewFinancial() {
    setEditingFinancial(null);
    setFinancialForm({ ipo_id: ipos[0]?.id || '', financial_year: '', revenue: '', profit: '', assets: '', liabilities: '', net_worth: '', financial_scope: 'consolidated', period_end: '', period_type: 'annual', statement_status: 'audited', document_type: 'RHP', document_page: '', currency: 'INR', unit: 'INR crore', notes: '', source_name: '', source_url: '' });
    setFinancialFormOpen(true); setError(''); setSuccess('');
  }
  function startEditFinancial(record: Financial) {
    setEditingFinancial(record.id);
    setFinancialForm({ ipo_id: record.ipo_id || '', financial_year: record.financial_year || '', revenue: record.revenue?.toString() || '', profit: record.profit?.toString() || '', assets: record.assets?.toString() || '', liabilities: record.liabilities?.toString() || '', net_worth: record.net_worth?.toString() || '', financial_scope: record.financial_scope || 'unknown', period_end: record.period_end || '', period_type: record.period_type || 'annual', statement_status: record.statement_status || 'unknown', document_type: record.document_type || '', document_page: record.document_page || '', currency: record.currency || 'INR', unit: record.unit || 'INR crore', notes: record.notes || '', source_name: record.source_name || '', source_url: record.source_url || '' });
    setFinancialFormOpen(true); setError(''); setSuccess('');
  }
  async function saveFinancial(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!financialForm.ipo_id || !financialForm.financial_year.trim()) { setError('Select an IPO and enter a financial year.'); return; }
    if (financialForm.source_url.trim()) {
      try { const parsed = new URL(financialForm.source_url.trim()); if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error(); }
      catch { setError('Enter a valid HTTPS or HTTP source document URL.'); return; }
    }
    const fields = ['revenue', 'profit', 'assets', 'liabilities', 'net_worth'] as const;
    if (fields.some((key) => financialForm[key].trim() !== '' && !Number.isFinite(Number(financialForm[key])))) { setError('Enter valid numbers for all financial figures.'); return; }
    setSaving(true); setError(''); setSuccess('');
    const payload = {
      ipo_id: financialForm.ipo_id, financial_year: financialForm.financial_year.trim(),
      revenue: financialForm.revenue.trim() === '' ? null : Number(financialForm.revenue),
      profit: financialForm.profit.trim() === '' ? null : Number(financialForm.profit),
      assets: financialForm.assets.trim() === '' ? null : Number(financialForm.assets),
      liabilities: financialForm.liabilities.trim() === '' ? null : Number(financialForm.liabilities),
      net_worth: financialForm.net_worth.trim() === '' ? null : Number(financialForm.net_worth),
      financial_scope: financialForm.financial_scope || null,
      period_end: financialForm.period_end || null,
      period_type: financialForm.period_type || null,
      statement_status: financialForm.statement_status || null,
      document_type: financialForm.document_type.trim() || null,
      document_page: financialForm.document_page.trim() || null,
      currency: financialForm.currency.trim() || null,
      unit: financialForm.unit.trim() || null,
      notes: financialForm.notes.trim() || null,
      source_name: financialForm.source_name.trim() || null,
      source_url: financialForm.source_url.trim() || null,
      data_status: 'unverified',
    };
    const result = editingFinancial ? await supabase.from('ipo_financials').update(payload).eq('id', editingFinancial) : await supabase.from('ipo_financials').insert(payload);
    if (result.error) setError('Could not save financial record: ' + result.error.message);
    else { setSuccess(editingFinancial ? 'Financial record updated.' : 'Financial record added.'); setFinancialFormOpen(false); setEditingFinancial(null); await loadData(); }
    setSaving(false);
  }
  async function deleteFinancial(id: string) {
    if (!window.confirm('Delete this financial record?')) return;
    setError(''); setSuccess('');
    const { error } = await supabase.from('ipo_financials').delete().eq('id', id);
    if (error) setError('Could not delete financial record: ' + error.message);
    else { setSuccess('Financial record deleted.'); await loadData(); }
  }

  // GMP MANAGEMENT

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

    if (!gmpForm.ipo_id || gmpForm.gmp_value.trim() === '' || !Number.isFinite(Number(gmpForm.gmp_value))) {
      setError('Select an IPO and enter a valid GMP value.');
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

  // SUBSCRIPTION MANAGEMENT

  function startNewSubscription() {
    setEditingSubscription(null);
    setSubscriptionForm({
      ipo_id: ipos[0]?.id || '',
      category: 'Retail',
      subscription_times: '',
      recorded_at: localDateTime(),
    });
    setSubscriptionFormOpen(true);
    setError('');
    setSuccess('');
  }

  function startEditSubscription(record: Subscription) {
    setEditingSubscription(record.id);
    setSubscriptionForm({
      ipo_id: record.ipo_id || '',
      category: record.category,
      subscription_times: record.subscription_times?.toString() || '',
      recorded_at: localDateTime(record.recorded_at),
    });
    setSubscriptionFormOpen(true);
    setError('');
    setSuccess('');
  }

  async function saveSubscription(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!subscriptionForm.category.trim()) {
      setError('Please select a subscription category.');
      return;
    }

    if (
      subscriptionForm.subscription_times.trim() !== '' &&
      !Number.isFinite(Number(subscriptionForm.subscription_times))
    ) {
      setError('Enter a valid subscription multiple.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    const payload = {
      ipo_id: subscriptionForm.ipo_id || null,
      category: subscriptionForm.category,
      subscription_times:
        subscriptionForm.subscription_times.trim() === ''
          ? null
          : Number(subscriptionForm.subscription_times),
      recorded_at: subscriptionForm.recorded_at
        ? new Date(subscriptionForm.recorded_at).toISOString()
        : new Date().toISOString(),
    };

    const result = editingSubscription
      ? await supabase
          .from('ipo_subscriptions')
          .update(payload)
          .eq('id', editingSubscription)
      : await supabase.from('ipo_subscriptions').insert(payload);

    if (result.error) {
      setError('Could not save subscription record: ' + result.error.message);
    } else {
      setSuccess(
        editingSubscription
          ? 'Subscription record updated.'
          : 'Subscription record added.'
      );
      setSubscriptionFormOpen(false);
      setEditingSubscription(null);
      await loadData();
    }

    setSaving(false);
  }

  async function deleteSubscription(id: string) {
    if (!window.confirm('Delete this subscription record?')) return;

    setError('');
    setSuccess('');

    const { error } = await supabase
      .from('ipo_subscriptions')
      .delete()
      .eq('id', id);

    if (error) {
      setError('Could not delete subscription record: ' + error.message);
    } else {
      setSuccess('Subscription record deleted.');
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

  const upcomingCount = ipos.filter((ipo) => ipo.status === 'upcoming').length;
  const openCount = ipos.filter((ipo) => ipo.status === 'open').length;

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
              Manage IPO listings, GMP updates and subscription figures.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/sources"
              className={buttonClass}
            >
              IPO Source Preview →
            </Link>
            <Link
              href="/admin/subscription-import"
              className={buttonClass}
            >
              Subscription Backfill →
            </Link>
            <Link
              href="/admin/offer-documents"
              className={buttonClass}
            >
              Offer Document Match →
            </Link>
            <button onClick={loadData} className={secondaryButton}>
              Refresh data
            </button>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2 border-b border-[#deded5] pb-4">
          {['Overview', 'IPO Listings', 'Financials', 'GMP Management', 'Subscription Data', 'Automation'].map((tab) => (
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
            {/* OVERVIEW */}
            {activeTab === 'Overview' && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: 'Total IPOs', value: ipos.length },
                    { label: 'Upcoming IPOs', value: upcomingCount },
                    { label: 'Open IPOs', value: openCount },
                    { label: 'Financial Records', value: financials.length },
                    { label: 'GMP Records', value: gmps.length },
                    { label: 'Subscription Records', value: subscriptions.length },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-[#e4e3da] bg-white p-6">
                      <p className="text-sm text-[#73766e]">{item.label}</p>
                      <p className="mt-3 text-3xl font-bold tabular-nums">{item.value}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 grid gap-5 lg:grid-cols-3">
                  {[
                    {
                      title: 'IPO Listings',
                      description: 'Add and maintain company IPO information.',
                      tab: 'IPO Listings',
                      action: 'Add New IPO',
                      click: () => {
                        setActiveTab('IPO Listings');
                        startNewIPO();
                      },
                      disabled: false,
                    },
                    {
                      title: 'Financials',
                      description: 'Manage yearly revenue, profit, assets and liabilities.',
                      tab: 'Financials', action: 'Add Financial Record',
                      click: () => { setActiveTab('Financials'); startNewFinancial(); },
                      disabled: ipos.length === 0,
                    },
                    {
                      title: 'GMP Management',
                      description: 'Record and update grey market premium data.',
                      tab: 'GMP Management',
                      action: 'Add GMP Record',
                      click: () => {
                        setActiveTab('GMP Management');
                        startNewGMP();
                      },
                      disabled: ipos.length === 0,
                    },
                    {
                      title: 'Subscription Data',
                      description: 'Manage QIB, NII and Retail subscription figures.',
                      tab: 'Subscription Data',
                      action: 'Add Subscription',
                      click: () => {
                        setActiveTab('Subscription Data');
                        startNewSubscription();
                      },
                      disabled: false,
                    },
                  ].map((item) => (
                    <section key={item.title} className="rounded-xl border border-[#e4e3da] bg-white p-6">
                      <h2 className="text-lg font-bold">{item.title}</h2>
                      <p className="mt-1 text-sm text-[#73766e]">{item.description}</p>
                      <button
                        onClick={item.click}
                        disabled={item.disabled}
                        className={`${buttonClass} mt-5`}
                      >
                        {item.action}
                      </button>
                    </section>
                  ))}
                </div>

                <p className="mt-5 text-xs leading-5 text-[#85877f]">
                  Market information entered here is manually managed. These
                  records are not automatically verified or updated by a live feed.
                </p>
              </>
            )}

            {/* IPO LISTINGS */}
            {activeTab === 'IPO Listings' && (
              <section className="rounded-xl border border-[#e4e3da] bg-white p-5 sm:p-6">
                <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-xl font-bold">IPO Listings</h2>
                    <p className="mt-1 text-sm text-[#73766e]">
                      {ipos.length} IPO records
                    </p>
                  </div>
                  <button onClick={startNewIPO} className={buttonClass}>
                    + Add New IPO
                  </button>
                </div>

                {ipoFormOpen && (
                  <form onSubmit={saveIPO} className="mb-7 rounded-xl border border-[#deded5] bg-[#fafaf7] p-5">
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
                            value={ipoForm[key as keyof IPOForm]}
                            onChange={(e) =>
                              setIpoForm((prev) => ({ ...prev, [key]: e.target.value }))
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
                            setIpoForm((prev) => ({ ...prev, status: e.target.value }))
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
                              setIpoForm((prev) => ({ ...prev, [key]: e.target.value }))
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
                            setIpoForm((prev) => ({ ...prev, description: e.target.value }))
                          }
                        />
                      </label>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-3">
                      <button disabled={saving} className={buttonClass}>
                        {saving ? 'Saving...' : 'Save IPO'}
                      </button>
                      <button type="button" onClick={() => setIpoFormOpen(false)} className={secondaryButton}>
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
                          <td className="py-4 pr-4 font-semibold">{ipo.company_name}</td>
                          <td className="py-4 pr-4">{ipo.market}</td>
                          <td className="py-4 pr-4">{ipo.price_band || '—'}</td>
                          <td className="py-4 pr-4 capitalize">{ipo.status}</td>
                          <td className="py-4 pr-4">
                            <div className="flex gap-2">
                              <button onClick={() => startEditIPO(ipo)} className="font-semibold text-[#28734d]">Edit</button>
                              <button onClick={() => deleteIPO(ipo.id)} className="font-semibold text-red-600">Delete</button>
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

            {/* FINANCIALS MANAGEMENT */}
            {activeTab === 'Financials' && (
              <section className="rounded-xl border border-[#e4e3da] bg-white p-5 sm:p-6">
                <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div><h2 className="text-xl font-bold">Financials Management</h2><p className="mt-1 text-sm text-[#73766e]">{financials.length} records · Amounts in ₹ crore</p></div>
                  <button onClick={startNewFinancial} disabled={ipos.length === 0} className={buttonClass}>+ Add Financial Record</button>
                </div>
                {financialFormOpen && (
                  <form onSubmit={saveFinancial} className="mb-7 rounded-xl border border-[#deded5] bg-[#fafaf7] p-5">
                    <h3 className="mb-4 text-lg font-bold">{editingFinancial ? 'Edit Financial Record' : 'Add Financial Record'}</h3>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <label className="text-sm font-medium">Select IPO
                        <select required className={inputClass + ' mt-1'} value={financialForm.ipo_id} onChange={(e) => setFinancialForm((p) => ({ ...p, ipo_id: e.target.value }))}>
                          <option value="">Choose an IPO</option>{ipos.map((ipo) => <option key={ipo.id} value={ipo.id}>{ipo.company_name}</option>)}
                        </select>
                      </label>
                      <label className="text-sm font-medium">Financial Year
                        <input required className={inputClass + ' mt-1'} placeholder="FY2025" value={financialForm.financial_year} onChange={(e) => setFinancialForm((p) => ({ ...p, financial_year: e.target.value }))} />
                      </label>
                      <label className="text-sm font-medium">Statement Basis
                        <select className={inputClass + ' mt-1'} value={financialForm.financial_scope} onChange={(e) => setFinancialForm((p) => ({ ...p, financial_scope: e.target.value }))}>
                          <option value="consolidated">Consolidated</option><option value="standalone">Standalone</option><option value="unknown">Unknown</option>
                        </select>
                      </label>
                      <label className="text-sm font-medium">Period Type
                        <select className={inputClass + ' mt-1'} value={financialForm.period_type} onChange={(e) => setFinancialForm((p) => ({ ...p, period_type: e.target.value }))}>
                          <option value="annual">Annual</option><option value="interim">Interim</option>
                        </select>
                      </label>
                      <label className="text-sm font-medium">Period End
                        <input type="date" className={inputClass + ' mt-1'} value={financialForm.period_end} onChange={(e) => setFinancialForm((p) => ({ ...p, period_end: e.target.value }))} />
                      </label>
                      <label className="text-sm font-medium">Statement Status
                        <select className={inputClass + ' mt-1'} value={financialForm.statement_status} onChange={(e) => setFinancialForm((p) => ({ ...p, statement_status: e.target.value }))}>
                          <option value="audited">Audited</option><option value="unaudited">Unaudited</option><option value="restated">Restated</option><option value="unknown">Unknown</option>
                        </select>
                      </label>
                      <label className="text-sm font-medium">Source Document Type
                        <select className={inputClass + ' mt-1'} value={financialForm.document_type} onChange={(e) => setFinancialForm((p) => ({ ...p, document_type: e.target.value }))}>
                          <option value="RHP">RHP</option><option value="DRHP">DRHP</option><option value="Prospectus">Prospectus</option><option value="Annual Report">Annual Report</option><option value="Exchange Filing">Exchange Filing</option><option value="Other">Other</option>
                        </select>
                      </label>
                      <label className="text-sm font-medium">Document Page / Section
                        <input className={inputClass + ' mt-1'} placeholder="e.g. 312 / Financial Information" value={financialForm.document_page} onChange={(e) => setFinancialForm((p) => ({ ...p, document_page: e.target.value }))} />
                      </label>
                      <label className="text-sm font-medium">Currency
                        <input className={inputClass + ' mt-1'} value={financialForm.currency} onChange={(e) => setFinancialForm((p) => ({ ...p, currency: e.target.value }))} />
                      </label>
                      <label className="text-sm font-medium">Unit
                        <input className={inputClass + ' mt-1'} value={financialForm.unit} onChange={(e) => setFinancialForm((p) => ({ ...p, unit: e.target.value }))} />
                      </label>
                      {([['revenue', 'Revenue (₹ crore)'], ['profit', 'Profit (₹ crore)'], ['assets', 'Assets (₹ crore)'], ['liabilities', 'Liabilities (₹ crore)'], ['net_worth', 'Net Worth (₹ crore)']] as const).map(([key, label]) => (
                        <label key={key} className="text-sm font-medium">{label}
                          <input type="number" step="any" className={inputClass + ' mt-1'} value={financialForm[key]} onChange={(e) => setFinancialForm((p) => ({ ...p, [key]: e.target.value }))} />
                        </label>
                      ))}
                      <label className="text-sm font-medium">Source Name
                        <input className={inputClass + ' mt-1'} value={financialForm.source_name} onChange={(e) => setFinancialForm((p) => ({ ...p, source_name: e.target.value }))} placeholder="e.g. NSE RHP / Company Annual Report" />
                      </label>
                      <label className="text-sm font-medium sm:col-span-2">Source Document URL
                        <input type="url" className={inputClass + ' mt-1'} value={financialForm.source_url} onChange={(e) => setFinancialForm((p) => ({ ...p, source_url: e.target.value }))} placeholder="https://..." />
                      </label>
                      <label className="text-sm font-medium sm:col-span-2 lg:col-span-3">Source Notes
                        <textarea className={inputClass + ' mt-1'} rows={2} value={financialForm.notes} onChange={(e) => setFinancialForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Any restatement, accounting notes or context" />
                      </label>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-3"><button disabled={saving} className={buttonClass}>{saving ? 'Saving...' : 'Save Financial Record'}</button><button type="button" onClick={() => setFinancialFormOpen(false)} className={secondaryButton}>Cancel</button></div>
                  </form>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="border-b border-[#e4e3da] text-xs uppercase tracking-wider text-[#73766e]"><tr><th className="py-3 pr-4">Company</th><th className="py-3 pr-4">Year</th><th className="py-3 pr-4">Revenue</th><th className="py-3 pr-4">Profit</th><th className="py-3 pr-4">Assets</th><th className="py-3 pr-4">Liabilities</th><th className="py-3 pr-4">Net Worth</th><th className="py-3">Actions</th></tr></thead>
                    <tbody>{financials.map((record) => (
                      <tr key={record.id} className="border-b border-[#efeee8]">
                        <td className="py-4 pr-4 font-semibold">{getIPOName(record.ipo_id)}</td><td className="py-4 pr-4">{record.financial_year}</td>
                        {[record.revenue, record.profit, record.assets, record.liabilities, record.net_worth].map((value, index) => <td key={index} className="py-4 pr-4">{value == null ? '—' : Number(value).toLocaleString('en-IN')}</td>)}
                        <td className="py-4"><div className="flex gap-3"><button onClick={() => startEditFinancial(record)} className="font-semibold text-[#28734d]">Edit</button><button onClick={() => deleteFinancial(record.id)} className="font-semibold text-red-600">Delete</button></div></td>
                      </tr>
                    ))}</tbody>
                  </table>
                  {financials.length === 0 && <p className="py-8 text-center text-sm text-[#73766e]">No financial records yet. Add verified figures to display them on IPO detail pages.</p>}
                </div>
                <p className="mt-4 text-xs leading-5 text-[#85877f]">Enter figures only from reliable filings or official company documents. Do not estimate missing figures.</p>
              </section>
            )}

            {/* GMP MANAGEMENT */}
            {activeTab === 'GMP Management' && (
              <section className="rounded-xl border border-[#e4e3da] bg-white p-5 sm:p-6">
                <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-xl font-bold">GMP Management</h2>
                    <p className="mt-1 text-sm text-[#73766e]">{gmps.length} GMP records</p>
                  </div>
                  <button onClick={startNewGMP} disabled={ipos.length === 0} className={buttonClass}>
                    + Add GMP Record
                  </button>
                </div>

                {gmpFormOpen && (
                  <form onSubmit={saveGMP} className="mb-7 rounded-xl border border-[#deded5] bg-[#fafaf7] p-5">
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
                          onChange={(e) => setGmpForm((prev) => ({ ...prev, ipo_id: e.target.value }))}
                        >
                          <option value="">Choose an IPO</option>
                          {ipos.map((ipo) => (
                            <option key={ipo.id} value={ipo.id}>{ipo.company_name}</option>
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
                          onChange={(e) => setGmpForm((prev) => ({ ...prev, gmp_value: e.target.value }))}
                        />
                      </label>

                      <label className="text-sm font-medium">
                        Source
                        <input
                          className={`${inputClass} mt-1`}
                          value={gmpForm.source}
                          onChange={(e) => setGmpForm((prev) => ({ ...prev, source: e.target.value }))}
                          placeholder="Source name or URL"
                        />
                      </label>

                      <label className="text-sm font-medium">
                        Recorded At
                        <input
                          className={`${inputClass} mt-1`}
                          type="datetime-local"
                          value={gmpForm.recorded_at}
                          onChange={(e) => setGmpForm((prev) => ({ ...prev, recorded_at: e.target.value }))}
                        />
                      </label>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-3">
                      <button disabled={saving} className={buttonClass}>{saving ? 'Saving...' : 'Save GMP Record'}</button>
                      <button type="button" onClick={() => setGmpFormOpen(false)} className={secondaryButton}>Cancel</button>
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
                          <td className="py-4 pr-4 font-semibold">{getIPOName(gmp.ipo_id)}</td>
                          <td className="py-4 pr-4">{gmp.gmp_value === null ? '—' : `₹${gmp.gmp_value}`}</td>
                          <td className="py-4 pr-4">{gmp.source || '—'}</td>
                          <td className="py-4 pr-4">{formatDate(gmp.recorded_at)}</td>
                          <td className="py-4 pr-4">
                            <div className="flex gap-2">
                              <button onClick={() => startEditGMP(gmp)} className="font-semibold text-[#28734d]">Edit</button>
                              <button onClick={() => deleteGMP(gmp.id)} className="font-semibold text-red-600">Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {gmps.length === 0 && (
                    <p className="py-8 text-center text-sm text-[#73766e]">No GMP records yet.</p>
                  )}
                </div>
              </section>
            )}

            {/* SUBSCRIPTION DATA */}
            {activeTab === 'Automation' && (
              <section className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">Background Automation</h2>
                    <p className="mt-1 text-sm text-[#73766e]">Live status from Supabase scheduled jobs and saved processing checkpoints.</p>
                  </div>
                  <button type="button" onClick={loadAutomationStatus} disabled={automationLoading} className={secondaryButton}>
                    {automationLoading ? 'Refreshing…' : 'Refresh status'}
                  </button>
                </div>
                {automationError && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{automationError}</p>}
                {automationLoading && !automationStatus && <p className="py-8 text-center text-sm text-[#73766e]">Loading automation status…</p>}
                {automationStatus && (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      {(automationStatus.jobs || []).map((job: any) => (
                        <div key={job.job_name} className="rounded-xl border border-[#e4e3da] bg-white p-4">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold capitalize">{String(job.job_name).replace(/^ipo-radar-/, '').replace(/-/g, ' ')}</p>
                            <span className={job.active ? 'rounded-full bg-[#e9f3ec] px-2 py-1 text-[10px] font-bold text-[#28734d]' : 'rounded-full bg-[#f3eee6] px-2 py-1 text-[10px] font-bold text-[#8a6330]'}>
                              {job.active ? 'Active' : 'Paused'}
                            </span>
                          </div>
                          <p className="mt-3 text-xs text-[#73766e]">Schedule: <span className="font-medium text-[#20251f]">{job.schedule}</span></p>
                          <p className="mt-1 text-xs text-[#73766e]">Last run: <span className="font-medium text-[#20251f]">{formatDate(job.last_run_at)}</span></p>
                          <p className="mt-1 text-xs text-[#73766e]">Result: <span className="font-medium text-[#20251f]">{job.last_status || 'Waiting for first scheduled run'}</span></p>
                          {job.last_status === 'failed' && <p className="mt-2 text-xs text-red-700">{job.last_message}</p>}
                        </div>
                      ))}
                    </div>
                    <div className="grid gap-4 lg:grid-cols-2">
                      <div className="rounded-xl border border-[#e4e3da] bg-white p-5">
                        <h3 className="font-semibold">Financial PDF processing</h3>
                        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                          <div><p className="text-2xl font-bold tabular-nums">{automationStatus.pdf_queue?.pending ?? 0}</p><p className="text-xs text-[#73766e]">Pending</p></div>
                          <div><p className="text-2xl font-bold tabular-nums">{automationStatus.pdf_queue?.completed ?? 0}</p><p className="text-xs text-[#73766e]">Scanned</p></div>
                          <div><p className="text-2xl font-bold tabular-nums">{automationStatus.pdf_queue?.failed ?? 0}</p><p className="text-xs text-[#73766e]">Failed</p></div>
                        </div>
                        {automationStatus.pdf_queue?.active_issuer && (
                          <div className="mt-4 rounded-lg bg-[#f7f6f1] p-3">
                            <p className="text-xs text-[#73766e]">Current document</p>
                            <p className="mt-1 text-sm font-semibold">{automationStatus.pdf_queue.active_issuer}</p>
                            <p className="mt-1 text-xs text-[#73766e]">Next page: {automationStatus.pdf_queue.active_next_page ?? '—'} of {automationStatus.pdf_queue.active_page_count ?? '—'}</p>
                          </div>
                        )}
                        <p className="mt-3 text-xs text-[#73766e]">{automationStatus.pdf_queue?.review_required ?? 0} documents currently require human review.</p>
                      </div>
                      <div className="rounded-xl border border-[#e4e3da] bg-white p-5">
                        <h3 className="font-semibold">Subscription refresh</h3>
                        <div className="mt-3 flex items-end justify-between gap-3">
                          <p className="text-2xl font-bold tabular-nums">{automationStatus.subscription_refresh?.next_offset ?? 0} <span className="text-sm font-normal text-[#73766e]">/ {automationStatus.subscription_refresh?.expected_total ?? 0}</span></p>
                          <p className="text-xs text-[#73766e]">{automationStatus.subscription_refresh?.run_date || 'Not started'}</p>
                        </div>
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#eeeee7]">
                          <div className="h-full rounded-full bg-[#28734d]" style={{ width: (automationStatus.subscription_refresh?.expected_total ? Math.min(100, (automationStatus.subscription_refresh.next_offset / automationStatus.subscription_refresh.expected_total) * 100) : 0) + '%' }} />
                        </div>
                        <p className="mt-2 text-xs text-[#73766e]">{automationStatus.subscription_refresh?.completed_at ? 'Today's refresh completed.' : 'Refresh runs in checkpointed batches of eight IPOs.'}</p>
                        {automationStatus.subscription_refresh?.last_error && <p className="mt-2 text-xs text-red-700">{automationStatus.subscription_refresh.last_error}</p>}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#e4e3da] bg-[#f7f6f1] p-4 text-xs leading-5 text-[#666a61]">
                      IPO master records: {automationStatus.counts?.ipo_master ?? 0} · Subscription rows: {automationStatus.counts?.subscription_rows ?? 0} · Financial records: {automationStatus.counts?.financial_rows ?? 0} · Saved offer documents: {automationStatus.counts?.documents ?? 0}.
                      <p className="mt-2">Financial extraction creates review candidates only. It never automatically marks financial figures as verified.</p>
                      <p className="mt-1">Last checked: {formatDate(automationStatus.checked_at)}</p>
                    </div>
                  </>
                )}
              </section>
            )}

            {activeTab === 'Subscription Data' && (
              <section className="rounded-xl border border-[#e4e3da] bg-white p-5 sm:p-6">
                <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-xl font-bold">Subscription Data</h2>
                    <p className="mt-1 text-sm text-[#73766e]">
                      {subscriptions.length} subscription records
                    </p>
                  </div>
                  <button onClick={startNewSubscription} className={buttonClass}>
                    + Add Subscription
                  </button>
                </div>

                {subscriptionFormOpen && (
                  <form
                    onSubmit={saveSubscription}
                    className="mb-7 rounded-xl border border-[#deded5] bg-[#fafaf7] p-5"
                  >
                    <h3 className="mb-4 text-lg font-bold">
                      {editingSubscription ? 'Edit Subscription Record' : 'Add Subscription Record'}
                    </h3>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="text-sm font-medium">
                        Select IPO
                        <select
                          className={`${inputClass} mt-1`}
                          value={subscriptionForm.ipo_id}
                          onChange={(e) =>
                            setSubscriptionForm((prev) => ({ ...prev, ipo_id: e.target.value }))
                          }
                        >
                          <option value="">Unlinked / General</option>
                          {ipos.map((ipo) => (
                            <option key={ipo.id} value={ipo.id}>{ipo.company_name}</option>
                          ))}
                        </select>
                      </label>

                      <label className="text-sm font-medium">
                        Investor Category
                        <select
                          className={`${inputClass} mt-1`}
                          required
                          value={subscriptionForm.category}
                          onChange={(e) =>
                            setSubscriptionForm((prev) => ({ ...prev, category: e.target.value }))
                          }
                        >
                          <option value="Retail">Retail</option>
                          <option value="NII">NII</option>
                          <option value="QIB">QIB</option>
                          <option value="Employee">Employee</option>
                          <option value="Shareholder">Shareholder</option>
                          <option value="Total">Total</option>
                        </select>
                      </label>

                      <label className="text-sm font-medium">
                        Subscription Multiple (×)
                        <input
                          className={`${inputClass} mt-1`}
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Example: 12.45"
                          value={subscriptionForm.subscription_times}
                          onChange={(e) =>
                            setSubscriptionForm((prev) => ({
                              ...prev,
                              subscription_times: e.target.value,
                            }))
                          }
                        />
                      </label>

                      <label className="text-sm font-medium">
                        Recorded At
                        <input
                          className={`${inputClass} mt-1`}
                          type="datetime-local"
                          value={subscriptionForm.recorded_at}
                          onChange={(e) =>
                            setSubscriptionForm((prev) => ({ ...prev, recorded_at: e.target.value }))
                          }
                        />
                      </label>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-3">
                      <button disabled={saving} className={buttonClass}>
                        {saving ? 'Saving...' : 'Save Subscription'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubscriptionFormOpen(false)}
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
                        <th className="py-3 pr-4">Category</th>
                        <th className="py-3 pr-4">Subscription</th>
                        <th className="py-3 pr-4">Recorded At</th>
                        <th className="py-3 pr-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subscriptions.map((record) => (
                        <tr key={record.id} className="border-b border-[#efeee8]">
                          <td className="py-4 pr-4 font-semibold">{getIPOName(record.ipo_id)}</td>
                          <td className="py-4 pr-4">{record.category}</td>
                          <td className="py-4 pr-4">
                            {record.subscription_times === null
                              ? '—'
                              : `${record.subscription_times}×`}
                          </td>
                          <td className="py-4 pr-4">{formatDate(record.recorded_at)}</td>
                          <td className="py-4 pr-4">
                            <div className="flex gap-2">
                              <button
                                onClick={() => startEditSubscription(record)}
                                className="font-semibold text-[#28734d]"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteSubscription(record.id)}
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

                  {subscriptions.length === 0 && (
                    <p className="py-8 text-center text-sm text-[#73766e]">
                      No subscription records yet.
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
