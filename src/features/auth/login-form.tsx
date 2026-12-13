'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api-client';
import { requestEmailOtp, signInWithEmailOtp } from '@/lib/auth-api';
import { Button } from '@/components/ui/button';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [tenantSlugOverride, setTenantSlugOverride] = useState<string>();
  const tenantSlug = tenantSlugOverride ?? searchParams.get('tenantSlug') ?? '';
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [invitationToken] = useState(() =>
    typeof window === 'undefined'
      ? ''
      : (new URLSearchParams(window.location.hash.slice(1)).get(
          'invitationToken',
        ) ?? ''),
  );
  const [otpRequested, setOtpRequested] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (invitationToken) {
      const url = new URL(window.location.href);
      url.hash = '';
      window.history.replaceState(null, '', `${url.pathname}${url.search}`);
    }
  }, [invitationToken]);

  async function sendOtp() {
    setIsSubmitting(true);
    setError('');
    setMessage('');
    try {
      await requestEmailOtp(
        email.trim(),
        tenantSlug.trim(),
        invitationToken || undefined,
      );
      setOtpRequested(true);
      setMessage(
        'If your details are eligible, a one-time code has been sent to your email.',
      );
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : 'Unable to request a sign-in code. Try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!otpRequested) {
      await sendOtp();
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await signInWithEmailOtp(
        email.trim(),
        otp.trim(),
        tenantSlug.trim(),
        invitationToken || undefined,
      );
      await queryClient.invalidateQueries({ queryKey: ['auth', 'session'] });
      router.replace('/app');
    } catch (signInError) {
      setError(
        signInError instanceof ApiError
          ? signInError.message
          : 'Unable to verify the code. Request a new code and try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-10 sm:px-10 sm:py-16">
      <header className="mb-12">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          Human resources platform
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
          HUMORA HRMS
        </h1>
      </header>

      <section className="mx-auto w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl shadow-black/10 sm:p-8">
        <p className="text-sm font-medium text-accent">Secure sign in</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">
          {otpRequested ? 'Check your email' : 'Welcome back'}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Sign in with a one-time email code. No password is required.
        </p>

        <form className="mt-6 space-y-4" onSubmit={submit}>
          <label className="block space-y-2 text-sm font-medium text-slate-200">
            Tenant slug
            <input
              autoComplete="organization"
              className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2.5 text-white outline-none transition focus:border-accent"
              disabled={isSubmitting || otpRequested}
              onChange={(event) => setTenantSlugOverride(event.target.value)}
              pattern="[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?"
              required
              value={tenantSlug}
            />
          </label>

          <label className="block space-y-2 text-sm font-medium text-slate-200">
            Work email
            <input
              autoComplete="email"
              className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2.5 text-white outline-none transition focus:border-accent"
              disabled={isSubmitting || otpRequested}
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>

          {otpRequested && (
            <label className="block space-y-2 text-sm font-medium text-slate-200">
              One-time code
              <input
                autoComplete="one-time-code"
                className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2.5 tracking-[0.3em] text-white outline-none transition focus:border-accent"
                inputMode="numeric"
                maxLength={6}
                onChange={(event) =>
                  setOtp(event.target.value.replace(/\D/g, ''))
                }
                pattern="[0-9]{6}"
                required
                value={otp}
              />
            </label>
          )}

          {error && (
            <p className="text-sm text-rose-200" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="text-sm text-slate-300" role="status">
              {message}
            </p>
          )}

          <Button className="w-full justify-center" disabled={isSubmitting}>
            {isSubmitting
              ? 'Please wait…'
              : otpRequested
                ? 'Verify and sign in'
                : 'Send one-time code'}
          </Button>

          {otpRequested && (
            <button
              className="w-full text-center text-sm text-accent underline underline-offset-4 disabled:opacity-60"
              disabled={isSubmitting}
              onClick={() => void sendOtp()}
              type="button"
            >
              Resend code
            </button>
          )}
        </form>

        <p className="mt-6 text-xs leading-5 text-muted">
          Need to check service availability?{' '}
          <Link className="text-accent underline" href="/status">
            View system status
          </Link>
        </p>
      </section>
    </main>
  );
}
