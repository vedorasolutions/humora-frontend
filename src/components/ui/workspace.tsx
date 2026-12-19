'use client';
import { useRef, useState } from 'react';
import { Button } from './button';
export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="neon-heading text-2xl font-semibold tracking-tight">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}
export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={
        'rounded-full px-2.5 py-1 text-xs font-medium capitalize ' +
        (['ACTIVE', 'VERIFIED', 'APPROVED', 'COMPLETED'].includes(
          status.toUpperCase(),
        )
          ? 'bg-emerald-400/10 text-emerald-700 dark:text-emerald-300'
          : 'bg-amber-400/10 text-amber-700 dark:text-amber-300')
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
        className="m-auto w-96 rounded-xl p-6 text-foreground backdrop:bg-sidebar/40"
      >
        <p className="mb-5 break-words">{message}</p>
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
        <input
          type="search"
          className="field"
          placeholder={placeholder}
          aria-label={placeholder}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setIndex(0);
          }}
        />
        {pages > 1 && (
          <>
            <Button
              variant="outline"
              disabled={!page}
              onClick={() => setIndex(page - 1)}
            >
              Previous
            </Button>
            {page + 1} / {pages}
            <Button
              variant="outline"
              disabled={page + 1 >= pages}
              onClick={() => setIndex(page + 1)}
            >
              Next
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
