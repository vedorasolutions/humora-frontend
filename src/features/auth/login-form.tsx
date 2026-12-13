'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api-client';
import {
  getSession,
  requestEmailOtp,
  requestPlatformEmailOtp,
  signInWithEmailOtp,
  signInWithPlatformEmailOtp,
} from '@/lib/auth-api';
import { Button } from '@/components/ui/button';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [authScope, setAuthScope] = useState<'TENANT' | 'PLATFORM'>(() =>
    searchParams.get('scope') === 'platform' ? 'PLATFORM' : 'TENANT',
  );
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

  function changeAuthScope(scope: 'TENANT' | 'PLATFORM') {
    setAuthScope(scope);
    setOtp('');
    setOtpRequested(false);
    setMessage('');
    setError('');
  }

  useEffect(() => {
    if (invitationToken) {
      const url = new URL(window.location.href);
      url.hash = '';
      window.history.replaceState(null, '', `${url.pathname}${url.search}`);
    }
  }, [invitationToken]);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const session = await getSession();
        if (!active || !session || invitationToken) return;
        if (
          session.session.scope === 'PLATFORM' ||
          session.session.scope === 'TENANT'
        ) {
          queryClient.setQueryData(['auth', 'session'], session);
          router.replace(
            session.session.scope === 'PLATFORM' ? '/platform' : '/app',
          );
          return;
        }
      } catch (restoreError) {
        if (active) {
          setError(
            restoreError instanceof ApiError
              ? restoreError.message
              : 'Unable to restore your session. Try again.',
          );
        }
      }
    }
    void restoreSession();
    return () => {
      active = false;
    };
  }, [invitationToken, queryClient, router]);

  async function sendOtp() {
    setIsSubmitting(true);
    setError('');
    setMessage('');
    try {
      if (authScope === 'PLATFORM') {
        await requestPlatformEmailOtp(email.trim());
      } else {
        await requestEmailOtp(
          email.trim(),
          tenantSlug.trim(),
          invitationToken || undefined,
        );
      }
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
      if (authScope === 'PLATFORM') {
        await signInWithPlatformEmailOtp(email.trim(), otp.trim());
      } else {
        await signInWithEmailOtp(
          email.trim(),
          otp.trim(),
          tenantSlug.trim(),
          invitationToken || undefined,
        );
      }
      const session = await getSession();
      if (!session) {
        throw new Error('The sign-in session could not be verified.');
      }
      queryClient.setQueryData(['auth', 'session'], session);
      router.replace(
        session.session.scope === 'PLATFORM' ? '/platform' : '/app',
      );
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
      <header className="mb-7 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          Human resources platform
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          HUMORA HRMS
        </h1>
      </header>

      <section className="mx-auto w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-lg shadow-primary/10 sm:p-8">
        <p className="text-sm font-medium text-accent">Secure sign in</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          {otpRequested ? 'Check your email' : 'Welcome back'}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Sign in with a one-time email code. No password is required.
        </p>

        <div
          aria-label="Account type"
          className="mt-5 grid grid-cols-2 gap-2"
          role="group"
        >
          <button
            aria-pressed={authScope === 'TENANT'}
            className="rounded-lg border border-border px-3 py-2 text-sm text-foreground aria-pressed:bg-accent/10 aria-pressed:border-accent aria-pressed:text-accent"
            disabled={isSubmitting || otpRequested}
            onClick={() => changeAuthScope('TENANT')}
            type="button"
          >
            Company member
          </button>
          <button
            aria-pressed={authScope === 'PLATFORM'}
            className="rounded-lg border border-border px-3 py-2 text-sm text-foreground aria-pressed:bg-accent/10 aria-pressed:border-accent aria-pressed:text-accent"
            disabled={isSubmitting || otpRequested}
            onClick={() => changeAuthScope('PLATFORM')}
            type="button"
          >
            Platform admin
          </button>
        </div>

        <form className="mt-6 space-y-4" onSubmit={submit}>
          {authScope === 'TENANT' && (
            <label className="block space-y-2 text-sm font-medium text-foreground">
              Tenant slug
              <input
                autoComplete="organization"
                className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2.5 text-foreground outline-none transition focus:border-accent"
                disabled={isSubmitting || otpRequested}
                onChange={(event) => setTenantSlugOverride(event.target.value)}
                pattern="[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?"
                required
                value={tenantSlug}
              />
            </label>
          )}

          <label className="block space-y-2 text-sm font-medium text-foreground">
            Work email
            <input
              autoComplete="email"
              className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2.5 text-foreground outline-none transition focus:border-accent"
              disabled={isSubmitting || otpRequested}
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>

          {otpRequested && (
            <label className="block space-y-2 text-sm font-medium text-foreground">
              One-time code
              <input
                autoComplete="one-time-code"
                className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2.5 tracking-[0.3em] text-foreground outline-none transition focus:border-accent"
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
            <p className="text-sm text-rose-300" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="text-sm text-foreground" role="status">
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
