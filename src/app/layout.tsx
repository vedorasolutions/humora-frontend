import type { Metadata } from 'next';
import { QueryProvider } from '@/providers/query-provider';
import { ThemedToaster } from '@/providers/theme-provider';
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
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try { document.documentElement.dataset.theme = localStorage.getItem('humora-theme') === 'dark' ? 'dark' : 'light'; } catch {}",
          }}
        />
      </head>
      <body>
        <QueryProvider>{children}</QueryProvider>
        <ThemedToaster />
      </body>
    </html>
  );
}
