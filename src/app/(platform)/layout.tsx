import { AuthGate } from '@/components/auth-gate';

export default function PlatformLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AuthGate scope="PLATFORM">{children}</AuthGate>;
}
