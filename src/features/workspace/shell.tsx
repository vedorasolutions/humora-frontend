'use client';
import { useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import {
  ChevronsUpDown,
  PanelLeft,
  Menu,
  LogOut,
  Building2,
  X,
  Flower,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { getSession, signOut } from '@/lib/auth-api';
import { apiRequest } from '@/lib/api-client';
import { WorkspaceContext, type Workspace, navigation } from './navigation';

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const client = useQueryClient();
  const [small, setSmall] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const { data: auth } = useQuery({
    queryKey: ['auth', 'session'],
    queryFn: getSession,
  });
  const context = useQuery({
    queryKey: ['workspace', auth?.session.id],
    queryFn: () => apiRequest<Workspace>('/tenant-admin/context'),
    enabled: !!auth,
    refetchOnWindowFocus: true,
  });
  const logout = useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      client.setQueryData(['auth', 'session'], null);
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== 'auth' });
      router.replace('/login');
    },
    onError: () => toast.error('Unable to sign out. Try again.'),
  });
  if (!auth) return null;
  const items =
    context.data && !context.isError
      ? navigation(context.data.permissions)
      : [];
  const current = items.find((item) => item.href === path);
  function sidebar(compact: boolean) {
    return (
      <>
        <div className="flex h-20 shrink-0 items-center justify-center gap-2 text-lg font-bold tracking-[.13em] text-white">
          <Flower className="text-[#cbb6ff]" size={30} />
          {!compact && 'HUMORA'}
        </div>
        <nav
          aria-label="Workspace"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
        >
          {items.map(({ title, href, icon: Icon }) => (
            <Link
              key={href}
              title={title}
              aria-label={title}
              aria-current={path === href ? 'page' : undefined}
              href={href}
              onClick={() => drawer.current?.close()}
              className={
                'flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-[#ded9ed] hover:bg-white/10 aria-[current=page]:bg-primary aria-[current=page]:text-white ' +
                (compact ? 'justify-center' : '')
              }
            >
              <Icon size={18} />
              {!compact && title}
            </Link>
          ))}
        </nav>
      </>
    );
  }
  return (
    <div className="flex min-h-dvh">
      <aside
        className={
          'sticky top-0 hidden h-dvh shrink-0 flex-col bg-sidebar lg:flex ' +
          (small ? 'w-20' : 'w-60')
        }
      >
        {sidebar(small)}
      </aside>
      <dialog
        aria-label="Navigation"
        ref={drawer}
        className="m-0 h-dvh max-h-none w-72 bg-sidebar backdrop:bg-black/40 open:flex open:flex-col"
      >
        <button
          className="absolute top-3 right-3 p-1 text-white"
          aria-label="Close navigation"
          onClick={() => drawer.current?.close()}
        >
          <X size={18} />
        </button>
        {sidebar(false)}
      </dialog>
      <div className="min-w-0 flex-1">
        <header className="flex h-17 items-center gap-3 border-b border-border bg-white px-4 sm:px-7">
          <button
            className="lg:hidden"
            aria-label="Open navigation"
            onClick={() => drawer.current?.showModal()}
          >
            <Menu size={21} />
          </button>
          <button
            className="hidden lg:block"
            aria-label="Toggle sidebar"
            aria-expanded={!small}
            onClick={() => setSmall(!small)}
          >
            <PanelLeft size={19} />
          </button>
          <span className="hidden text-sm font-bold tracking-widest text-accent sm:block lg:hidden">
            HUMORA
          </span>
          <Building2 className="ml-3 hidden text-muted sm:block" size={17} />
          <span className="truncate text-sm font-semibold">
            {context.data?.companyName}
          </span>
          <details
            key={path}
            className="relative ml-auto shrink-0"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget))
                e.currentTarget.open = false;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') e.currentTarget.open = false;
            }}
          >
            <summary
              className="flex cursor-pointer items-center gap-2 text-sm font-medium"
              aria-label="User profile"
            >
              <span className="grid size-9 place-items-center rounded-full bg-lavender font-semibold text-accent">
                {auth.user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden max-w-40 truncate sm:block">
                {auth.user.name}
              </span>
              <ChevronsUpDown size={16} />
            </summary>
            <div className="absolute right-0 z-10 mt-2 w-64 rounded-xl border border-border bg-white p-4 shadow-lg">
              <p className="mb-3 text-sm break-all">{auth.user.email}</p>
              <Button
                variant="outline"
                className="w-full"
                disabled={logout.isPending}
                onClick={() => logout.mutate()}
              >
                <LogOut size={16} />
                Sign out
              </Button>
            </div>
          </details>
        </header>
        <div className="mx-auto max-w-[1500px] p-4 sm:p-7">
          {context.isError ? (
            <div role="alert">
              Unable to load workspace.{' '}
              <Button onClick={() => context.refetch()}>Retry</Button>
            </div>
          ) : !context.data ? (
            <p role="status">Loading workspace…</p>
          ) : !current ? (
            <p role="alert">
              This page is unavailable for your account.{' '}
              <Link href="/app" className="underline">
                Return to dashboard
              </Link>
            </p>
          ) : (
            <WorkspaceContext.Provider value={context.data}>
              <div key={auth.session.id}>{children}</div>
            </WorkspaceContext.Provider>
          )}
        </div>
      </div>
    </div>
  );
}
