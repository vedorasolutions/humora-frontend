import { FormulaLibrary } from '@/features/formulas/library';
export default async function FormulaPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; versionId?: string }>;
}) {
  const { code, versionId } = await searchParams;
  return (
    <FormulaLibrary
      key={code + ':' + versionId}
      initialCode={code}
      initialVersionId={versionId}
    />
  );
}
