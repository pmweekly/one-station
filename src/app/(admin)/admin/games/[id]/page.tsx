import GameForm from "@/components/admin/GameForm";

interface Props {
  params: Promise<{ id: string }>;
}

export const metadata = { title: "Edit Game" };

export default async function EditGamePage({ params }: Props) {
  const { id } = await params;
  return <GameForm gameId={parseInt(id, 10)} />;
}
