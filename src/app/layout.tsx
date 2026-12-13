import type { Metadata } from 'next';
import { QueryProvider } from '@/providers/query-provider';
import { Toaster } from 'sonner';
import './globals.css';

export const metadata: Metadata = {
  title: 'HUMORA HRMS',
  description: 'Tenant-scoped human resources management',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>{children}</QueryProvider>
        <Toaster theme="light" position="bottom-right" />
      </body>
    </html>
  );
}
