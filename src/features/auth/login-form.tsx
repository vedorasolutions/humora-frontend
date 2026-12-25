'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { ApiError } from '@/lib/api-client';
import {
  getSession,
  getTenantSelectionOptions,
  requestEmailOtp,
  selectTenantForSession,
  signInWithEmailOtp,
  signInWithPassword,
  type TenantSelectionOption,
} from '@/lib/auth-api';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/providers/theme-provider';

const development = process.env.NODE_ENV === 'development';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const tenantSlug = searchParams.get('tenantSlug') ?? '';
  const [mode, setMode] = useState<'company' | 'platform'>('company');
  const [email, setEmail] = useState('');
  const [companyPassword, setCompanyPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [tenantOptions, setTenantOptions] = useState<TenantSelectionOption[]>(
    [],
  );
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
        if (session.session.scope !== 'TENANT_SELECTION') {
          return;
        }
        const options = await getTenantSelectionOptions();
        if (!active) {
          return;
        }
        setEmail(session.user.email);
        setOtpRequested(true);
        setTenantOptions(options);
        setMessage(
          options.length > 0
            ? 'Choose a company to continue.'
            : 'No active company memberships are available. Request a new sign-in code.',
        );
      } catch (restoreError) {
        if (active) {
          setError(
            restoreError instanceof ApiError
              ? restoreError.message
              : 'Unable to restore your company selection. Try again.',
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
      await requestEmailOtp(
        email.trim(),
        tenantSlug || undefined,
        invitationToken || undefined,
      );
      setOtpRequested(true);
      setMessage(
        development
          ? ''
          : 'If your details are eligible, enter your one-time code.',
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
    if (mode === 'company' && !companyPassword && !otpRequested) {
      await sendOtp();
      return;
    }
    if (tenantOptions.length > 0) {
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      if (mode === 'platform' || companyPassword) {
        await signInWithPassword(
          email.trim(),
          password,
          mode === 'company',
          tenantSlug || undefined,
        );
      } else {
        await signInWithEmailOtp(
          email.trim(),
          otp.trim(),
          tenantSlug || undefined,
          invitationToken || undefined,
        );
      }
      const session = await getSession();
      if (!session) {
        throw new Error('The sign-in session could not be verified.');
      }
      if (mode === 'platform' && session.session.scope !== 'PLATFORM') {
        throw new Error('The administrator session could not be verified.');
      }
      if (session.session.scope === 'TENANT_SELECTION') {
        const options = await getTenantSelectionOptions();
        setTenantOptions(options);
        setMessage(
          options.length > 0
            ? 'Choose a company to continue.'
            : 'No active company memberships are available. Request a new sign-in code.',
        );
        return;
      }
      if (session.session.scope === 'PLATFORM') {
        queryClient.setQueryData(['auth', 'session'], session);
        router.replace('/platform');
      } else if (session.session.scope === 'TENANT') {
        queryClient.setQueryData(['auth', 'session'], session);
        router.replace('/app');
      } else {
        throw new Error('The sign-in session has an unexpected scope.');
      }
    } catch (signInError) {
      setError(
        signInError instanceof Error
          ? signInError.message
          : 'Unable to verify the code. Request a new code and try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function chooseTenant(tenantId: string) {
    setIsSubmitting(true);
    setError('');
    try {
      await selectTenantForSession(tenantId);
      const selected = await getSession();
      if (selected?.session.scope !== 'TENANT')
        throw new Error('Unable to verify the selected membership.');
      queryClient.setQueryData(['auth', 'session'], selected);
      router.replace('/app');
    } catch (selectionError) {
      setError(
        selectionError instanceof ApiError
          ? selectionError.message
          : 'Unable to select the company. Try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center px-6 py-10 sm:px-10 sm:py-16">
      <ThemeToggle className="absolute top-4 right-4" />
      <header className="mb-7 mx-auto w-full max-w-md text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          Human resources platform
        </p>
        <h1 className="brand-wordmark mt-3 text-3xl sm:text-4xl">
          HUMORA <span className="text-secondary">HRMS</span>
        </h1>
      </header>

      <section className="login-card workspace-form mx-auto w-full max-w-md !rounded-2xl !p-6 sm:!p-8">
        <p className="text-sm font-medium text-accent">Secure sign in</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          {mode === 'platform'
            ? 'Super Admin sign in'
            : otpRequested
              ? 'Enter your sign-in code'
              : 'Welcome back'}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          {mode === 'platform'
            ? 'Sign in using your administrator email and password.'
            : companyPassword
              ? 'Sign in with your work email or registered mobile and password.'
              : development
                ? 'Sign in with your work email or registered mobile and development code 123456.'
                : 'Sign in with your work email or registered mobile number and a one-time code.'}
        </p>

        {!tenantSlug && !invitationToken && tenantOptions.length === 0 && (
          <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface-raised p-1.5">
            {(['company', 'platform'] as const).map((option) => (
              <button
                key={option}
                type="button"
                disabled={isSubmitting}
                aria-pressed={mode === option}
                className={`rounded-md px-3 py-2 text-sm font-medium ${mode === option ? 'bg-surface text-foreground shadow-sm' : 'text-muted'}`}
                onClick={() => {
                  setMode(option);
                  setCompanyPassword(false);
                  setOtpRequested(false);
                  setOtp('');
                  setPassword('');
                  setShowPassword(false);
                  setEmail('');
                  setMessage('');
                  setError('');
                }}
              >
                {option === 'company' ? 'Company user' : 'Super Admin'}
              </button>
            ))}
          </div>
        )}
        <form className="mt-6 space-y-4" onSubmit={submit}>
          <label className="block space-y-2 text-sm font-medium text-foreground">
            {mode === 'platform' ? 'Email ID' : 'Email ID or mobile number'}
            <input
              autoComplete="username"
              className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2.5 text-foreground outline-none transition focus:border-accent"
              disabled={isSubmitting || otpRequested}
              onChange={(event) => setEmail(event.target.value)}
              required
              type={mode === 'platform' ? 'email' : 'text'}
              value={email}
            />
          </label>

          {(mode === 'platform' || companyPassword) && (
            <label className="block space-y-2 text-sm font-medium text-foreground">
              Password
              <div className="relative">
                <input
                  autoComplete="current-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  disabled={isSubmitting}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-lg border border-border bg-surface-raised py-2.5 pl-3 pr-12 text-foreground outline-none transition focus:border-accent"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-muted hover:text-foreground focus-visible:outline-accent"
                >
                  {showPassword ? (
                    <EyeOff className="size-5" />
                  ) : (
                    <Eye className="size-5" />
                  )}
                </button>
              </div>
            </label>
          )}

          {mode === 'company' &&
            !companyPassword &&
            otpRequested &&
            tenantOptions.length === 0 && (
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

          {tenantOptions.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">
                Choose a company to continue
              </legend>
              {tenantOptions.map((option) => (
                <Button
                  className="w-full justify-start"
                  disabled={isSubmitting}
                  key={option.id}
                  onClick={() => void chooseTenant(option.id)}
                  type="button"
                  variant="outline"
                >
                  {option.name}
                </Button>
              ))}
            </fieldset>
          )}

          {error && (
            <p
              className="text-sm text-rose-700 dark:text-rose-300"
              role="alert"
            >
              {error}
            </p>
          )}
          {message && (
            <p className="text-sm text-foreground" role="status">
              {message}
            </p>
          )}

          {tenantOptions.length === 0 && (
            <Button className="w-full justify-center" disabled={isSubmitting}>
              {isSubmitting
                ? 'Please wait…'
                : mode === 'platform' || companyPassword
                  ? 'Sign in'
                  : otpRequested
                    ? 'Verify and sign in'
                    : 'Send one-time code'}
            </Button>
          )}

          {mode === 'company' &&
            !invitationToken &&
            tenantOptions.length === 0 && (
              <button
                type="button"
                className="w-full text-center text-sm text-accent underline"
                disabled={isSubmitting}
                onClick={() => {
                  setCompanyPassword(!companyPassword);
                  setOtpRequested(false);
                  setError('');
                  setMessage('');
                  setPassword('');
                  setShowPassword(false);
                }}
              >
                {companyPassword
                  ? 'Sign in with one-time code'
                  : 'Sign in with password'}
              </button>
            )}
          {mode === 'company' &&
            !companyPassword &&
            otpRequested &&
            tenantOptions.length === 0 && (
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
