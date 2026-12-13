'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { getSession } from '@/lib/auth-api';

export function AuthGate({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const session = useQuery({
    queryKey: ['auth', 'session'],
    queryFn: getSession,
    retry: false,
  });

  useEffect(() => {
    if (session.isSuccess && !session.data) {
      router.replace('/login');
    }
  }, [router, session.data, session.isSuccess]);

  if (session.isPending || (session.isSuccess && !session.data)) {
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
        <h1 className="text-xl font-semibold text-white">
          Unable to verify your session
        </h1>
        <p className="mt-2 text-sm text-muted">
          Check that the backend is available, then sign in again.
        </p>
        <Link className="mt-4 text-sm text-accent underline" href="/login">
          Go to sign in
        </Link>
      </main>
    );
  }

  return children;
}
