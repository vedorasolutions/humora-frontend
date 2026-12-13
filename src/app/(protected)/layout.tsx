import { AuthGate } from '@/components/auth-gate';

export default function ProtectedLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AuthGate scope="TENANT">{children}</AuthGate>;
}
