
'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';
import { logError } from '@/lib/logger';

type IPO = {
  id: string;
  company_name: string;
  market: string;
  price_band: string | null;
  status: string;
  open_date: string | null;
  close_date: string | null;
};

type WatchItem = {
  id: string;
  ipo_id: string;
  note: string | null;
  created_at: string;
  ipo: IPO | null;
};

export default function WatchlistPage() {
  const [items, setItems] = useState<WatchItem[]>([]);
  const [ipos, setIpos] = useState<IPO[]>([]);
  const [userId, setUserId] = useState('');
  const [selectedIpo, setSelectedIpo] = useState('');
  const [ipoSearch, setIpoSearch] = useState('');
  const [debouncedIpoSearch, setDebouncedIpoSearch] = useState('');
  const [ipoPage, setIpoPage] = useState(0);
  const [ipoTotal, setIpoTotal] = useState(0);
  const IPO_PAGE_SIZE = 50;
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [savingNoteId, setSavingNoteId] = useState('');
  const [removingId, setRemovingId] = useState('');
  const [clearing, setClearing] = useState(false);
  const [editedNotes, setEditedNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedIpoSearch(ipoSearch.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [ipoSearch]);

  const loadWatchlist = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError('Please log in to access your watchlist.');
        setLoading(false);
        return;
      }

      setUserId(user.id);

      const [ipoResult, watchlistResult] = await Promise.all([
        (() => {
          let query = supabase
            .from('ipos')
            .select('id, company_name, market, price_band, status, open_date, close_date', { count: 'exact' })
            .eq('market', 'India')
            .eq('is_duplicate', false)
            .order('company_name', { ascending: true })
            .range(ipoPage * IPO_PAGE_SIZE, (ipoPage + 1) * IPO_PAGE_SIZE - 1);
          const term = debouncedIpoSearch.normalize('NFKC').replace(/[^a-zA-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
          if (term) query = query.ilike('company_name', `%${term}%`);
          return query;
        })(),

        supabase
          .from('watchlist')
          .select(`
            id,
            ipo_id,
            note,
            created_at,
            ipo:ipos!watchlist_ipo_id_fkey (
              id,
              company_name,
              market,
              price_band,
              status,
              open_date,
              close_date
            )
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      if (ipoResult.error) throw ipoResult.error;
      if (watchlistResult.error) throw watchlistResult.error;

      setIpos((ipoResult.data || []) as IPO[]);
      setIpoTotal(ipoResult.count || 0);
      setItems((watchlistResult.data || []) as unknown as WatchItem[]);
    } catch (err) {
      logError('watchlist.load', err);
      setError('Unable to load your watchlist. Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  }, [debouncedIpoSearch, ipoPage]);

  useEffect(() => {
    loadWatchlist();
  }, [loadWatchlist]);

  async function addItem(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (!userId) {
      setError('Please log in before adding an IPO.');
      return;
    }

    if (!selectedIpo) {
      setError('Please select an IPO.');
      return;
    }

    if (items.some((item) => item.ipo_id === selectedIpo)) {
      setError('This IPO is already in your watchlist.');
      return;
    }

    setAdding(true);

    try {
      const { data, error: insertError } = await supabase
        .from('watchlist')
        .insert({
          user_id: userId,
          ipo_id: selectedIpo,
          note: note.trim() || null,
        })
        .select(`
          id,
          ipo_id,
          note,
          created_at,
          ipo:ipos!watchlist_ipo_id_fkey (
            id,
            company_name,
            market,
            price_band,
            status,
            open_date,
            close_date
          )
        `)
        .single();

      if (insertError) throw insertError;

      setItems((current) => [
        data as unknown as WatchItem,
        ...current,
      ]);

      setSelectedIpo('');
      setNote('');
    } catch (err: unknown) {
      logError('watchlist.insert', err);

      const message =
        err instanceof Error ? err.message : '';

      setError(
        message.includes('duplicate') || message.includes('unique')
          ? 'This IPO is already in your watchlist.'
          : 'Unable to add this IPO. Please try again.'
      );
    } finally {
      setAdding(false);
    }
  }

  async function saveNote(item: WatchItem) {
    setError('');

    const updatedNote = editedNotes[item.id] ?? item.note ?? '';

    if (updatedNote.length > 1000) {
      setError('Research notes cannot exceed 1000 characters.');
      return;
    }

    setSavingNoteId(item.id);

    try {
      const { error: updateError } = await supabase
        .from('watchlist')
        .update({
          note: updatedNote.trim() || null,
        })
        .eq('id', item.id)
        .eq('user_id', userId);

      if (updateError) throw updateError;

      setItems((current) =>
        current.map((savedItem) =>
          savedItem.id === item.id
            ? { ...savedItem, note: updatedNote.trim() || null }
            : savedItem
        )
      );

      setEditedNotes((current) => {
        const updated = { ...current };
        delete updated[item.id];
        return updated;
      });
    } catch (err) {
      logError('watchlist.note_update', err);
      setError('Unable to save your research note. Please try again.');
    } finally {
      setSavingNoteId('');
    }
  }

  async function removeItem(id: string) {
    setError('');
    setRemovingId(id);

    try {
      const { error: deleteError } = await supabase
        .from('watchlist')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

      if (deleteError) throw deleteError;

      setItems((current) => current.filter((item) => item.id !== id));
    } catch (err) {
      logError('watchlist.delete', err);
      setError('Unable to remove this IPO. Please try again.');
    } finally {
      setRemovingId('');
    }
  }

  async function clearWatchlist() {
    if (!window.confirm('Remove all IPOs from your watchlist?')) return;

    setError('');
    setClearing(true);

    try {
      const { error: deleteError } = await supabase
        .from('watchlist')
        .delete()
        .eq('user_id', userId);

      if (deleteError) throw deleteError;

      setItems([]);
      setEditedNotes({});
    } catch (err) {
      logError('watchlist.clear', err);
      setError('Unable to clear your watchlist. Please try again.');
    } finally {
      setClearing(false);
    }
  }

  return (
    <main className="min-h-screen radar-interior radar-watchlist bg-[#f5f5ef] px-6 py-12 text-[#17271f]">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 border-b border-[#deded4] pb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#28734d]">
            Personal research list
          </p>

          <h1 className="text-4xl font-black tracking-tight md:text-5xl">
            IPO Watchlist
          </h1>

          <p className="mt-3 max-w-2xl text-[#686b62]">
            Keep interesting IPOs in one place. Track companies you want to
            research before making an investment decision.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
          <section className="border border-[#deded4] bg-white p-6">
            <p className="mb-6 text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
              Add to watchlist
            </p>

            <form onSubmit={addItem} className="space-y-4">
              <div>
                <label htmlFor="ipo-search" className="mb-2 block text-sm font-semibold">
                  Find an IPO
                </label>
                <input
                  id="ipo-search"
                  type="search"
                  value={ipoSearch}
                  onChange={(e) => { setIpoSearch(e.target.value); setSelectedIpo(''); setIpoPage(0); }}
                  placeholder="Type a company name…"
                  className="mb-3 w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                />
                <label htmlFor="ipo" className="mb-2 block text-sm font-semibold">
                  Select IPO
                </label>

                <select
                  id="ipo"
                  value={selectedIpo}
                  onChange={(e) => setSelectedIpo(e.target.value)}
                  className="w-full border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                  required
                  disabled={loading || adding || ipos.length === 0}
                >
                  <option value="">Choose an IPO</option>
                  {ipos.map((ipo) => (
                    <option key={ipo.id} value={ipo.id}>
                      {ipo.company_name} ({ipo.market})
                    </option>
                  ))}
                </select>

                {ipoTotal > IPO_PAGE_SIZE && (
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[#77796f]">
                    <span>{ipoPage * IPO_PAGE_SIZE + 1}–{Math.min((ipoPage + 1) * IPO_PAGE_SIZE, ipoTotal)} of {ipoTotal} IPOs</span>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setIpoPage((page) => Math.max(0, page - 1))} disabled={ipoPage === 0 || loading} className="border border-[#deded4] px-2 py-1 disabled:opacity-40">Previous</button>
                      <button type="button" onClick={() => setIpoPage((page) => page + 1)} disabled={(ipoPage + 1) * IPO_PAGE_SIZE >= ipoTotal || loading} className="border border-[#deded4] px-2 py-1 disabled:opacity-40">Next</button>
                    </div>
                  </div>
                )}
                {ipos.length === 0 && !loading && (
                  <p className="mt-2 text-xs text-[#77796f]">
                    {ipoSearch ? 'No matching IPOs found. Try another company name.' : 'No IPO records are currently available.'}
                  </p>
                )}
              </div>

              {selectedIpo && (
                <div className="border border-[#deded4] bg-[#f7f6f1] p-4">
                  {(() => {
                    const ipo = ipos.find((item) => item.id === selectedIpo);
                    if (!ipo) return null;

                    return (
                      <>
                        <p className="font-bold">{ipo.company_name}</p>
                        <p className="mt-1 text-sm text-[#686b62]">
                          {ipo.market} · {ipo.price_band || 'Price band unavailable'}
                        </p>
                        <p className="mt-1 text-xs capitalize text-[#28734d]">
                          Status: {ipo.status}
                        </p>
                      </>
                    );
                  })()}
                </div>
              )}

              <div>
                <label htmlFor="note" className="mb-2 block text-sm font-semibold">
                  Research notes (optional)
                </label>

                <textarea
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What do you want to investigate about this IPO?"
                  rows={4}
                  maxLength={1000}
                  className="w-full resize-none border border-[#deded4] bg-[#f7f6f1] px-4 py-3 outline-none focus:border-[#28734d]"
                />

                <p className="mt-1 text-right text-xs text-[#77796f]">
                  {note.length}/1000
                </p>
              </div>

              <button
                type="submit"
                disabled={adding || loading || !selectedIpo}
                className="w-full bg-[#28734d] px-5 py-3 font-bold text-white transition hover:bg-[#205d3e] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {adding ? 'Saving...' : '+ Add to watchlist'}
              </button>
            </form>
          </section>

          <section className="border border-[#deded4] bg-white p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">
                  Saved companies
                </p>

                <h2 className="mt-2 text-2xl font-bold">
                  Your watchlist
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-sm text-[#686b62]">
                  {items.length} {items.length === 1 ? 'saved' : 'saved'}
                </span>

                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={clearWatchlist}
                    disabled={clearing}
                    className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                  >
                    {clearing ? 'Clearing...' : 'Clear all'}
                  </button>
                )}
              </div>
            </div>

            {error && (
              <p role="alert" className="mb-5 border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            {loading ? (
              <div className="py-16 text-center text-sm text-[#686b62]">
                <div className="mx-auto max-w-md space-y-3" aria-label="Loading watchlist">
                  <div className="h-5 animate-pulse rounded bg-[#e8e7df]" />
                  <div className="h-16 animate-pulse rounded bg-[#e8e7df]" />
                  <div className="h-16 animate-pulse rounded bg-[#e8e7df]" />
                </div>
              </div>
            ) : items.length === 0 ? (
              <div className="border border-dashed border-[#c9c9bd] px-5 py-16 text-center">
                <p className="text-lg font-bold">
                  Your watchlist is empty
                </p>

                <p className="mt-2 text-sm text-[#686b62]">
                  Select an IPO to begin building your research list.
                </p>
              </div>
            ) : (
              <div>
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="border-b border-[#eeede5] py-5"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="break-words text-lg font-bold">
                            {item.ipo?.company_name || 'IPO unavailable'}
                          </h3>

                          {item.ipo && (
                            <span className="border border-[#deded4] px-2 py-1 text-xs text-[#686b62]">
                              {item.ipo.market}
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-sm text-[#686b62]">
                          {item.ipo?.price_band || 'Price band unavailable'}
                        </p>

                        {item.ipo && (
                          <p className="mt-1 text-xs capitalize text-[#28734d]">
                            Status: {item.ipo.status}
                          </p>
                        )}

                        <p className="mt-1 text-xs text-[#77796f]">
                          Added {new Date(item.created_at).toLocaleDateString()}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        disabled={removingId === item.id}
                        className="self-start text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                      >
                        {removingId === item.id ? 'Removing...' : 'Remove'}
                      </button>
                    </div>

                    <div className="mt-4">
                      <label
                        htmlFor={`note-${item.id}`}
                        className="mb-2 block text-sm font-semibold"
                      >
                        Research notes
                      </label>

                      <textarea
                        id={`note-${item.id}`}
                        value={editedNotes[item.id] ?? item.note ?? ''}
                        onChange={(e) =>
                          setEditedNotes((current) => ({
                            ...current,
                            [item.id]: e.target.value,
                          }))
                        }
                        maxLength={1000}
                        rows={3}
                        className="w-full resize-y border border-[#deded4] bg-[#f7f6f1] px-4 py-3 text-sm outline-none focus:border-[#28734d]"
                        placeholder="Add your research notes..."
                      />

                      <div className="mt-2 flex items-center justify-between gap-3">
                        <span className="text-xs text-[#77796f]">
                          {(editedNotes[item.id] ?? item.note ?? '').length}/1000
                        </span>

                        <button
                          type="button"
                          onClick={() => saveNote(item)}
                          disabled={
                            savingNoteId === item.id ||
                            (editedNotes[item.id] ?? item.note ?? '') ===
                              (item.note ?? '')
                          }
                          className="bg-[#28734d] px-4 py-2 text-xs font-bold text-white hover:bg-[#205d3e] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {savingNoteId === item.id ? 'Saving...' : 'Save note'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <p className="mt-8 text-xs leading-6 text-[#77796f]">
          Your watchlist and research notes are saved to your account.
          Only you can access and manage your own saved entries.
        </p>
      </div>
    </main>
  );
}
