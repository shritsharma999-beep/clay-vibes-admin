import type { CategoryTile, Product } from '../data/catalog';

export const MAX_CATEGORY_SHORTCUTS = 20;

export interface CategoryShortcutOption {
  id: string;
  label: string;
  image: string;
  cropClass?: string;
}

export function getCategoryShortcutOptions(
  categories: readonly CategoryTile[],
  _products: readonly Product[] = []
): CategoryShortcutOption[] {
  return categories.slice(0, MAX_CATEGORY_SHORTCUTS).map((category) => ({
    id: `category:${category.id}`,
    label: category.title,
    image: category.image,
    cropClass: category.cropClass,
  }));
}

export function getVisibleCategoryShortcutIds(
  selectedIds: readonly string[] | null | undefined,
  options: readonly CategoryShortcutOption[]
): string[] {
  const availableIds = new Set(options.map((option) => option.id));
  const validSelectedIds = Array.isArray(selectedIds)
    ? [
        ...new Set(
          selectedIds.filter(
            (id): id is string => typeof id === 'string' && availableIds.has(id)
          )
        ),
      ]
    : [];

  const ids = validSelectedIds.length
    ? validSelectedIds
    : options.map((option) => option.id);

  return ids.slice(0, MAX_CATEGORY_SHORTCUTS);
}
