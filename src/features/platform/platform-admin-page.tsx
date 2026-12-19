'use client';

import { useQuery } from '@tanstack/react-query';
import { Building2, CircleCheck, Mail, PauseCircle } from 'lucide-react';
import { companiesQuery, errorMessage } from './companies-api';

export function PlatformAdminPage() {
  const companies = useQuery(companiesQuery);

  return (
    <main className="space-y-5">
      <h1 className="text-lg font-semibold">Platform administration</h1>
      {companies.isPending && (
        <p role="status" className="text-sm text-muted">
          Loading companies…
        </p>
      )}
      {companies.isError && (
        <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
          {errorMessage(companies.error)}
        </p>
      )}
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
    </main>
  );
}
