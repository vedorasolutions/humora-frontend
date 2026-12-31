import { Loader } from '@/components/ui/loader';
import { useEffect, useRef, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest, ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth-api';
import { Button } from '@/components/ui/button';

export const workModes = ['Office', 'Remote', 'Hybrid'] as const;
export const branchList = '/tenant-admin/branches/manage';

export function useOrganizationData<T>(path: string, enabled = true) {
  const session = useQuery({
    queryKey: ['auth', 'session'],
    queryFn: getSession,
  });
  return useQuery({
    queryKey: ['organization', session.data?.session.id, path],
    queryFn: () => apiRequest<T>(path),
    enabled: !!session.data && enabled,
    ...(path.startsWith('/self-service') || path.startsWith('/workspace/')
      ? { staleTime: 0, gcTime: 0, refetchOnWindowFocus: true }
      : {}),
  });
}

type Change = {
  path: string;
  method: 'PUT' | 'POST' | 'DELETE';
  body?: object;
};
export function useOrganizationChange<T = unknown>() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ path, method, body }: Change) =>
      apiRequest<T>(path, {
        method,
        body: body ? JSON.stringify(body) : undefined,
      }),
    onSuccess: async (_, change) => {
      const keys = ['organization'];
      if (change.path.includes('branches')) keys.push('tenant-admin');
      if (change.path.endsWith('/profile')) keys.push('workspace');
      await Promise.all(
        keys.map((key) => client.invalidateQueries({ queryKey: [key] })),
      );
      toast.success(
        change.method === 'DELETE' ? 'Record deleted.' : 'Changes saved.',
      );
    },
    onError: (error) => toast.error(message(error)),
  });
}
export function message(error: Error) {
  if (
    error instanceof ApiError &&
    error.payload &&
    typeof error.payload === 'object' &&
    'message' in error.payload &&
    Array.isArray(error.payload.message)
  )
    return error.payload.message.join(' ');
  return error.message;
}
export function value(form: FormData, key: string) {
  return String(form.get(key) ?? '').trim();
}
export function Loading({
  error,
  retry,
}: {
  error: Error | null;
  retry: () => void;
}) {
  return error ? (
    <div role="alert" className="panel text-sm text-rose-700">
      {message(error)}{' '}
      <Button variant="outline" onClick={retry}>
        Retry
      </Button>
    </div>
  ) : (
    <Loader label="Loading" className="panel min-h-40" />
  );
}
export function Editor({
  title,
  readOnly = false,
  hideSave = false,
  cancelLabel = 'Cancel',
  saveLabel = 'Save',
  destructive = false,
  onClose,
  onSave,
  children,
  pending,
  error,
}: {
  title: string;
  readOnly?: boolean;
  hideSave?: boolean;
  cancelLabel?: string;
  saveLabel?: string;
  destructive?: boolean;
  onClose: () => void;
  onSave: (form: FormData) => void;
  children: ReactNode;
  pending: boolean;
  error: Error | null;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[min(92vw,34rem)] rounded-2xl border border-border bg-surface p-6 text-foreground shadow-xl backdrop:bg-black/60"
    >
      <h2 className="mb-5 text-lg">{title}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!pending && !readOnly && !hideSave)
            onSave(new FormData(e.currentTarget));
        }}
      >
        <fieldset
          disabled={pending || readOnly}
          className="grid min-w-0 gap-4 text-sm sm:grid-cols-2 [&_label]:space-y-1.5 [&_.field]:block [&_.field]:w-full"
        >
          {children}
        </fieldset>
        {error && (
          <p className="mt-4 text-sm text-rose-700" role="alert">
            {message(error)}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button
            type="button"
            disabled={pending}
            variant="outline"
            onClick={onClose}
          >
            {readOnly || hideSave ? 'Close' : cancelLabel}
          </Button>
          {!readOnly && !hideSave && (
            <Button
              disabled={pending}
              type="submit"
              variant={destructive ? 'destructive' : 'default'}
            >
              {pending ? (destructive ? 'Deleting…' : 'Saving…') : saveLabel}
            </Button>
          )}
        </div>
      </form>
    </dialog>
  );
}
