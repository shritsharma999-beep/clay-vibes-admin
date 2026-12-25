export const MIN_RANDOM_RATING = 3.8;
export const MAX_RANDOM_RATING = 5.0;
export const MIN_RANDOM_REVIEWS = 47;
export const MAX_RANDOM_REVIEWS = 120;

export interface ReviewStats {
  rating: number;
  reviewCount: number;
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Generates deterministic pseudo-random rating (3.8 - 5.0) and review count
 * (47 - 120) for a product ID so existing, upcoming, and newly added items
 * always show realistic reviews inside this range without flickering.
 */
export function getRandomizedReviewStats(productId: string): ReviewStats {
  const key = productId || 'default-product';
  const ratingHash = hashSeed(`${key}:rating`);
  const reviewHash = hashSeed(`${key}:reviews`);

  const ratingSteps = Math.round((MAX_RANDOM_RATING - MIN_RANDOM_RATING) * 10) + 1;
  const rating = Number(
    (MIN_RANDOM_RATING + (ratingHash % ratingSteps) * 0.1).toFixed(1)
  );

  const reviewSpan = MAX_RANDOM_REVIEWS - MIN_RANDOM_REVIEWS + 1;
  const reviewCount = MIN_RANDOM_REVIEWS + (reviewHash % reviewSpan);

  return { rating, reviewCount };
}

export function applyRandomizedReviewStats<
  T extends { id: string; rating: number; reviewCount: number },
>(product: T): T {
  const { rating, reviewCount } = getRandomizedReviewStats(product.id);
  return {
    ...product,
    rating,
    reviewCount,
  };
}
