import { Shell } from '@/features/workspace/shell';
import { AuthGate } from '@/components/auth-gate';

export default function ProtectedLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AuthGate scope="TENANT">
      <Shell>{children}</Shell>
    </AuthGate>
  );
}
