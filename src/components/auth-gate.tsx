'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { selected, exitCompany } from '@/lib/company';
import { getSession } from '@/lib/auth-api';

export function AuthGate({
  children,
  scope = 'TENANT',
}: Readonly<{
  children: React.ReactNode;
  scope?: 'TENANT' | 'PLATFORM';
}>) {
  const router = useRouter();
  const session = useQuery({
    queryKey: ['auth', 'session'],
    queryFn: getSession,
    retry: false,
  });

  const managing =
    scope === 'TENANT' &&
    selected &&
    session.data?.session.scope === 'PLATFORM' &&
    selected.session === session.data.session.id;
  useEffect(() => {
    if (selected && session.isSuccess && !managing) {
      exitCompany(
        session.data?.session.scope === 'PLATFORM' ? '/platform' : '/login',
      );
      return;
    }
    if (managing) return;
    if (session.isSuccess && !session.data) {
      router.replace(scope === 'PLATFORM' ? '/login?scope=platform' : '/login');
    } else if (session.isSuccess && session.data?.session.scope !== scope) {
      router.replace(
        session.data?.session.scope === 'PLATFORM' ? '/platform' : '/app',
      );
    }
  }, [managing, router, scope, session.data, session.isSuccess]);

  if (
    session.isPending ||
    (session.isSuccess &&
      (!session.data ||
        (selected ? !managing : session.data.session.scope !== scope)))
  ) {
    return (
      <main className="mx-auto flex min-h-screen max-w-5xl items-center px-6">
        <p className="text-sm text-muted" role="status">
          Checking your session…
        </p>
      </main>
    );
  }

  if (session.isError) {
    return (
      <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6">
        <h1 className="text-xl font-semibold text-foreground">
          Unable to verify your session
        </h1>
        <p className="mt-2 text-sm text-muted">
          Check that the backend is available, then sign in again.
        </p>
        <Link
          className="mt-4 text-sm text-accent underline"
          href={scope === 'PLATFORM' ? '/login?scope=platform' : '/login'}
        >
          Go to sign in
        </Link>
      </main>
    );
  }

  return children;
}
