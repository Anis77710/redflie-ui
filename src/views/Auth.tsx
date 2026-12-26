'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Languages, Mail } from 'lucide-react';
import { RouteLink, useApp } from '@/ui/state';
import { Alert, Brand, Button, Field, Password } from '@/ui/kit';
import { previewAdapter } from '@/services/preview';
import { generate, offer, type Role } from '@/services/core';
import { Poster } from './Creative';
import './profile.css';

export default function Auth() {
  const { path, auth, query, preview, t } = useApp();
  const register = path === '/register',
    forgot = path === '/forgot-password',
    reset = path === '/reset-password',
    login = path === '/login';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [verify, setVerify] = useState('');
  const [terms, setTerms] = useState(false);
  const [seen, setSeen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [time, setTime] = useState(0);
  const touch = (s: string) => setSeen((list) => (list.includes(s) ? list : [...list, s]));
  const emailGood = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const passwordGood = pw.length >= 8 && pw.length <= 128;
  const valid =
    (reset || emailGood) &&
    (forgot || passwordGood) &&
    (!reset || pw === verify) &&
    (!register || (!!name.trim() && terms));
  const strength = !passwordGood ? 0 : pw.length >= 12 && /\d/.test(pw) && /[^\w]/.test(pw) ? 2 : 1;
  const title = success
    ? forgot
      ? 'Check your inbox'
      : 'Password reset preview'
    : login
      ? 'Welcome back'
      : register
        ? 'Create your workspace'
        : forgot
          ? 'Forgot your password?'
          : 'Choose a new password';
  const sub = login
    ? 'Sign in to your Redflie workspace.'
    : register
      ? 'Start free. No card needed.'
      : forgot
        ? 'Enter the email you use for Redflie.'
        : 'Use a password that you don’t use anywhere else.';
  useEffect(() => {
    if (!time) return;
    const h = setTimeout(() => setTime((t) => Math.max(0, t - 1)), 1000);
    return () => clearTimeout(h);
  }, [time]);
  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError('');
    try {
      if (login || register)
        await auth(login ? 'login' : 'register', {
          name,
          email,
          password: pw,
          terms,
          plan: query.get('plan') || 'FREE',
        });
      else {
        if (forgot) {
          await previewAdapter.passwordReset(email);
          setTime(30);
        } else await previewAdapter.resetPassword(pw);
        setSuccess(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }
  const next = query.get('next') ? '?next=' + encodeURIComponent(query.get('next')!) : '';
  return (
    <main id="content" className="auth-wrap">
      <aside className="auth-story">
        <Brand href="/?site=1" />
        <div className="sample-poster">
          <Poster art={generate(offer, 'ne', 0, 'Himalayan Threads')} />
        </div>
        <div className="auth-message">
          <span className="row">
            <Languages size={18} />
            नेपाली + English
          </span>
          <h2>
            Local stories.
            <br />
            Made to be shared.
          </h2>
        </div>
      </aside>
      <div className="auth-main">
        <div className="auth-form">
          <div className="auth-logo">
            <Brand href="/?site=1" />
          </div>
          {success && <span className="icon-tile mb-4">{forgot ? <Mail /> : <CheckCircle2 />}</span>}
          <h1>{t(title)}</h1>
          {!success && <p className="muted mt-2 mb-6">{sub}</p>}
          {success ? (
            <div className="flow mt-5">
              <Alert tone="warn">
                {forgot
                  ? 'Email delivery is coming soon. This is the reset email preview; nothing was sent to ' +
                    email +
                    '.'
                  : 'Password updates are coming soon. This preview has not changed your account.'}
              </Alert>
              {forgot && (
                <>
                  <Button href="/reset-password">Preview reset form</Button>
                  <Button
                    variant="outline"
                    disabled={time > 0}
                    title={time ? 'Wait for the cooldown to end' : 'Preview sending again'}
                    busy={busy ? 'Preparing…' : ''}
                    onClick={() => submit()}
                  >
                    Resend email{time ? ` (${time}s)` : ''}
                  </Button>
                </>
              )}
              <Button href="/login" variant={forgot ? 'ghost' : 'primary'}>
                {forgot ? 'Back to sign in' : 'Sign in'}
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="flow">
              {(reset || forgot) && (
                <Alert tone="warn">
                  Coming soon · This previews the reset flow without sending mail or changing your
                  password.
                </Alert>
              )}
              {register && (
                <Field
                  label="Full name"
                  error={seen.includes('name') && !name.trim() ? 'Tell us your name.' : ''}
                >
                  <input
                    value={name}
                    onBlur={() => touch('name')}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    placeholder="Anisha Gurung"
                    maxLength={100}
                    required
                  />
                </Field>
              )}
              {!reset && (
                <Field
                  label="Email"
                  error={seen.includes('email') && !emailGood ? 'Enter a valid email address.' : ''}
                >
                  <input
                    type="email"
                    value={email}
                    onBlur={() => touch('email')}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                  />
                </Field>
              )}
              {!forgot && (
                <Field
                  label={reset ? 'New password' : 'Password'}
                  error={seen.includes('password') && !passwordGood ? 'Use 8 to 128 characters.' : ''}
                >
                  <Password
                    autoComplete={login ? 'current-password' : 'new-password'}
                    value={pw}
                    onChange={setPw}
                    onBlur={() => touch('password')}
                  />
                </Field>
              )}
              {(register || reset) && pw && (
                <div className="password-meter" data-level={strength}>
                  <i />
                  <i />
                  <i />
                  <small>{['Weak', 'Fair', 'Strong'][strength]}</small>
                </div>
              )}
              {reset && (
                <Field
                  label="Confirm password"
                  error={seen.includes('verify') && pw !== verify ? 'Passwords don’t match.' : ''}
                >
                  <Password value={verify} onChange={setVerify} onBlur={() => touch('verify')} />
                </Field>
              )}
              {login && (
                <div className="text-right">
                  <RouteLink href="/forgot-password" className="text-link">
                    {t('Forgot password?')}
                  </RouteLink>
                </div>
              )}
              {register && (
                <div className="row">
                  <input
                    id="terms"
                    type="checkbox"
                    checked={terms}
                    onChange={(e) => setTerms(e.target.checked)}
                  />
                  <label htmlFor="terms">
                    I agree to the{' '}
                    <RouteLink target="_blank" className="text-link" href="/terms">
                      Terms
                    </RouteLink>{' '}
                    and{' '}
                    <RouteLink className="text-link" href="/privacy" target="_blank">
                      Privacy Policy
                    </RouteLink>
                    .
                  </label>
                </div>
              )}
              {error && <Alert tone="error">{error}</Alert>}
              <Button
                type="submit"
                end={ArrowRight}
                size="lg"
                busy={
                  busy
                    ? login
                      ? 'Signing in…'
                      : register
                        ? 'Creating workspace…'
                        : forgot
                          ? 'Preparing…'
                          : 'Updating…'
                    : ''
                }
                disabled={!valid}
              >
                {login
                  ? 'Sign in'
                  : register
                    ? 'Create workspace'
                    : forgot
                      ? 'Send reset link'
                      : 'Update password'}
              </Button>
              {forgot || reset ? (
                <Button icon={ArrowLeft} variant="ghost" href="/login">
                  Back to sign in
                </Button>
              ) : (
                <p className="muted text-center">
                  {login ? 'New to Redflie? ' : 'Already have a workspace? '}
                  <a className="text-link" href={(login ? '/register' : '/login') + next}>
                    {login ? 'Create a workspace' : 'Sign in'}
                  </a>
                </p>
              )}
              {login && (
                <div className="preview-roles">
                  <div className="eyebrow">Explore with sample data</div>
                  <div className="actions">
                    {['BUSINESS', 'CREATOR', 'CONSUMER', 'ADMIN'].map((r, i) => (
                      <button key={r} type="button" className="chip" onClick={() => preview(r as Role)}>
                        {['Business', 'Creator', 'Shopper', 'Admin'][i]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </form>
          )}
          <RouteLink href="/?site=1" className="auth-back">
            <ArrowLeft size={15} />
            Back to Redflie
          </RouteLink>
        </div>
      </div>
    </main>
  );
}
