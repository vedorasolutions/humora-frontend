'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { getSession, signOut } from '@/lib/auth-api';

export default function ApplicationHomePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useQuery({
    queryKey: ['auth', 'session'],
    queryFn: getSession,
  });

  async function handleSignOut() {
    try {
      await signOut();
      await queryClient.invalidateQueries({ queryKey: ['auth', 'session'] });
      router.replace('/login');
    } catch {
      toast.error('Unable to sign out. Try again.');
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-10 sm:px-10">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            HUMORA HRMS
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-white">
            Welcome, {session.data?.user.name ?? 'there'}
          </h1>
          <p className="mt-2 text-sm text-muted">
            Signed in to your tenant as {session.data?.user.email ?? ''}
          </p>
        </div>
        <Button onClick={handleSignOut} variant="outline">
          Sign out
        </Button>
      </header>

      <section className="mt-10 rounded-xl border border-border bg-surface p-6">
        <h2 className="text-lg font-semibold text-white">Your workspace</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Your access is limited to the tenant and branches assigned to your
          membership.
        </p>
        <Link
          className="mt-5 inline-flex rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-slate-950 hover:bg-cyan-300"
          href="/admin"
        >
          Tenant administration
        </Link>
      </section>
    </main>
  );
}
