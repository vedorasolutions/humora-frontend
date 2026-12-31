'use client';

import { Loader } from '@/components/ui/loader';
import { PageHeader } from '@/components/ui/workspace';

import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { StatusBadge, useList, ConfirmButton } from '@/components/ui/workspace';
import { Button, buttonVariants } from '@/components/ui/button';
import { apiRequest } from '@/lib/api-client';
import { enterCompany } from '@/lib/company';
import type { AuthSession } from '@/lib/auth-api';
import { companiesQuery, dashboardQuery, errorMessage } from './companies-api';

const development = process.env.NODE_ENV === 'development';

interface InviteTenantAdminInput {
  adminName: string;
  adminEmail: string;
  adminMobile: string;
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
  const [adminMobile, setAdminMobile] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onInvite({ adminName, adminEmail, adminMobile });
    setAdminName('');
    setAdminEmail('');
    setAdminMobile('');
  }

  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-accent">
        {development ? 'Approve Tenant Admin' : 'Set up Tenant Admin'}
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
        <label className="space-y-1 text-foreground">
          Admin mobile (optional)
          <input
            type="tel"
            autoComplete="tel"
            value={adminMobile}
            maxLength={22}
            onChange={(event) => setAdminMobile(event.target.value)}
            className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2 text-foreground outline-none focus:border-accent"
          />
        </label>
        <Button disabled={isPending} type="submit">
          {isPending ? 'Saving…' : development ? 'Approve admin' : 'Save admin'}
        </Button>
      </form>
    </details>
  );
}

export function CompaniesPage() {
  const queryClient = useQueryClient();
  const companies = useQuery(companiesQuery);
  const inviteTenantAdmin = useMutation({
    mutationFn: (input: InviteTenantAdminInput & { tenantId: string }) =>
      apiRequest<{ adminApproved: boolean }>(
        `/platform-admin/companies/${input.tenantId}/invitations`,
        {
          method: 'POST',
          body: JSON.stringify({
            adminName: input.adminName,
            adminEmail: input.adminEmail,
            adminMobile: input.adminMobile,
          }),
        },
      ),
    onSuccess: async ({ adminApproved }) => {
      toast.success(
        adminApproved
          ? 'Tenant Admin approved.'
          : 'Tenant Admin invitation sent.',
      );
      await queryClient.invalidateQueries({
        queryKey: companiesQuery.queryKey,
      });
      await queryClient.invalidateQueries({ queryKey: dashboardQuery.queryKey });
    },
    onError: async (error) => {
      toast.error(errorMessage(error));
      await queryClient.invalidateQueries({
        queryKey: companiesQuery.queryKey,
      });
    },
  });
  const updateStatus = useMutation({
    mutationFn: (input: { tenantId: string; status: 'ACTIVE' | 'SUSPENDED' }) =>
      apiRequest(`/platform-admin/companies/${input.tenantId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: input.status }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: companiesQuery.queryKey,
      });
      await queryClient.invalidateQueries({ queryKey: dashboardQuery.queryKey });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const resendInvitation = useMutation({
    mutationFn: (tenantId: string) =>
      apiRequest<{ adminApproved: boolean }>(
        `/platform-admin/companies/${tenantId}/resend-invitation`,
        {
          method: 'POST',
        },
      ),
    onSuccess: ({ adminApproved }) =>
      toast.success(
        adminApproved
          ? 'Tenant Admin approved.'
          : 'Replacement invitation sent.',
      ),
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: companiesQuery.queryKey,
      });
      await queryClient.invalidateQueries({ queryKey: dashboardQuery.queryKey });
    },
  });
  const list = useList(companies.data ?? [], (company) =>
    [company.name, company.status, company.adminEmail, company.slug].join(' '),
  );

  return (
    <main className="space-y-5">
      <PageHeader
        title="Companies"
        icon="company"
        subtitle={
          development
            ? 'Manage company activation and approve pending Tenant Admins.'
            : 'Manage activation and resend outstanding invitations.'
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => void companies.refetch()} variant="outline">
            Refresh
          </Button>
          <Link href="/platform/companies/new" className={buttonVariants()}>
            Create company
          </Link>
        </div>
      </PageHeader>
      <section className="panel">
        {companies.isPending && <Loader label="Loading companies" />}
        {companies.isError && (
          <p className="mt-6 text-sm text-rose-700" role="alert">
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
            <ul className="mt-5 space-y-3">
              {list.rows.map((company) => (
                <li className="workspace-list-row !p-5" key={company.id}>
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="workflow-icon">
                      <Building2 size={21} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="font-semibold text-foreground">
                          {company.name}
                        </h2>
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
                        {development
                          ? 'Approve Tenant Admin'
                          : 'Resend invitation'}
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
