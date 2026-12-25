import { DocumentsPage } from '@/features/people/documents';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; employeeId?: string }>;
}) {
  const { tab, employeeId } = await searchParams;
  return (
    <DocumentsPage key={employeeId} initialTab={tab} employeeId={employeeId} />
  );
}
