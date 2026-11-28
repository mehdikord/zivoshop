import { CategoryForm } from "@/components/admin/category-form/category-form";

export default async function NewCategoryPage({
  searchParams,
}: {
  searchParams: Promise<{ parent?: string | string[] }>;
}) {
  const { parent } = await searchParams;
  return (
    <CategoryForm
      mode="create"
      defaultParentId={typeof parent === "string" ? parent : undefined}
    />
  );
}
