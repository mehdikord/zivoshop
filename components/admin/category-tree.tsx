"use client";

import Link from "next/link";
import {
  ChevronDown,
  ChevronLeft,
  ExternalLink,
  FolderPlus,
  Image as ImageIcon,
  Package,
  Pencil,
  Trash2,
} from "lucide-react";

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  sortOrder: number;
  isActive: boolean;
  parentId: string | null;
  parentName: string | null;
  productCount: number;
  childCount: number;
}

export type CategoryNode = CategoryItem & { children: CategoryNode[] };

/** Builds a nested tree from the flat list (input order is preserved per level). */
export function buildCategoryTree(items: CategoryItem[]): CategoryNode[] {
  const map = new Map<string, CategoryNode>();
  const roots: CategoryNode[] = [];

  items.forEach((item) => map.set(item.id, { ...item, children: [] }));
  items.forEach((item) => {
    const node = map.get(item.id)!;
    const parent = item.parentId ? map.get(item.parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  });

  return roots;
}

export function CategoryStatusBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--success-light)] px-2.5 py-1 text-[11px] font-semibold text-[var(--success)]">
      <span className="size-1.5 rounded-full bg-[var(--success)]" aria-hidden />
      فعال
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-secondary)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
      <span className="size-1.5 rounded-full bg-[var(--text-muted)]" aria-hidden />
      غیرفعال
    </span>
  );
}

export function CategoryThumb({
  image,
  name,
  className = "size-11",
}: {
  image: string | null;
  name: string;
  className?: string;
}) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--background)] ${className}`}
    >
      {image ? (
        <img src={image} alt={name} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <ImageIcon className="size-4 text-[var(--text-muted)]" aria-hidden />
      )}
    </span>
  );
}

const actionClass =
  "flex size-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-secondary)] hover:text-[var(--primary)]";

export function CategoryRowActions({
  category,
  onDelete,
}: {
  category: CategoryItem;
  onDelete: (cat: CategoryItem) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <Link
        href={`/admin/categories/new?parent=${category.id}`}
        className={actionClass}
        title="افزودن زیرمجموعه"
        aria-label={`افزودن زیرمجموعه به ${category.name}`}
      >
        <FolderPlus className="size-4" aria-hidden />
      </Link>
      <a
        href={`/products?category=${encodeURIComponent(category.slug)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${actionClass} hidden sm:flex`}
        title="مشاهده در فروشگاه"
        aria-label={`مشاهده ${category.name} در فروشگاه`}
      >
        <ExternalLink className="size-4" aria-hidden />
      </a>
      <Link
        href={`/admin/categories/${category.id}/edit`}
        className={actionClass}
        title="ویرایش"
        aria-label={`ویرایش ${category.name}`}
      >
        <Pencil className="size-4" aria-hidden />
      </Link>
      <button
        type="button"
        onClick={() => onDelete(category)}
        className="flex size-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--destructive-light)] hover:text-[var(--destructive)]"
        title="حذف"
        aria-label={`حذف ${category.name}`}
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </div>
  );
}

interface TreeProps {
  nodes: CategoryNode[];
  expanded: Set<string>;
  onToggle: (id: string) => void;
  onDelete: (cat: CategoryItem) => void;
  /** When set, only these ids are rendered (matches + their ancestors) and every branch is open. */
  visibleIds: Set<string> | null;
  /** Ids that directly match the active search/filter; other visible rows are dimmed ancestors. */
  matchIds: Set<string> | null;
}

function TreeNode({
  node,
  level,
  ...tree
}: TreeProps & { node: CategoryNode; level: number }) {
  const { expanded, onToggle, onDelete, visibleIds, matchIds } = tree;
  const children = visibleIds
    ? node.children.filter((c) => visibleIds.has(c.id))
    : node.children;
  const hasChildren = children.length > 0;
  const isOpen = hasChildren && (visibleIds !== null || expanded.has(node.id));
  const dimmed = matchIds !== null && !matchIds.has(node.id);

  return (
    <li>
      <div className="group flex items-center gap-2 rounded-xl px-2 py-2 transition-colors hover:bg-[var(--background)] sm:gap-3">
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onToggle(node.id)}
            disabled={visibleIds !== null}
            aria-expanded={isOpen}
            aria-label={isOpen ? `بستن ${node.name}` : `باز کردن ${node.name}`}
            className="flex size-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-secondary)] hover:text-[var(--text)] disabled:pointer-events-none"
          >
            {isOpen ? (
              <ChevronDown className="size-4" aria-hidden />
            ) : (
              <ChevronLeft className="size-4" aria-hidden />
            )}
          </button>
        ) : (
          <span className="flex size-7 shrink-0 items-center justify-center" aria-hidden>
            <span className="size-1.5 rounded-full bg-[var(--border)]" />
          </span>
        )}

        <div className={`flex min-w-0 flex-1 items-center gap-3 ${dimmed ? "opacity-55" : ""}`}>
          <CategoryThumb image={node.image} name={node.name} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link
                href={`/admin/categories/${node.id}/edit`}
                className={`truncate text-sm text-[var(--text)] hover:text-[var(--primary)] ${
                  level === 0 ? "font-bold" : "font-medium"
                }`}
              >
                {node.name}
              </Link>
              {node.children.length > 0 ? (
                <span className="rounded-full bg-[var(--surface-secondary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                  {node.children.length.toLocaleString("fa-IR")} زیرمجموعه
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--text-muted)]" dir="ltr">
              {node.slug}
            </p>
          </div>
        </div>

        <span className="hidden w-24 shrink-0 items-center gap-1.5 text-xs text-[var(--text-secondary)] md:flex">
          <Package className="size-3.5 text-[var(--text-muted)]" aria-hidden />
          {node.productCount.toLocaleString("fa-IR")} محصول
        </span>

        <span className="hidden w-20 shrink-0 sm:block">
          <CategoryStatusBadge active={node.isActive} />
        </span>

        <CategoryRowActions category={node} onDelete={onDelete} />
      </div>

      {isOpen ? (
        <ul className="ms-[21px] border-s border-dashed border-[var(--border)] ps-2 sm:ps-4">
          {children.map((child) => (
            <TreeNode key={child.id} node={child} level={level + 1} {...tree} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function CategoryTree(props: TreeProps) {
  const nodes = props.visibleIds
    ? props.nodes.filter((n) => props.visibleIds!.has(n.id))
    : props.nodes;

  return (
    <ul className="space-y-0.5 p-2 sm:p-3">
      {nodes.map((node) => (
        <TreeNode key={node.id} node={node} level={0} {...props} />
      ))}
    </ul>
  );
}
