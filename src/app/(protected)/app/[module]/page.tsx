'use client';
import { useContext } from 'react';
import { usePathname } from 'next/navigation';
import { navigation, WorkspaceContext } from '@/features/workspace/navigation';
import { PageHeader } from '@/components/ui/workspace';
export default function Preview() {
  const path = usePathname();
  const item = navigation(useContext(WorkspaceContext).permissions).find(
    (entry) => entry.href === path,
  );
  if (!item) return null;
  return (
    <main>
      <PageHeader title={item.title} />
      <section className="panel">
        <item.icon className="mb-4 text-primary" />
        <h2>Coming soon</h2>
        <p className="mt-2 text-sm text-muted">{item.description}</p>
      </section>
    </main>
  );
}
