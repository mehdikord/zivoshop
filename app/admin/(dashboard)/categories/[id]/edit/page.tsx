import { CategoryForm } from "@/components/admin/category-form/category-form";

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CategoryForm key={id} mode="edit" categoryId={id} />;
}
