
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
  source_url: string | null;
  recorded_at: string | null;
  last_seen_at?: string | null;
  verified_at: string | null;
  data_status: string;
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

async function fetchAllRows(table: string, orderColumn: string): Promise<{ data: any[] | null; error: any }> {
  const client = supabase as any;
  const rows: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client
      .from(table)
      .select('*')
      .order(orderColumn, { ascending: false })
      .range(from, from + 999);
    if (error) return { data: null, error };
    rows.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return { data: rows, error: null };
}

function formatDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}

type BulkGMPPreviewRow = {
  rowNumber: number;
  ipo_id: string | null;
  ipo_name: string;
  gmp_value: number | null;
  source: string;
  source_url: string | null;
  recorded_at: string | null;
  error: string | null;
};

function parseGMPBulkText(input: string): string[][] {
  const delimiter = input.split(/\r?\n/, 1)[0]?.includes("\t") ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (char === '"' && quoted && input[i + 1] === '"') { cell += '"'; i += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === delimiter && !quoted) { row.push(cell.trim()); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && input[i + 1] === "\n") i += 1;
      row.push(cell.trim()); cell = "";
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
    } else cell += char;
  }
  row.push(cell.trim());
  if (row.some((value) => value !== "")) rows.push(row);
  return rows;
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
  const [financialFormOpen, setFinancialFormOpen] = useState(false);
  const [editingFinancial, setEditingFinancial] = useState<string | null>(null);
  const [financialForm, setFinancialForm] = useState({ ipo_id: '', financial_year: '', revenue: '', profit: '', assets: '', liabilities: '', net_worth: '', financial_scope: 'consolidated', period_end: '', period_type: 'annual', statement_status: 'audited', document_type: 'RHP', document_page: '', currency: 'INR', unit: 'INR crore', notes: '', source_name: '', source_url: '' });

  const [ipoFormOpen, setIpoFormOpen] = useState(false);
  const [editingIPO, setEditingIPO] = useState<string | null>(null);
  const [ipoForm, setIpoForm] = useState<IPOForm>(emptyIPO);
  const [ipoSearch, setIpoSearch] = useState('');
  const [ipoFilter, setIpoFilter] = useState('all');

  const [gmpBulkText, setGmpBulkText] = useState("");
  const [gmpBulkPreview, setGmpBulkPreview] = useState<BulkGMPPreviewRow[]>([]);
  const [gmpBulkSaving, setGmpBulkSaving] = useState(false);
  const [gmpFormOpen, setGmpFormOpen] = useState(false);
  const [editingGMP, setEditingGMP] = useState<string | null>(null);
  const [gmpForm, setGmpForm] = useState({
    ipo_id: '',
    gmp_value: '',
    source: '',
    source_url: '',
    recorded_at: localDateTime(),
    data_status: 'unverified',
  });

  const [subscriptionFormOpen, setSubscriptionFormOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<string | null>(null);
  const [subscriptionForm, setSubscriptionForm] = useState({
    ipo_id: '',
    category: 'Retail',
    subscription_times: '',
    recorded_at: localDateTime(),
  });

  async function loadData() {
    setLoading(true);
    setError('');

    const [ipoResult, gmpResult, subscriptionResult, financialResult] = await Promise.all([
      fetchAllRows('ipos', 'created_at'),
      fetchAllRows('ipo_gmp', 'recorded_at'),
      fetchAllRows('ipo_subscriptions', 'recorded_at'),
      fetchAllRows('ipo_financials', 'financial_year'),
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
      source_url: '',
      recorded_at: localDateTime(),
      data_status: 'unverified',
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
      source_url: gmp.source_url || '',
      recorded_at: localDateTime(gmp.recorded_at),
      data_status: gmp.data_status || 'unverified',
    });
    setGmpFormOpen(true);
    setError('');
    setSuccess('');
  }

  async function saveGMP(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!gmpForm.ipo_id || gmpForm.gmp_value.trim() === '' || !Number.isFinite(Number(gmpForm.gmp_value)) || Math.abs(Number(gmpForm.gmp_value)) > 10000) {
      setError('Select an IPO and enter a valid GMP value within ₹10,000 per share.');
      return;
    }

    if (!gmpForm.source.trim()) {
      setError('Enter the name of the source for this GMP observation.');
      return;
    }

    if (!gmpForm.recorded_at || Number.isNaN(new Date(gmpForm.recorded_at).getTime())) {
      setError('Enter a valid date and time for this GMP observation.');
      return;
    }

    if (gmpForm.source_url.trim()) {
      try {
        const parsed = new URL(gmpForm.source_url.trim());
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
      } catch {
        setError('Enter a valid HTTP or HTTPS source URL.');
        return;
      }
    }

    setSaving(true);
    setError('');
    setSuccess('');

    const payload = {
      ipo_id: gmpForm.ipo_id,
      gmp_value: Number(gmpForm.gmp_value),
      source: gmpForm.source.trim() || null,
      source_url: gmpForm.source_url.trim() || null,
      data_status: gmpForm.data_status,
      verified_at: gmpForm.data_status === 'source_checked' ? new Date().toISOString() : null,
      recorded_at: gmpForm.recorded_at
        ? new Date(gmpForm.recorded_at).toISOString()
        : new Date().toISOString(),
      last_seen_at: gmpForm.recorded_at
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

  function previewBulkGMP() {
    const rows = parseGMPBulkText(gmpBulkText);
    const seenInPaste = new Set<string>();
    const preview: BulkGMPPreviewRow[] = rows.map((cells, index) => {
      const [ipoInput = "", valueInput = "", sourceInput = "", urlInput = "", dateInput = ""] = cells;
      const rowNumber = index + 1;
      if (rowNumber === 1 && /^(ipo( name)?|company( name)?|slug)$/i.test(ipoInput.trim())) {
        return { rowNumber, ipo_id: null, ipo_name: ipoInput, gmp_value: null, source: "", source_url: null, recorded_at: null, error: "Header row" };
      }
      const matchedIPO = ipos.find((ipo) =>
        ipo.company_name.trim().toLowerCase() === ipoInput.trim().toLowerCase() ||
        (ipo.slug || "").trim().toLowerCase() === ipoInput.trim().toLowerCase()
      );
      const value = valueInput.trim() === "" ? NaN : Number(valueInput);
      let error: string | null = null;
      if (!matchedIPO) error = "IPO name or slug not found";
      else if (!Number.isFinite(value) || Math.abs(value) > 10000) error = "Invalid GMP value (maximum absolute value ₹10,000)";
      else if (!sourceInput.trim()) error = "Source name is required";
      let sourceUrl: string | null = urlInput.trim() || null;
      if (!error && sourceUrl) {
        try {
          const parsed = new URL(sourceUrl);
          if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
        } catch { error = "Invalid source URL"; }
      }
      const date = dateInput.trim() ? new Date(dateInput.trim()) : new Date();
      if (!error && Number.isNaN(date.getTime())) error = "Invalid recorded-at date";
      const recordedAt = Number.isNaN(date.getTime()) ? null : date.toISOString();
      if (!error && matchedIPO && recordedAt) {
        const duplicate = gmps.some((existing) =>
          existing.ipo_id === matchedIPO.id &&
          (existing.source || "").trim().toLowerCase() === sourceInput.trim().toLowerCase() &&
          existing.recorded_at && new Date(existing.recorded_at).getTime() === date.getTime()
        );
        if (duplicate) error = "Duplicate source + timestamp already exists";
        const pasteKey = `${matchedIPO.id}|${sourceInput.trim().toLowerCase()}|${date.getTime()}`;
        if (!error && seenInPaste.has(pasteKey)) error = "Duplicate row in this paste";
        if (!error) seenInPaste.add(pasteKey);
      }
      return {
        rowNumber, ipo_id: matchedIPO?.id || null, ipo_name: matchedIPO?.company_name || ipoInput,
        gmp_value: Number.isFinite(value) ? value : null, source: sourceInput.trim(),
        source_url: sourceUrl, recorded_at: recordedAt, error,
      };
    }).filter((row) => row.error !== "Header row");
    setGmpBulkPreview(preview);
    setError("");
    setSuccess("");
  }

  async function importBulkGMP() {
    const validRows = gmpBulkPreview.filter((row) => !row.error && row.ipo_id && row.gmp_value !== null && row.recorded_at);
    if (!validRows.length) { setError("There are no valid GMP rows to import."); return; }
    setGmpBulkSaving(true);
    setError("");
    setSuccess("");
    const payload = validRows.map((row) => ({
      ipo_id: row.ipo_id,
      gmp_value: row.gmp_value,
      source: row.source,
      source_url: row.source_url,
      recorded_at: row.recorded_at,
      last_seen_at: row.recorded_at,
      data_status: "unverified",
      verified_at: null,
    }));
    const { error: insertError } = await supabase.from("ipo_gmp").insert(payload);
    if (insertError) setError("Bulk GMP import failed: " + insertError.message);
    else {
      setSuccess(`${validRows.length} GMP observations imported successfully.`);
      setGmpBulkText("");
      setGmpBulkPreview([]);
      await loadData();
    }
    setGmpBulkSaving(false);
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
  const gmpSourceGroups = gmps.reduce<Record<string, GMP[]>>((groups, record) => {
    if (!record.ipo_id) return groups;
    (groups[record.ipo_id] ||= []).push(record);
    return groups;
  }, {});
  const gmpSourceComparisons = Object.entries(gmpSourceGroups)
    .map(([ipoId, rows]) => {
      const latestBySource = new Map<string, GMP>();
      [...rows].sort((a, b) => new Date(b.recorded_at || 0).getTime() - new Date(a.recorded_at || 0).getTime()).forEach((row) => {
        const key = (row.source || 'Unspecified source').trim().toLowerCase();
        if (!latestBySource.has(key)) latestBySource.set(key, row);
      });
      const values = Array.from(latestBySource.values()).filter((row) => row.gmp_value != null && Number.isFinite(Number(row.gmp_value)) && Math.abs(Number(row.gmp_value)) <= 10000).map((row) => Number(row.gmp_value));
      return { ipoId, sources: latestBySource.size, values, low: values.length ? Math.min(...values) : null, high: values.length ? Math.max(...values) : null };
    })
    .filter((item) => item.sources > 1)
    .sort((a, b) => b.sources - a.sources);

  return (
    <main className="min-h-screen radar-interior radar-admin bg-[#f7f6f1] px-4 py-8 text-[#20251f] sm:px-6 lg:px-10">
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
            <Link
              href="/admin/control-centre"
              className={buttonClass}
            >
              Control Centre →
            </Link>
            <Link
              href="/admin/data-review"
              className={buttonClass}
            >
              Data Quality Review →
            </Link>
            <Link
              href="/admin/field-review"
              className={buttonClass}
            >
              Field Completeness →
            </Link>
            <button onClick={loadData} className={secondaryButton}>
              Refresh data
            </button>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2 border-b border-[#deded5] pb-4">
          {['Overview', 'IPO Listings', 'Financials', 'GMP Management', 'Subscription Data'].map((tab) => (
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
                    <p className="mt-1 text-sm text-[#73766e]">{gmps.length} GMP observations · internal source review</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href="/admin/gmp-sources" className={secondaryButton}>Manage GMP Sources</Link>
                    <button onClick={startNewGMP} disabled={ipos.length === 0} className={buttonClass}>
                      + Add GMP Record
                    </button>
                  </div>
                </div>

                <div className="mb-6 rounded-xl border border-[#deded5] bg-[#fafaf7] p-4">
                  <h3 className="font-semibold">Source comparison checks</h3>
                  <p className="mt-1 text-xs leading-5 text-[#73766e]">For each IPO, this compares the latest observation recorded from each named source. It does not verify that a source is accurate.</p>
                  {gmpSourceComparisons.length ? (
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {gmpSourceComparisons.map((item) => (
                        <div key={item.ipoId} className="rounded-lg border border-[#e4e3da] bg-white p-3">
                          <p className="text-sm font-semibold">{getIPOName(item.ipoId)}</p>
                          <p className="mt-1 text-xs text-[#73766e]">{item.sources} distinct sources · {item.values.length} numeric observations</p>
                          <p className="mt-2 text-sm tabular-nums">{item.low == null ? 'No numeric values' : `₹${item.low.toLocaleString('en-IN')} – ₹${item.high!.toLocaleString('en-IN')}`}</p>
                          {item.values.length > 1 && <p className="mt-1 text-[11px] text-[#a16b36]">Range only; values may have different timestamps.</p>}
                        </div>
                      ))}
                    </div>
                  ) : <p className="mt-3 text-sm text-[#73766e]">No IPO currently has observations from more than one source.</p>}
                </div>

                <div className="mb-6 rounded-xl border border-[#deded5] bg-[#fafaf7] p-4">
                  <h3 className="font-semibold">Bulk GMP import</h3>
                  <p className="mt-1 text-xs leading-5 text-[#73766e]">Paste CSV or tab-separated rows in this order: IPO name or slug, GMP value, source name, source URL, recorded-at date/time. The date/time is optional and defaults to now. Add a header row if helpful.</p>
                  <textarea
                    className={`${inputClass} mt-3 min-h-28 font-mono text-xs`}
                    value={gmpBulkText}
                    onChange={(event) => { setGmpBulkText(event.target.value); setGmpBulkPreview([]); }}
                    placeholder={"IPO name, GMP, Source, Source URL, Recorded at\nExample Industries, 45, Website A, https://example.com/ipo, 2026-12-16T14:30:00"}
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={previewBulkGMP} disabled={!gmpBulkText.trim()} className={secondaryButton}>Preview rows</button>
                    {gmpBulkPreview.some((row) => !row.error) && (
                      <button type="button" onClick={importBulkGMP} disabled={gmpBulkSaving} className={buttonClass}>
                        {gmpBulkSaving ? "Importing..." : `Import ${gmpBulkPreview.filter((row) => !row.error).length} valid rows`}
                      </button>
                    )}
                  </div>
                  {gmpBulkPreview.length > 0 && (
                    <div className="mt-4 overflow-x-auto">
                      <p className="mb-2 text-xs font-semibold">{gmpBulkPreview.filter((row) => !row.error).length} valid · {gmpBulkPreview.filter((row) => row.error).length} skipped</p>
                      <table className="w-full min-w-[700px] text-left text-xs">
                        <thead><tr className="border-b border-[#deded5] text-[#73766e]"><th className="py-2 pr-3">Row</th><th className="py-2 pr-3">IPO</th><th className="py-2 pr-3">GMP</th><th className="py-2 pr-3">Source</th><th className="py-2 pr-3">Recorded at</th><th className="py-2">Validation</th></tr></thead>
                        <tbody>{gmpBulkPreview.map((row) => (
                          <tr key={row.rowNumber} className="border-b border-[#e9e8e1]">
                            <td className="py-2 pr-3">{row.rowNumber}</td>
                            <td className="py-2 pr-3">{row.ipo_name || "—"}</td>
                            <td className="py-2 pr-3">{row.gmp_value === null ? "—" : `₹${row.gmp_value}`}</td>
                            <td className="py-2 pr-3">{row.source || "—"}</td>
                            <td className="py-2 pr-3">{row.recorded_at ? formatDate(row.recorded_at) : "—"}</td>
                            <td className={`py-2 ${row.error ? "text-red-600" : "text-[#28734d]"}`}>{row.error || "Ready"}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                  )}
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
                        Source Name
                        <input
                          className={`${inputClass} mt-1`}
                          required
                          value={gmpForm.source}
                          onChange={(e) => setGmpForm((prev) => ({ ...prev, source: e.target.value }))}
                          placeholder="Name of the website / publication"
                        />
                      </label>

                      <label className="text-sm font-medium">
                        Source URL
                        <input
                          className={`${inputClass} mt-1`}
                          type="url"
                          value={gmpForm.source_url}
                          onChange={(e) => setGmpForm((prev) => ({ ...prev, source_url: e.target.value }))}
                          placeholder="https://..."
                        />
                      </label>

                      <label className="text-sm font-medium">
                        Record Status
                        <select
                          className={`${inputClass} mt-1`}
                          value={gmpForm.data_status}
                          onChange={(e) => setGmpForm((prev) => ({ ...prev, data_status: e.target.value }))}
                        >
                          <option value="unverified">Unverified</option>
                          <option value="source_checked">Source checked</option>
                          <option value="stale">Stale</option>
                          <option value="disputed">Disputed</option>
                        </select>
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
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 pr-4">Recorded At</th>
                        <th className="py-3 pr-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {gmps.map((gmp) => (
                        <tr key={gmp.id} className="border-b border-[#efeee8]">
                          <td className="py-4 pr-4 font-semibold">{getIPOName(gmp.ipo_id)}</td>
                          <td className="py-4 pr-4">{gmp.gmp_value === null ? '—' : `₹${gmp.gmp_value}`}</td>
                          <td className="py-4 pr-4">{gmp.source_url ? <a href={gmp.source_url} target="_blank" rel="noopener noreferrer" className="text-[#28734d] underline">{gmp.source || 'Open source'}</a> : gmp.source || '—'}</td>
                          <td className="py-4 pr-4">{gmp.data_status || 'unverified'}</td>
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
