import ArticleForm from "@/components/admin/ArticleForm";
export const metadata = { title: "Edit Article" };
export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ArticleForm articleId={parseInt(id, 10)} />;
}
