import { ProgramLearnView } from "@/features/programs/ui/learn/ProgramLearnView";

// Focused learning page for enrolled patients (player + lessons). Lives outside /programs so
// it doesn't inherit the marketing navbar and breadcrumb from programs/layout.tsx.
export default async function ProgramLearnPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProgramLearnView programId={Number(id)} />;
}
