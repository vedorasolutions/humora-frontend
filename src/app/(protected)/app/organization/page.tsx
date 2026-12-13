import { Organization } from '@/features/organization/organization';
export default async function OrganizationPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  const { section } = await searchParams;
  return <Organization section={section} />;
}
