'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

type AuthExperienceProps = { initialMode?: 'login' | 'signup' };

export default function AuthExperience({ initialMode = 'login' }: AuthExperienceProps) {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [resetSending, setResetSending] = useState(false);

  function switchMode(next: 'login' | 'signup') {
    setMode(next);
    setError('');
    setMessage('');
  }

  function getDestination() {
    const requested = new URLSearchParams(window.location.search).get('next');
    if (!requested) return '/dashboard';

    try {
      // Resolve and validate the destination instead of trusting a leading slash.
      // URL parsing also normalizes backslashes, preventing protocol-relative redirects.
      const destination = new URL(requested, window.location.origin);
      if (destination.origin !== window.location.origin) return '/dashboard';
      return `${destination.pathname}${destination.search}${destination.hash}`;
    } catch {
      return '/dashboard';
    }
  }

  async function handlePasswordReset() {
    setError('');
    setMessage('');
    if (!email.trim()) {
      setError('Enter your email address first, then choose Forgot password.');
      return;
    }
    if (resetSending) return;
    setResetSending(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) throw resetError;
      setMessage('If an account exists for this email, a password reset link will be sent. Check your inbox.');
    } catch {
      setError('We could not send a reset link right now. Please try again shortly.');
    } finally {
      setResetSending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError('');
    setMessage('');

    if (mode === 'signup') {
      if (password.length < 8) return setError('Password must contain at least 8 characters.');
      if (password !== confirmPassword) return setError('Your passwords do not match.');
      if (!name.trim()) return setError('Please enter your full name.');
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/login`,
          },
        });
        if (authError) throw authError;
        if (data.session) {
          router.push(getDestination());
          router.refresh();
        } else {
          setMessage('Your account is ready. Check your email to confirm your address, then sign in.');
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        router.push(getDestination());
        router.refresh();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={`auth-experience ${mode === 'signup' ? 'is-signup' : 'is-login'}`}>
      <div className="auth-frame">
        <section className="auth-visual" aria-label="IPO RADAR introduction">
          <Link href="/" className="auth-wordmark">IPO<span>RADAR</span></Link>
          <div className="auth-visual-copy">
            <p className="auth-kicker">{mode === 'login' ? 'YOUR INVESTOR WORKSPACE' : 'A CLEARER VIEW OF EVERY IPO'}</p>
            <h1>{mode === 'login' ? <>See the opportunity.<br /><em>Understand</em> the risk.</> : <>Research with<br /><em>confidence.</em></>}</h1>
            <p>{mode === 'login'
              ? 'Your Indian IPO research, market updates and investing tools — together in one place.'
              : 'Build your watchlist, follow upcoming issues and keep your IPO research organised.'}</p>
          </div>
          <div className="auth-orb auth-orb-one" />
          <div className="auth-orb auth-orb-two" />
          <div className="auth-orb auth-orb-three" />
          <div className="auth-visual-foot"><span>RESEARCH. UNDERSTAND. TRACK.</span><span>INDIA IPO MARKET</span></div>
        </section>

        <section className="auth-form-side">
          <div className="auth-form-inner">
            <div className="auth-mobile-brand"><Link href="/" className="auth-wordmark">IPO<span>RADAR</span></Link></div>
            <p className="auth-form-kicker">{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</p>
            <h2>{mode === 'login' ? 'Good to see you.' : 'Create your account.'}</h2>
            <p className="auth-form-intro">{mode === 'login'
              ? 'Sign in to continue to your investor workspace.'
              : 'A few details and your IPO research workspace is ready.'}</p>

            <div className="auth-mode-switch" role="tablist" aria-label="Choose account action">
              <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>Log in</button>
              <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => switchMode('signup')}>Create account</button>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              {mode === 'signup' && <label>Full name<input value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" autoComplete="name" maxLength={100} required disabled={loading} /></label>}
              <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required disabled={loading} /></label>
              <label>Password<input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={mode === 'signup' ? 8 : 6} required disabled={loading} /></label>
              {mode === 'signup' && <label>Confirm password<input type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Enter your password again" autoComplete="new-password" minLength={8} required disabled={loading} /></label>}
              <label className="auth-show-password"><input type="checkbox" checked={showPassword} onChange={e => setShowPassword(e.target.checked)} disabled={loading} /> Show password</label>
              {mode === 'login' && <button type="button" onClick={() => void handlePasswordReset()} disabled={resetSending || loading} className="-mt-2 text-left text-xs font-semibold text-[#28734d] underline underline-offset-2 disabled:opacity-50">{resetSending ? 'Sending reset link…' : 'Forgot password?'}</button>}
              {error && <p className="auth-feedback auth-error" role="alert">{error}</p>}
              {message && <p className="auth-feedback auth-success" role="status" aria-live="polite">{message}</p>}
              <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Please wait…' : mode === 'login' ? 'Sign in to IPO RADAR' : 'Create my account'}<span aria-hidden="true">↗</span></button>
            </form>

            <p className="auth-secure-note"><span aria-hidden="true">✳</span> Secure account access powered by Supabase.</p>
            <Link href="/" className="auth-back-link">← Back to IPO RADAR</Link>
          </div>
        </section>
      </div>
      <p className="auth-disclaimer">Market information is for research purposes and is not investment advice.</p>
    </main>
  );
}
