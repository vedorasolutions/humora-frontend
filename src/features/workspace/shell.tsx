'use client';

import { Loader } from '@/components/ui/loader';
import { Suspense, useEffect, useRef, useState, type RefObject } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import {
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  LogOut,
  Building2,
  X,
  LayoutDashboard,
  Plus,
  Search,
  ChevronDown,
  Sparkle,
  CircleHelp,
  Bell,
  Home,
  CircleUserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { ThemeToggle } from '@/providers/theme-provider';
import { Button } from '@/components/ui/button';
import { getSession, signOut } from '@/lib/auth-api';
import { selected, exitCompany } from '@/lib/company';
import { apiRequest } from '@/lib/api-client';
import {
  WorkspaceContext,
  type Workspace,
  navigation,
  functionalNavigation,
} from './navigation';
import {
  PeriodPicker,
  currentMonth,
  WorkspacePeriodContext,
  WorkspacePeriodControlsContext,
  FinancialYearPicker,
  fiscalYear,
  periodRange,
} from './month';
import { SidebarNavigation } from './sidebar-navigation';
import {
  availableSubMasters,
  selectedSubMaster,
} from '../organization/sub-master-sections';

export function useLogout() {
  const router = useRouter();
  const client = useQueryClient();
  return useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      client.setQueryData(['auth', 'session'], null);
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== 'auth' });
      if (selected) exitCompany('/login');
      else router.replace('/login');
    },
    onError: () => toast.error('Unable to sign out. Try again.'),
  });
}
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [period, setPeriod] = useState(currentMonth);
  const year = fiscalYear(periodRange(period).from);
  const changeFinancialYear = (next: number) => {
    if (next !== year) setPeriod({ kind: 'month', month: next + '-04' });
  };
  const drawer = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const { data: auth } = useQuery({
    queryKey: ['auth', 'session'],
    queryFn: getSession,
  });
  const platform = !selected && auth?.session.scope === 'PLATFORM';
  const [search, setSearch] = useState('');
  const context = useQuery({
    queryKey: ['workspace', auth?.session.id, selected?.company],
    queryFn: () => apiRequest<Workspace>('/tenant-admin/context'),
    enabled: !!auth && !platform,
    refetchOnWindowFocus: true,
  });
  const team = useQuery({
    queryKey: ['organization', auth?.session.id, '/self-service/team'],
    queryFn: () => apiRequest<{ rows?: unknown[] }>('/self-service/team'),
    enabled: !!auth && !!context.data && !platform,
    staleTime: 0,
  });
  const logout = useLogout();
  if (!auth) return null;
  const hasReports = !!team.data?.rows?.length;
  const items = platform
    ? [
        { title: 'Dashboard', href: '/platform', icon: LayoutDashboard },
        { title: 'Companies', href: '/platform/companies', icon: Building2 },
        {
          title: 'Create company',
          href: '/platform/companies/new',
          icon: Plus,
        },
      ]
    : context.data && !context.isError
      ? navigation(context.data.permissions, hasReports)
      : [];
  const sidebarItems = platform
    ? items
    : context.data && !context.isError
      ? functionalNavigation(context.data.permissions, hasReports)
      : [];
  const activeGroup = platform
    ? undefined
    : functionalNavigation(context.data?.permissions ?? [], hasReports).find(
        (item) => item.href === path || item.children.includes(path),
      );
  const current = items.find((item) => item.href === path);
  const results = items.filter((i) =>
    i.title.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const company = platform ? 'Platform Super Admin' : context.data?.companyName;
  const date = new Date();
  function closeMenu(e: React.FocusEvent<HTMLDetailsElement>) {
    if (!e.currentTarget.contains(e.relatedTarget))
      e.currentTarget.open = false;
  }
  function brand() {
    return (
      <div className="flex min-w-0 items-center gap-2 text-base font-bold tracking-tight">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg brand-mark">
          <Sparkle size={18} fill="white" />
        </span>
        <span className="min-w-0">
          <span className="brand-wordmark block truncate leading-tight">HUMORA</span>
          <span className="block text-xs font-medium leading-tight tracking-wider text-muted">
            HRMS
          </span>
        </span>
      </div>
    );
  }
  function sidebar() {
    return (
      <>
        {platform ? (
          <nav
            aria-label="Workspace"
            className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
          >
            {sidebarItems.map(({ title, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                title={title}
                aria-current={path === href ? 'page' : undefined}
                className="nav-link"
                onClick={() => drawer.current?.close()}
              >
                <Icon size={18} /> {title}
              </Link>
            ))}
          </nav>
        ) : (
          <Suspense fallback={null}>
            <SidebarNavigation
              permissions={context.data?.permissions ?? []}
              hasReports={hasReports}
              compact={false}
              onNavigate={() => drawer.current?.close()}
            />
          </Suspense>
        )}
        {selected && (
          <div className="mt-auto shrink-0 space-y-2 p-3">
            <div className="rounded-lg bg-accent/10 px-3 py-2">
              <p className="text-xs font-semibold text-accent">
                Super Admin Mode
              </p>
              <p className="truncate text-sm font-medium" title={company}>
                {company}
              </p>
              {context.data?.companyStatus &&
                context.data.companyStatus !== 'ACTIVE' && (
                  <p className="text-xs text-muted">
                    {context.data.companyStatus} · Admin access only
                  </p>
                )}
            </div>
            <button
              type="button"
              className="nav-link w-full"
              onClick={() => exitCompany('/platform/companies')}
            >
              <Building2 size={17} className="shrink-0" />
              Switch Company
            </button>
            <button
              type="button"
              className="nav-link w-full"
              onClick={() => exitCompany()}
            >
              <LogOut size={17} className="shrink-0" />
              Exit Company
            </button>
          </div>
        )}
      </>
    );
  }
  return (
    <div className="workspace-shell flex h-dvh flex-col [--workspace-sidebar-width:clamp(12.5rem,17vw,17rem)]">
      <header className="workspace-header relative z-30 flex min-h-16 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 min-[960px]:pl-0 sm:pr-7">
        <div
          className={
            'flex min-w-0 shrink-0 items-center gap-2 min-[960px]:px-3 ' +
            (sidebarHidden
              ? ''
              : 'min-[960px]:w-[var(--workspace-sidebar-width)] min-[960px]:justify-between')
          }
        >
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9 shrink-0 min-[960px]:hidden"
            aria-label="Open navigation"
            aria-haspopup="dialog"
            onClick={() => drawer.current?.showModal()}
          >
            <Menu size={21} />
          </Button>
          {brand()}
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="hidden size-9 shrink-0 min-[960px]:inline-flex"
            aria-label={sidebarHidden ? 'Show sidebar' : 'Hide sidebar'}
            title={sidebarHidden ? 'Show sidebar' : 'Hide sidebar'}
            aria-controls="workspace-navigation"
            aria-expanded={!sidebarHidden}
            onClick={() => setSidebarHidden((hidden) => !hidden)}
          >
            {sidebarHidden ? (
              <PanelLeftOpen size={20} />
            ) : (
              <PanelLeftClose size={20} />
            )}
          </Button>
        </div>
        {platform ? (
          <>
            <div className="min-w-0 flex-1">
              <p className="neon-heading truncate font-semibold tracking-tight sm:text-lg">
                <span className="hidden sm:inline">Welcome back, </span>
                {auth.user.name.split(' ')[0]}
                <span className="hidden sm:inline">!</span>
              </p>
              <p className="truncate text-xs text-muted">
                <span className="hidden sm:inline">
                  {date.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}{' '}
                  ·{' '}
                </span>
                {company}
              </p>
            </div>
            <details
              className="relative hidden md:block"
              onBlur={closeMenu}
              key={path + 'search'}
              onToggle={(e) => {
                if (e.currentTarget.open)
                  e.currentTarget.querySelector('input')?.focus();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') e.currentTarget.open = false;
              }}
            >
              <summary className="flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs text-muted xl:w-64">
                <Search size={14} />
                Search pages…
              </summary>
              <div className="popover right-0 mt-2 w-64">
                <input
                  type="search"
                  aria-label="Find a page"
                  className="field mb-1 w-full"
                  placeholder="Find a page"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {results.map((i) => (
                  <Link
                    key={i.href}
                    className="nav-link"
                    aria-current={path === i.href ? 'page' : undefined}
                    href={i.href}
                    onClick={(e) => {
                      e.currentTarget
                        .closest('details')
                        ?.removeAttribute('open');
                      setSearch('');
                    }}
                  >
                    {i.title}
                  </Link>
                ))}
                {!results.length && (
                  <p className="p-2 text-muted">No matching pages</p>
                )}
              </div>
            </details>
            <details
              className="relative"
              onBlur={closeMenu}
              onKeyDown={(e) => {
                if (e.key === 'Escape') e.currentTarget.open = false;
              }}
            >
              <summary
                aria-label="Quick actions"
                className="flex h-9 items-center gap-1 rounded-lg border border-accent/60 px-2 text-xs font-medium text-accent"
              >
                <Plus size={15} />
                <span className="hidden sm:inline">Quick Actions</span>
                <ChevronDown size={13} />
              </summary>
              <div className="popover right-0 mt-2 w-52">
                {sidebarItems
                  .filter((i) => i.href !== current?.href)
                  .reverse()
                  .slice(0, 5)
                  .map((i) => (
                    <Link
                      key={i.href}
                      href={i.href}
                      className="nav-link"
                      onClick={(e) => {
                        e.currentTarget
                          .closest('details')
                          ?.removeAttribute('open');
                      }}
                    >
                      <i.icon size={15} />
                      {i.title}
                    </Link>
                  ))}
              </div>
            </details>

            <details
              className="relative hidden min-[960px]:block"
              onBlur={closeMenu}
            >
              <summary aria-label="Help" className="flex text-muted">
                <CircleHelp size={18} />
              </summary>
              <p className="popover right-0 mt-3 w-64 !p-4">
                Use the sidebar to open pages available to your account. Select
                your profile in the header to sign out.
              </p>
            </details>
            <PeriodPicker period={period} onChange={setPeriod} />
          </>
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <Suspense
                fallback={<span className="text-sm">{current?.title}</span>}
              >
                <WorkspaceBreadcrumb
                  permissions={context.data?.permissions ?? []}
                  title={current?.title ?? 'Dashboard'}
                  group={
                    activeGroup?.href === path ? undefined : activeGroup?.title
                  }
                />
              </Suspense>
            </div>
            <FinancialYearPicker year={year} onChange={changeFinancialYear} />
            {path !== '/app' && (
              <PeriodPicker period={period} onChange={setPeriod} />
            )}
            <Link
              href="/app/approvals"
              title="Pending approvals"
              aria-label="Pending approvals"
              className="grid size-9 place-items-center rounded-lg hover:bg-surface-raised text-muted"
            >
              <Bell size={20} />
            </Link>
          </>
        )}
        <ThemeToggle />
        <details
          className="relative"
          onBlur={closeMenu}
          onKeyDown={(e) => {
            if (e.key === 'Escape') e.currentTarget.open = false;
          }}
        >
          <summary
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm"
            aria-label="User profile"
            title="Profile and sign out"
          >
            <CircleUserRound size={23} className="shrink-0 text-accent" />
            <span className="hidden min-w-0 max-w-32 truncate sm:inline xl:max-w-40">
              {auth.user.name}
            </span>
            <ChevronDown size={14} />
          </summary>
          <div className="popover top-full right-0 mt-3 w-56">
            <p className="px-2 py-1 text-sm font-medium">{auth.user.name}</p>
            <p className="mb-2 px-2 text-xs text-muted break-all">
              {auth.user.email}
            </p>
            {company && (
              <p className="mb-2 px-2 text-xs text-muted">{company}</p>
            )}
            {selected && (
              <>
                <button
                  type="button"
                  className="nav-link mb-1 w-full"
                  onClick={() => exitCompany('/platform/companies')}
                >
                  <Building2 size={17} /> Switch Company
                </button>
                <button
                  type="button"
                  className="nav-link mb-2 w-full"
                  onClick={() => exitCompany()}
                >
                  <LogOut size={17} /> Exit Company
                </button>
              </>
            )}
            <Button
              className="w-full"
              variant="outline"
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
            >
              <LogOut size={15} /> Sign out
            </Button>
          </div>
        </details>
      </header>
      <div className="flex min-h-0 flex-1">
        <aside
          id="workspace-navigation"
          className={
            'workspace-sidebar hidden min-h-0 w-[var(--workspace-sidebar-width)] shrink-0 flex-col ' +
            (sidebarHidden ? '' : 'min-[960px]:flex')
          }
        >
          {sidebar()}
        </aside>
        <dialog
          aria-label="Navigation"
          ref={drawer}
          className="workspace-sidebar m-0 h-dvh max-h-none w-72 flex-col backdrop:bg-black/40 open:flex"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-4">
            {brand()}
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Close navigation"
              onClick={() => drawer.current?.close()}
            >
              <X size={18} />
            </Button>
          </div>
          {sidebar()}
        </dialog>
        <div ref={content} className="min-w-0 flex-1 overflow-y-auto">
          <Suspense fallback={null}>
            <WorkspaceScrollReset content={content} />
          </Suspense>
          <WorkspacePeriodContext.Provider value={period}>
            <WorkspacePeriodControlsContext.Provider
              value={{ changePeriod: setPeriod, changeFinancialYear }}
            >
              <div
                className={
                  'mx-auto p-4 xl:p-6 ' +
                  (sidebarHidden ? 'w-full' : 'max-w-[1600px]')
                }
              >
                {platform ? (
                  children
                ) : context.isError ? (
                  <div role="alert">
                    Unable to load workspace.{' '}
                    <Button onClick={() => context.refetch()}>Retry</Button>
                  </div>
                ) : !context.data ? (
                  <Loader label="Loading workspace" />
                ) : path === '/app/team' && team.isPending ? (
                  <Loader label="Checking team access" />
                ) : !current ? (
                  <p role="alert">
                    This page is unavailable for your account.{' '}
                    <Link href="/app" className="underline">
                      Return to dashboard
                    </Link>
                  </p>
                ) : (
                  <WorkspaceContext.Provider
                    value={{ ...context.data, hasReports }}
                  >
                    <div key={auth.session.id}>{children}</div>
                  </WorkspaceContext.Provider>
                )}
              </div>
            </WorkspacePeriodControlsContext.Provider>
          </WorkspacePeriodContext.Provider>
        </div>
      </div>
    </div>
  );
}

function WorkspaceScrollReset({
  content,
}: {
  content: RefObject<HTMLDivElement | null>;
}) {
  const path = usePathname();
  const query = useSearchParams().toString();
  useEffect(() => {
    content.current?.scrollTo({ top: 0, left: 0 });
  }, [content, path, query]);
  return null;
}

function WorkspaceBreadcrumb({
  permissions,
  title,
  group,
}: {
  permissions: string[];
  title: string;
  group?: string;
}) {
  const path = usePathname();
  const section = useSearchParams().get('section');
  const options = availableSubMasters((permission) =>
    permissions.includes('tenant.' + permission),
  );
  const active = selectedSubMaster(options, section);
  const pageTitle =
    path === '/app/sub-master'
      ? (active?.title ?? 'Sub Master')
      : path === '/app/salary-setup' && section === 'structures'
        ? 'Salary Structure'
        : path === '/app/attendance' && section === 'policies'
          ? 'Attendance Master'
          : title;
  return (
    <nav
      className="flex min-w-0 items-center gap-2 text-sm text-muted"
      aria-label="Breadcrumb"
    >
      <Link href="/app" className="flex shrink-0 items-center gap-2 hover:text-accent">
        <Home size={17} className="shrink-0" />
        <span className="hidden sm:inline">Home</span>
      </Link>
      <span>/</span>
      {group && group !== pageTitle && (
        <>
          <span className="hidden min-w-0 truncate lg:inline">{group}</span>
          <span className="hidden lg:inline">/</span>
        </>
      )}
      <span
        aria-current="page"
        className="truncate font-medium text-foreground"
      >
        {pageTitle}
      </span>
    </nav>
  );
}
