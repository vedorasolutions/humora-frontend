'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import { apiRequest } from '@/lib/api-client';
import { companiesQuery, errorMessage } from './companies-api';

const development = process.env.NODE_ENV === 'development';

interface CreateCompanyInput {
  companyName: string;
  adminName: string;
  adminEmail: string;
}

export function CreateCompanyPage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [form, setForm] = useState<CreateCompanyInput>({
    companyName: '',
    adminName: '',
    adminEmail: '',
  });

  const createCompany = useMutation({
    mutationFn: (input: CreateCompanyInput) =>
      apiRequest<{ invitationSent: boolean; adminApproved: boolean }>(
        '/platform-admin/companies',
        {
          method: 'POST',
          body: JSON.stringify(input),
        },
      ),
    onSuccess: async ({ invitationSent, adminApproved }) => {
      if (adminApproved) {
        toast.success('Company created and Tenant Admin approved.');
      } else if (invitationSent) {
        toast.success('Company created and Tenant Admin invitation sent.');
      } else {
        toast.warning(
          'Company created. Email delivery failed. You can resend the invitation from Companies.',
        );
      }
      await queryClient.invalidateQueries({
        queryKey: companiesQuery.queryKey,
      });
      router.push('/platform/companies');
    },
    onError: async (error) => {
      toast.error(errorMessage(error));
      await queryClient.invalidateQueries({
        queryKey: companiesQuery.queryKey,
      });
    },
  });
  function submitCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createCompany.mutate(form);
  }

  return (
    <main className="space-y-5">
      <section className="panel">
        <h1 className="text-xl font-semibold">Create company</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          {development
            ? 'The company and its Tenant Admin will be active immediately. The admin can sign in with code 123456.'
            : 'HUMORA creates its internal tenant slug and sends the initial Tenant Admin an invitation link.'}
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
          <div className="flex flex-wrap gap-2 sm:col-span-2 [&>button]:h-auto [&>button]:whitespace-normal">
            <Button disabled={createCompany.isPending} type="submit">
              {createCompany.isPending
                ? 'Creating…'
                : development
                  ? 'Create company and approve admin'
                  : 'Create company and invite admin'}
            </Button>
            <Link
              href="/platform/companies"
              className={buttonVariants({ variant: 'outline' })}
            >
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}
