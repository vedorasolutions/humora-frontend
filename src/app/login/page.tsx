import { Loader } from '@/components/ui/loader';
import { Suspense } from 'react';
import { LoginForm } from '@/features/auth/login-form';

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-screen max-w-5xl items-center px-6">
          <Loader label="Loading sign-in" />
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
