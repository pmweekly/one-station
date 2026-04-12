import CollectionForm from "@/components/admin/CollectionForm";
export const metadata = { title: "Edit Collection" };
export default async function EditCollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CollectionForm collectionId={parseInt(id, 10)} />;
}
