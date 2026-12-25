import type { Product } from '../data/catalog';

export const MIN_BUILD_BOX_PRODUCTS = 1;
export const DEFAULT_BUILD_BOX_PRODUCT_COUNT = 6;
export const DEFAULT_BUILD_BOX_QUANTITY = 3;
export const DEFAULT_BUILD_BOX_PRICE = 999;

export interface BuildBoxOfferConfig {
  quantity: number;
  price: number;
}

/**
 * Reads quantity and offer price from `buildBoxBadgeText` (e.g. "3@₹999", "4@₹1,299").
 * Falls back to 3 @ ₹999 when empty or invalid.
 */
export function parseBuildBoxOffer(badgeText?: string | null): BuildBoxOfferConfig {
  const raw = (badgeText ?? '').trim();
  if (!raw) {
    return {
      quantity: DEFAULT_BUILD_BOX_QUANTITY,
      price: DEFAULT_BUILD_BOX_PRICE,
    };
  }
  const match = raw.match(/(\d+)\s*(?:@|for|at|in|·|-|\s)\s*₹?\s*([\d,]+)/i);
  if (match) {
    const qty = Math.max(1, Math.min(20, Number.parseInt(match[1], 10)));
    const price = Math.max(1, Number.parseInt(match[2].replace(/,/g, ''), 10));
    if (Number.isFinite(qty) && Number.isFinite(price)) {
      return { quantity: qty, price };
    }
  }
  return {
    quantity: DEFAULT_BUILD_BOX_QUANTITY,
    price: DEFAULT_BUILD_BOX_PRICE,
  };
}

export function formatBuildBoxBadgeText(quantity: number, price: number): string {
  const safeQty = Math.max(
    1,
    Math.min(20, Math.round(Number(quantity)) || DEFAULT_BUILD_BOX_QUANTITY)
  );
  const safePrice = Math.max(
    1,
    Math.round(Number(price)) || DEFAULT_BUILD_BOX_PRICE
  );
  return `${safeQty} · ₹${safePrice.toLocaleString('en-IN')}`;
}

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
