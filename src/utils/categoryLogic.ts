import type { Product } from '../data/catalog';

export const CATEGORY_DELETE_BLOCKED_MESSAGE =
  'Move all products out of this category before deleting it.';

export const LAST_CATEGORY_DELETE_BLOCKED_MESSAGE =
  'At least one category must remain in the inventory.';

export function getCategoryDeleteBlockMessage(
  categoryId: string,
  products: readonly Pick<Product, 'category'>[],
  categoryCount: number
): string | null {
  if (categoryCount <= 1) return LAST_CATEGORY_DELETE_BLOCKED_MESSAGE;
  if (products.some((product) => product.category === categoryId)) {
    return CATEGORY_DELETE_BLOCKED_MESSAGE;
  }
  return null;
}
