import PageForm from "@/components/admin/PageForm";
export default async function EditPagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PageForm pageId={parseInt(id, 10)} />;
}
