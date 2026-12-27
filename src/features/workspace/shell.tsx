'use client';
import { Suspense, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import {
  ChevronsUpDown,
  PanelLeft,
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
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/providers/theme-provider';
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
  const [small, setSmall] = useState(false);
  const [period, setPeriod] = useState(currentMonth);
  const year = fiscalYear(periodRange(period).from);
  const changeFinancialYear = (next: number) => {
    if (next !== year) setPeriod({ kind: 'month', month: next + '-04' });
  };
  const drawer = useRef<HTMLDialogElement>(null);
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
  function sidebar(compact: boolean) {
    return (
      <>
        <div className="flex h-19 shrink-0 items-center gap-2 border-b border-border px-5 text-base font-bold tracking-tight">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg brand-mark">
            <Sparkle size={16} fill="white" />
          </span>
          {!compact && (
            <span>
              <span className="brand-wordmark block leading-tight">HUMORA</span>
              <span className="block text-xs font-medium tracking-wider text-muted">
                HRMS
              </span>
            </span>
          )}
        </div>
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
                className={'nav-link ' + (compact ? 'justify-center' : '')}
                onClick={() => drawer.current?.close()}
              >
                <Icon size={18} /> {!compact && title}
              </Link>
            ))}
          </nav>
        ) : (
          <Suspense fallback={null}>
            <SidebarNavigation
              permissions={context.data?.permissions ?? []}
              hasReports={hasReports}
              compact={compact}
              onNavigate={() => drawer.current?.close()}
            />
          </Suspense>
        )}
        {platform && (
          <div className="border-t border-border p-3">
            <details
              className="relative"
              onBlur={closeMenu}
              onKeyDown={(e) => {
                if (e.key === 'Escape') e.currentTarget.open = false;
              }}
            >
              <summary
                className="flex items-center gap-2 rounded-lg bg-surface-raised p-2"
                aria-label="User profile"
                title="Profile and sign out"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary/15 font-medium text-secondary">
                  {auth?.user.name.charAt(0)}
                </span>
                {!compact && (
                  <>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-xs">
                        {auth?.user.name}
                      </b>
                      <span className="block truncate text-[11px] text-muted">
                        {company}
                      </span>
                    </span>
                    <ChevronsUpDown size={15} />
                  </>
                )}
              </summary>
              <div className="popover bottom-full left-0 mb-2 w-52">
                <p className="mb-2 break-all p-2 text-xs">{auth?.user.email}</p>
                <Button
                  className="w-full"
                  variant="outline"
                  disabled={logout.isPending}
                  onClick={() => logout.mutate()}
                >
                  <LogOut size={15} />
                  Sign out
                </Button>
              </div>
            </details>
          </div>
        )}
      </>
    );
  }
  return (
    <div className="flex min-h-dvh">
      <aside
        className={
          'sticky top-0 z-20 hidden h-dvh shrink-0 flex-col bg-sidebar workspace-sidebar min-[960px]:flex ' +
          (small ? 'w-20' : 'w-[17%] min-w-50 max-w-68')
        }
      >
        {sidebar(small)}
      </aside>
      <dialog
        aria-label="Navigation"
        ref={drawer}
        className="m-0 h-dvh max-h-none w-72 bg-sidebar workspace-sidebar backdrop:bg-black/40 open:flex open:flex-col"
      >
        <button
          className="absolute top-3 right-3 p-1 text-foreground"
          aria-label="Close navigation"
          onClick={() => drawer.current?.close()}
        >
          <X size={18} />
        </button>
        {sidebar(false)}
      </dialog>
      <div className="min-w-0 flex-1">
        <header className="workspace-header sticky top-0 z-30 flex min-h-16 flex-wrap items-center gap-3 border-b border-border px-4 py-3 sm:px-7">
          {selected && (
            <div className="flex w-full flex-wrap items-center gap-3 text-sm">
              <span className="rounded-lg bg-accent/10 px-3 py-2 font-semibold text-accent">
                Super Admin Mode
              </span>
              <strong>{company}</strong>
              {context.data?.companyStatus &&
                context.data.companyStatus !== 'ACTIVE' && (
                  <span>{context.data.companyStatus} ? Admin access only</span>
                )}
              <Button
                className="ml-auto"
                variant="outline"
                onClick={() => exitCompany('/platform/companies')}
              >
                Switch Company
              </Button>
              <Button variant="outline" onClick={() => exitCompany()}>
                Exit Company
              </Button>
            </div>
          )}
          <button
            className="min-[960px]:hidden"
            aria-label="Open navigation"
            onClick={() => drawer.current?.showModal()}
          >
            <Menu size={21} />
          </button>
          <button
            className="hidden min-[960px]:block"
            aria-label="Toggle sidebar"
            aria-expanded={!small}
            onClick={() => setSmall(!small)}
          >
            <PanelLeft size={19} />
          </button>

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
              <ThemeToggle className="shrink-0" />
              <details
                className="relative hidden min-[960px]:block"
                onBlur={closeMenu}
              >
                <summary aria-label="Help" className="flex text-muted">
                  <CircleHelp size={18} />
                </summary>
                <p className="popover right-0 mt-3 w-64 !p-4">
                  Use the sidebar to open pages available to your account.
                  Select your profile at the bottom to sign out.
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
                      activeGroup?.href === path
                        ? undefined
                        : activeGroup?.title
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
              <ThemeToggle className="shrink-0" />
              <details
                className="relative border-l border-border pl-3"
                onBlur={closeMenu}
              >
                <summary
                  className="flex items-center gap-2 text-sm"
                  aria-label="User profile"
                >
                  <CircleUserRound size={23} className="text-accent" />
                  <span className="hidden sm:inline">{auth.user.name}</span>
                  <ChevronDown size={14} />
                </summary>
                <div className="popover top-full right-0 mt-3 w-56">
                  <p className="px-2 py-1 text-sm font-medium">
                    {auth.user.name}
                  </p>
                  <p className="mb-2 px-2 text-xs text-muted break-all">
                    {auth.user.email}
                  </p>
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
            </>
          )}
        </header>
        <WorkspacePeriodContext.Provider value={period}>
          <WorkspacePeriodControlsContext.Provider
            value={{ changePeriod: setPeriod, changeFinancialYear }}
          >
            <div className="mx-auto max-w-[1600px] p-4 xl:p-6">
              {platform ? (
                children
              ) : context.isError ? (
                <div role="alert">
                  Unable to load workspace.{' '}
                  <Button onClick={() => context.refetch()}>Retry</Button>
                </div>
              ) : !context.data ? (
                <p role="status">Loading workspace…</p>
              ) : path === '/app/team' && team.isPending ? (
                <p role="status">Checking team access…</p>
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
  );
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
      <Link href="/app" className="flex items-center gap-2 hover:text-accent">
        <Home size={17} className="shrink-0" />
        <span className="hidden sm:inline">Home</span>
      </Link>
      <span>/</span>
      {group && group !== pageTitle && (
        <>
          <span className="hidden lg:inline">{group}</span>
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
