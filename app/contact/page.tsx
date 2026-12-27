'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

const inputClass = 'mt-2 w-full border border-[#d8d8cc] bg-white px-4 py-3 text-sm text-[#20251f] outline-none transition focus:border-[#28734d]';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General question');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (website) { setSuccess(true); return; }
    if (message.trim().length < 10) { setError('Please add a little more detail so we can understand your request.'); return; }
    setSubmitting(true);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const { error: insertError } = await supabase.from('contact_requests').insert({
        user_id: authData.user?.id ?? null,
        name: name.trim(),
        email: email.trim(),
        topic,
        message: message.trim(),
      });
      if (insertError) throw insertError;
      setSuccess(true);
      setName('');
      setEmail('');
      setMessage('');
      setTopic('General question');
    } catch {
      setError('We could not submit your request. Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen radar-interior bg-[#f7f6f1] px-6 py-16 text-[#20251f]">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <section>
          <p className="text-xs font-bold uppercase tracking-[2.5px] text-[#28734d]">IPO RADAR / Support</p>
          <h1 className="mt-5 text-5xl font-black tracking-tight sm:text-6xl">Talk to us<span className="text-[#28734d]">.</span></h1>
          <p className="mt-6 max-w-md text-base leading-7 text-[#686b62]">Send a question, report incorrect IPO information, or request help with your account or personal information.</p>
          <div className="mt-10 border-l-2 border-[#28734d] bg-white p-5">
            <p className="font-bold">Please keep sensitive details private.</p>
            <p className="mt-2 text-sm leading-6 text-[#686b62]">Never include your PAN, bank account, UPI PIN, card details, broker password or demat credentials.</p>
          </div>
          <div className="mt-8 space-y-3 text-sm text-[#686b62]">
            <p>For IPO data corrections, include the company name and a link to the official filing or exchange page.</p>
            <p>For account deletion requests, use the privacy / account deletion topic. Requests are reviewed manually.</p>
            <Link href="/privacy" className="inline-block font-semibold text-[#28734d] underline">Read the Privacy Policy</Link>
          </div>
        </section>

        <section className="border border-[#deded4] bg-white p-6 sm:p-9">
          {success ? (
            <div role="status" className="py-10">
              <p className="text-xs font-bold uppercase tracking-[2px] text-[#28734d]">Message received</p>
              <h2 className="mt-4 text-3xl font-black">Thanks for reaching out.</h2>
              <p className="mt-4 text-sm leading-7 text-[#686b62]">Your request has been saved securely for the IPO RADAR team to review.</p>
              <button type="button" onClick={() => setSuccess(false)} className="mt-7 border border-[#28734d] px-5 py-3 text-sm font-bold text-[#28734d]">Send another request</button>
            </div>
          ) : (
            <form onSubmit={submitRequest} className="space-y-5">
              <div>
                <label htmlFor="contact-name" className="text-xs font-bold uppercase tracking-wider text-[#686b62]">Your name</label>
                <input id="contact-name" className={inputClass} value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required autoComplete="name" />
              </div>
              <div>
                <label htmlFor="contact-email" className="text-xs font-bold uppercase tracking-wider text-[#686b62]">Email address</label>
                <input id="contact-email" type="email" className={inputClass} value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required autoComplete="email" />
              </div>
              <div>
                <label htmlFor="contact-topic" className="text-xs font-bold uppercase tracking-wider text-[#686b62]">What is this about?</label>
                <select id="contact-topic" className={inputClass} value={topic} onChange={(event) => setTopic(event.target.value)}>
                  <option>General question</option>
                  <option>Data correction</option>
                  <option>Privacy / account deletion</option>
                  <option>Bug report</option>
                </select>
              </div>
              <div>
                <label htmlFor="contact-message" className="text-xs font-bold uppercase tracking-wider text-[#686b62]">Message</label>
                <textarea id="contact-message" className={inputClass + ' min-h-36 resize-y'} value={message} onChange={(event) => setMessage(event.target.value)} minLength={10} maxLength={3000} required placeholder="Tell us how we can help..." />
                <p className="mt-2 text-xs text-[#92938a]">{message.length}/3000 characters</p>
              </div>
              <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
                <label htmlFor="contact-website">Leave this field empty</label>
                <input id="contact-website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
              </div>
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <button type="submit" disabled={submitting} className="w-full bg-[#28734d] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#205c3d] disabled:opacity-60">{submitting ? 'Sending…' : 'Send message'}</button>
              <p className="text-xs leading-5 text-[#92938a]">Your message is stored for the site team to review. See the <Link href="/privacy" className="underline">Privacy Policy</Link> for details.</p>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
