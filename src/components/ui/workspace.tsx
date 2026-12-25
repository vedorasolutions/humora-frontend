'use client';
import { useRef, useState } from 'react';
import { Button } from './button';
import {
  LayoutDashboard,
  Users,
  UserRound,
  CalendarDays,
  Clock3,
  Wallet,
  Settings2,
  Building2,
  FileText,
  ListChecks,
  ChartColumn,
  Network,
  ShieldCheck,
  Calculator,
  UserPlus,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
const pageIcons = {
  home: LayoutDashboard,
  people: Users,
  personal: UserRound,
  leave: CalendarDays,
  attendance: Clock3,
  payroll: Wallet,
  settings: Settings2,
  company: Building2,
  documents: FileText,
  inbox: ListChecks,
  reports: ChartColumn,
  team: Network,
  access: ShieldCheck,
  formulas: Calculator,
  onboarding: UserPlus,
};
export function PageHeader({
  title,
  subtitle,
  icon = 'home',
  children,
  compact = false,
}: {
  title: string;
  subtitle?: string;
  icon?: keyof typeof pageIcons;
  children?: React.ReactNode;
  compact?: boolean;
}) {
  const Icon = pageIcons[icon];
  return (
    <header
      className={
        compact ? 'workspace-section-header mb-4' : 'workspace-banner mb-5'
      }
    >
      <div className="flex min-w-0 items-center gap-4">
        <span className={compact ? 'workflow-icon' : 'workspace-banner-icon'}>
          <Icon size={compact ? 22 : 32} strokeWidth={1.65} aria-hidden />
        </span>
        <div className="min-w-0">
          {compact ? (
            <h2 className="!text-xl font-semibold tracking-tight">{title}</h2>
          ) : (
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {children && (
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      )}
    </header>
  );
}
export function MetricCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: number | string;
  detail?: string;
  icon: React.ReactNode;
}) {
  return (
    <article className="workspace-metric">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted sm:text-sm">{label}</p>
        <span className="workflow-icon !size-9">{icon}</span>
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
        {value}
      </p>
      {detail && <p className="mt-1 text-xs text-muted">{detail}</p>}
    </article>
  );
}
export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();
  const tone = [
    'ACTIVE',
    'VERIFIED',
    'APPROVED',
    'COMPLETED',
    'PUBLISHED',
    'LOCKED',
    'FINALIZED',
  ].includes(normalized)
    ? 'bg-emerald-400/10 text-emerald-700 dark:text-emerald-300'
    : ['REJECTED', 'REVOKED', 'SUSPENDED', 'SEPARATED', 'INVALIDATED'].includes(
          normalized,
        )
      ? 'bg-rose-400/10 text-rose-700 dark:text-rose-300'
      : ['DRAFT', 'INACTIVE', 'ARCHIVED', 'CANCELLED'].includes(normalized)
        ? 'bg-surface-raised text-muted'
        : 'bg-amber-400/10 text-amber-700 dark:text-amber-300';
  return (
    <span
      className={
        'inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ' +
        tone
      }
    >
      {status.toLowerCase()}
    </span>
  );
}
export function ConfirmButton({
  label,
  message,
  disabled,
  onConfirm,
}: {
  label: string;
  message: string;
  disabled: boolean;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button
        disabled={disabled}
        variant="outline"
        onClick={() => ref.current?.showModal()}
      >
        {label}
      </Button>
      <dialog
        aria-label={label}
        ref={ref}
        className="m-auto w-[min(92vw,24rem)] rounded-2xl border border-border bg-surface p-6 text-foreground shadow-xl backdrop:bg-sidebar/40"
      >
        <p className="mb-5 break-words text-sm leading-relaxed">{message}</p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => ref.current?.close()}>
            Cancel
          </Button>
          <Button
            disabled={disabled}
            onClick={() => {
              ref.current?.close();
              onConfirm();
            }}
          >
            {label}
          </Button>
        </div>
      </dialog>
    </>
  );
}
export function useList<T>(
  rows: T[],
  describe: (row: T) => string,
  placeholder = 'Search by name or status',
) {
  const [search, setSearch] = useState('');
  const [index, setIndex] = useState(0);
  const filtered = rows.filter((row) =>
    describe(row).toLowerCase().includes(search.trim().toLowerCase()),
  );
  const pages = Math.ceil(filtered.length / 10);
  const page = Math.max(0, Math.min(index, pages - 1));
  return {
    rows: filtered.slice(page * 10, page * 10 + 10),
    controls: (
      <div className="my-3 flex flex-wrap items-center gap-2 text-sm">
        <div className="relative w-full sm:w-auto">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <input
            type="search"
            className="field w-full !pl-9 sm:w-64"
            placeholder={placeholder}
            aria-label={placeholder}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setIndex(0);
            }}
          />
        </div>
        {pages > 1 && (
          <>
            <Button
              variant="outline"
              disabled={!page}
              onClick={() => setIndex(page - 1)}
            >
              <ChevronLeft size={15} /> Previous
            </Button>
            <span className="rounded-lg border border-border bg-surface-raised px-3 py-2 tabular-nums text-muted">
              {page + 1} / {pages}
            </span>
            <Button
              variant="outline"
              disabled={page + 1 >= pages}
              onClick={() => setIndex(page + 1)}
            >
              Next <ChevronRight size={15} />
            </Button>
          </>
        )}
        {!filtered.length && rows.length > 0 && (
          <span role="status">No matching results</span>
        )}
      </div>
    ),
  };
}
