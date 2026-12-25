import type { Product } from '../data/catalog';

export const MIN_PRODUCT_IMAGES = 2;
export const MAX_PRODUCT_IMAGES = 10;

export function getProductGalleryImages(
  product: Pick<Product, 'primaryImage' | 'secondaryImage' | 'images'>
): string[] {
  const candidates: string[] = [];
  if (Array.isArray(product.images) && product.images.length > 0) {
    candidates.push(...product.images);
  }
  if (product.primaryImage) candidates.push(product.primaryImage);
  if (product.secondaryImage) candidates.push(product.secondaryImage);

  const unique: string[] = [];
  for (const url of candidates) {
    const trimmed = typeof url === 'string' ? url.trim() : '';
    if (!trimmed) continue;
    if (!unique.includes(trimmed)) {
      unique.push(trimmed);
    }
    if (unique.length >= MAX_PRODUCT_IMAGES) break;
  }

  return unique;
}
