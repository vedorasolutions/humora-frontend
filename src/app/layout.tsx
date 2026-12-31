import type { Metadata } from 'next';
import { QueryProvider } from '@/providers/query-provider';
import { ThemedToaster } from '@/providers/theme-provider';
import { themeInitializationScript } from '@/providers/theme-settings';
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
            __html: themeInitializationScript,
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
