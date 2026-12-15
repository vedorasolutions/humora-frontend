'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, CircleCheck, Mail, PauseCircle } from 'lucide-react';
import { toast } from 'sonner';
import { StatusBadge, useList, ConfirmButton } from '@/components/ui/workspace';
import { Button } from '@/components/ui/button';
import { ApiError, apiRequest } from '@/lib/api-client';

import { enterCompany } from '@/lib/company';
import type { AuthSession } from '@/lib/auth-api';
interface Company {
  id: string;
  slug: string;
  name: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'PROVISIONING' | 'CLOSED';
  createdAt: string;
  adminEmail: string | null;
  adminName: string | null;
  adminMembershipStatus: 'INVITED' | 'ACTIVE' | 'SUSPENDED' | 'REVOKED' | null;
  pendingInvitationId: string | null;
  pendingInvitationExpiresAt: string | null;
}

interface CreateCompanyInput {
  companyName: string;
  adminName: string;
  adminEmail: string;
}

interface InviteTenantAdminInput {
  adminName: string;
  adminEmail: string;
}

const companiesKey = ['platform-admin', 'companies'] as const;

function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : 'The request could not be completed. Try again.';
}

function InviteTenantAdminForm({
  isPending,
  onInvite,
}: {
  isPending: boolean;
  onInvite: (input: InviteTenantAdminInput) => void;
}) {
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onInvite({ adminName, adminEmail });
    setAdminName('');
    setAdminEmail('');
  }

  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-accent">
        Invite Tenant Admin
      </summary>
      <form className="mt-3 grid gap-3" onSubmit={submit}>
        <label className="space-y-1 text-foreground">
          Admin name
          <input
            className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2 text-foreground outline-none focus:border-accent"
            maxLength={120}
            minLength={2}
            onChange={(event) => setAdminName(event.target.value)}
            required
            value={adminName}
          />
        </label>
        <label className="space-y-1 text-foreground">
          Admin email
          <input
            className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2 text-foreground outline-none focus:border-accent"
            onChange={(event) => setAdminEmail(event.target.value)}
            required
            type="email"
            value={adminEmail}
          />
        </label>
        <Button disabled={isPending} type="submit">
          {isPending ? 'Sending…' : 'Send invitation'}
        </Button>
      </form>
    </details>
  );
}

export function PlatformAdminPage() {
  const queryClient = useQueryClient();
  const companies = useQuery({
    queryKey: companiesKey,
    queryFn: () => apiRequest<Company[]>('/platform-admin/companies'),
  });
  const [form, setForm] = useState<CreateCompanyInput>({
    companyName: '',
    adminName: '',
    adminEmail: '',
  });

  const createCompany = useMutation({
    mutationFn: (input: CreateCompanyInput) =>
      apiRequest('/platform-admin/companies', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      toast.success('Company created and Tenant Admin invitation sent.');
      setForm({ companyName: '', adminName: '', adminEmail: '' });
      await queryClient.invalidateQueries({ queryKey: companiesKey });
    },
    onError: async (error) => {
      toast.error(errorMessage(error));
      await queryClient.invalidateQueries({ queryKey: companiesKey });
    },
  });
  const inviteTenantAdmin = useMutation({
    mutationFn: (input: InviteTenantAdminInput & { tenantId: string }) =>
      apiRequest(`/platform-admin/companies/${input.tenantId}/invitations`, {
        method: 'POST',
        body: JSON.stringify({
          adminName: input.adminName,
          adminEmail: input.adminEmail,
        }),
      }),
    onSuccess: async () => {
      toast.success('Tenant Admin invitation sent.');
      await queryClient.invalidateQueries({ queryKey: companiesKey });
    },
    onError: async (error) => {
      toast.error(errorMessage(error));
      await queryClient.invalidateQueries({ queryKey: companiesKey });
    },
  });
  const updateStatus = useMutation({
    mutationFn: (input: { tenantId: string; status: 'ACTIVE' | 'SUSPENDED' }) =>
      apiRequest(`/platform-admin/companies/${input.tenantId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: input.status }),
      }),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: companiesKey }),
    onError: (error) => toast.error(errorMessage(error)),
  });
  const resendInvitation = useMutation({
    mutationFn: (tenantId: string) =>
      apiRequest(`/platform-admin/companies/${tenantId}/resend-invitation`, {
        method: 'POST',
      }),
    onSuccess: () => toast.success('Replacement invitation sent.'),
    onError: (error) => toast.error(errorMessage(error)),
  });
  const list = useList(companies.data ?? [], (company) =>
    [company.name, company.status, company.adminEmail, company.slug].join(' '),
  );
  function submitCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createCompany.mutate(form);
  }

  return (
    <main id="overview" className="space-y-5">
      <h1 className="text-lg font-semibold">Platform administration</h1>
      {companies.isSuccess && (
        <section className="grid grid-cols-2 gap-4 min-[960px]:grid-cols-4">
          {[
            {
              label: 'Total companies',
              value: companies.data.length,
              icon: Building2,
            },
            {
              label: 'Active companies',
              value: companies.data.filter((c) => c.status === 'ACTIVE').length,
              icon: CircleCheck,
            },
            {
              label: 'Pending invitations',
              value: companies.data.filter((c) => c.pendingInvitationId).length,
              icon: Mail,
            },
            {
              label: 'Inactive companies',
              value: companies.data.filter((c) => c.status !== 'ACTIVE').length,
              icon: PauseCircle,
            },
          ].map(({ label, value, icon: Icon }) => (
            <article key={label} className="panel">
              <div className="flex items-center justify-between gap-1 text-sm">
                {label}
                <span className="metric-icon shrink-0">
                  <Icon size={16} />
                </span>
              </div>
              <strong className="text-2xl">{value}</strong>
            </article>
          ))}
        </section>
      )}
      <section id="create" className="panel">
        <h2 className="text-base font-semibold">Create a company</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          HUMORA creates its internal tenant slug and sends the initial Tenant
          Admin an invitation link.
        </p>
        <form
          className="mt-6 grid gap-4 sm:grid-cols-2"
          onSubmit={submitCompany}
        >
          <label className="space-y-2 text-sm font-medium text-foreground sm:col-span-2">
            Company name
            <input
              autoComplete="organization"
              className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2.5 text-foreground outline-none focus:border-accent"
              maxLength={160}
              minLength={2}
              onChange={(event) =>
                setForm({ ...form, companyName: event.target.value })
              }
              required
              value={form.companyName}
            />
          </label>
          <label className="space-y-2 text-sm font-medium text-foreground">
            Tenant Admin name
            <input
              autoComplete="name"
              className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2.5 text-foreground outline-none focus:border-accent"
              maxLength={120}
              minLength={2}
              onChange={(event) =>
                setForm({ ...form, adminName: event.target.value })
              }
              required
              value={form.adminName}
            />
          </label>
          <label className="space-y-2 text-sm font-medium text-foreground">
            Tenant Admin email
            <input
              autoComplete="email"
              className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2.5 text-foreground outline-none focus:border-accent"
              onChange={(event) =>
                setForm({ ...form, adminEmail: event.target.value })
              }
              required
              type="email"
              value={form.adminEmail}
            />
          </label>
          <div className="sm:col-span-2 [&>button]:h-auto [&>button]:whitespace-normal">
            <Button disabled={createCompany.isPending} type="submit">
              {createCompany.isPending
                ? 'Creating…'
                : 'Create company and invite admin'}
            </Button>
          </div>
        </form>
      </section>

      <section id="companies" className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              Company access
            </h2>
            <p className="mt-1 text-sm text-muted">
              Manage activation and resend outstanding invitations.
            </p>
          </div>
          <Button onClick={() => void companies.refetch()} variant="outline">
            Refresh
          </Button>
        </div>

        {companies.isPending && (
          <p className="mt-6 text-sm text-muted" role="status">
            Loading companies…
          </p>
        )}
        {companies.isError && (
          <p className="mt-6 text-sm text-rose-300" role="alert">
            {errorMessage(companies.error)}
          </p>
        )}
        {companies.isSuccess && companies.data.length === 0 && (
          <p className="mt-6 text-sm text-muted">
            No companies have been created yet.
          </p>
        )}
        {companies.data && companies.data.length > 0 && (
          <>
            {list.controls}
            <ul className="mt-6 divide-y divide-border">
              {list.rows.map((company) => (
                <li
                  className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  key={company.id}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-semibold text-foreground">
                        {company.name}
                      </h3>
                      <StatusBadge status={company.status} />
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      Tenant slug: {company.slug}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      Tenant Admin: {company.adminEmail ?? 'Not assigned'}{' '}
                      {company.adminMembershipStatus
                        ? `(${company.adminMembershipStatus.toLowerCase()})`
                        : ''}
                    </p>
                    {company.pendingInvitationExpiresAt && (
                      <p className="mt-1 text-xs text-muted">
                        Invitation expires{' '}
                        {new Date(
                          company.pendingInvitationExpiresAt,
                        ).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        const auth = queryClient.getQueryData<AuthSession>([
                          'auth',
                          'session',
                        ]);
                        if (auth?.session.scope === 'PLATFORM')
                          enterCompany(company.id, auth.session.id);
                      }}
                    >
                      Manage Company
                    </Button>
                    {!company.pendingInvitationId &&
                      company.status === 'ACTIVE' &&
                      (!company.adminMembershipStatus ||
                        company.adminMembershipStatus === 'SUSPENDED' ||
                        company.adminMembershipStatus === 'REVOKED') && (
                        <InviteTenantAdminForm
                          isPending={inviteTenantAdmin.isPending}
                          onInvite={(input) =>
                            inviteTenantAdmin.mutate({
                              ...input,
                              tenantId: company.id,
                            })
                          }
                        />
                      )}
                    {company.pendingInvitationId && (
                      <Button
                        disabled={resendInvitation.isPending}
                        onClick={() => resendInvitation.mutate(company.id)}
                        variant="outline"
                      >
                        Resend invitation
                      </Button>
                    )}
                    <ConfirmButton
                      disabled={updateStatus.isPending}
                      label={
                        company.status === 'ACTIVE' ? 'Deactivate' : 'Activate'
                      }
                      message={
                        (company.status === 'ACTIVE'
                          ? 'Deactivate '
                          : 'Activate ') +
                        company.name +
                        '?'
                      }
                      onConfirm={() =>
                        updateStatus.mutate({
                          tenantId: company.id,
                          status:
                            company.status === 'ACTIVE'
                              ? 'SUSPENDED'
                              : 'ACTIVE',
                        })
                      }
                    />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </main>
  );
}
