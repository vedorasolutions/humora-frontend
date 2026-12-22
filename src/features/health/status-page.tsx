'use client';

import { useQuery } from '@tanstack/react-query';
import { Activity, CircleAlert, RotateCw, Server } from 'lucide-react';
import { ApiError } from '@/lib/api-client';
import { getLiveness, getReadiness } from '@/lib/health-api';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/providers/theme-provider';

const queryKeys = {
  live: ['health', 'live'] as const,
  ready: ['health', 'ready'] as const,
};

function StatusIndicator({
  label,
  status,
  detail,
}: {
  label: string;
  status: 'loading' | 'connected' | 'unavailable' | 'disabled';
  detail?: string;
}) {
  const color =
    status === 'connected'
      ? 'bg-emerald-400'
      : status === 'unavailable'
        ? 'bg-rose-400'
        : status === 'disabled'
          ? 'bg-slate-400'
          : 'bg-amber-300';

  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-4 last:border-b-0">
      <div className="flex items-center gap-3">
        <span className={`size-2.5 rounded-full ${color}`} aria-hidden="true" />
        <span className="font-medium text-foreground">{label}</span>
      </div>
      <span className="text-right text-sm text-muted">
        {status === 'loading'
          ? 'Checking…'
          : status === 'connected'
            ? 'Connected'
            : status === 'disabled'
              ? 'Disabled'
              : (detail ?? 'Unavailable')}
      </span>
    </div>
  );
}

export function StatusPage() {
  const live = useQuery({ queryKey: queryKeys.live, queryFn: getLiveness });
  const ready = useQuery({
    queryKey: queryKeys.ready,
    queryFn: getReadiness,
  });

  const retry = async () => {
    await Promise.all([live.refetch(), ready.refetch()]);
  };

  const readyUnavailable = ready.isError;
  const readiness = ready.data;
  const livenessDetail =
    live.error instanceof ApiError
      ? live.error.message
      : live.isError
        ? 'Backend API could not be reached'
        : undefined;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-10 sm:px-10 sm:py-16">
      <header className="mb-7 text-center flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-accent">
          <Activity size={21} aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Human resources platform
          </p>
          <h1 className="brand-wordmark mt-1 text-xl">HUMORA HRMS</h1>
        </div>
        <ThemeToggle className="ml-auto shrink-0" />
      </header>

      <section className="login-card rounded-2xl border border-border bg-surface p-6 shadow-lg shadow-primary/10 sm:p-8">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="text-sm font-medium text-accent">System status</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
              Development environment
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              Live connectivity for the API and its required infrastructure.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={retry}
            disabled={live.isFetching || ready.isFetching}
            aria-label="Retry status checks"
          >
            <RotateCw
              size={16}
              className={
                live.isFetching || ready.isFetching ? 'animate-spin' : ''
              }
              aria-hidden="true"
            />
            Retry
          </Button>
        </div>

        <div className="rounded-xl border border-border bg-surface-raised px-4">
          <StatusIndicator
            label="Backend API"
            status={
              live.isPending
                ? 'loading'
                : live.isError
                  ? 'unavailable'
                  : 'connected'
            }
            detail={livenessDetail}
          />
          <StatusIndicator
            label="PostgreSQL"
            status={
              ready.isPending
                ? 'loading'
                : readiness?.dependencies.postgres === 'up'
                  ? 'connected'
                  : 'unavailable'
            }
            detail={readyUnavailable ? 'Health check unavailable' : undefined}
          />
          <StatusIndicator
            label="Redis"
            status={
              ready.isPending
                ? 'loading'
                : readiness?.dependencies.redis === 'up'
                  ? 'connected'
                  : readiness?.dependencies.redis === 'disabled'
                    ? 'disabled'
                    : 'unavailable'
            }
            detail={readyUnavailable ? 'Health check unavailable' : undefined}
          />
        </div>

        {(live.isError ||
          readyUnavailable ||
          readiness?.status === 'unavailable') && (
          <div
            className="mt-5 flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300"
            role="status"
          >
            <CircleAlert
              className="mt-0.5 shrink-0"
              size={16}
              aria-hidden="true"
            />
            <span>
              {readiness?.status === 'unavailable'
                ? 'One or more infrastructure services are unavailable.'
                : live.isError || readyUnavailable
                  ? 'Unable to retrieve the complete system status. Check that the backend is running, then retry.'
                  : ''}
            </span>
          </div>
        )}
      </section>

      <footer className="mt-auto flex items-center gap-2 pt-10 text-xs text-muted">
        <Server size={14} aria-hidden="true" />
        <span>HUMORA development services</span>
      </footer>
    </main>
  );
}
