import type { Product } from '../data/catalog';

export const MIN_BUILD_BOX_PRODUCTS = 1;
export const DEFAULT_BUILD_BOX_PRODUCT_COUNT = 6;

export function getBuildBoxProductIds(
  selectedIds: readonly string[] | null | undefined,
  products: readonly Product[]
): string[] {
  const availableIds = new Set(products.map((product) => product.id));
  const validSelectedIds = Array.isArray(selectedIds)
    ? [...new Set(
        selectedIds.filter(
          (id): id is string => typeof id === 'string' && availableIds.has(id)
        )
      )]
    : [];

  if (validSelectedIds.length >= MIN_BUILD_BOX_PRODUCTS) {
    return validSelectedIds;
  }

  return products
    .slice(0, DEFAULT_BUILD_BOX_PRODUCT_COUNT)
    .map((product) => product.id);
}
