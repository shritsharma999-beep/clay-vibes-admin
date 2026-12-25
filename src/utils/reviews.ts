import type { StoreOffer } from '../types/store';

export const REVIEW_OFFER_PREFIX = 'review-';

export interface CustomerReview {
  id: string;
  authorName: string;
  verifiedBuyer: boolean;
  dateText: string;
  rating: number;
  text: string;
  images: string[];
  visible: boolean;
  createdAt: string;
}

export function isReviewOffer(offer: Pick<StoreOffer, 'id'>): boolean {
  return offer.id.startsWith(REVIEW_OFFER_PREFIX);
}

export function formatDefaultReviewDate(date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yy = String(date.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
}

export function parseReviewsFromOffers(
  offers: readonly StoreOffer[]
): CustomerReview[] {
  const items: CustomerReview[] = [];
  for (const offer of offers) {
    if (!isReviewOffer(offer) || !offer.description) continue;
    try {
      const parsed = JSON.parse(offer.description) as Partial<CustomerReview>;
      const ratingNum =
        typeof parsed.rating === 'number' && Number.isFinite(parsed.rating)
          ? Math.max(1, Math.min(5, Math.round(parsed.rating)))
          : 5;
      items.push({
        id: offer.id,
        authorName:
          typeof parsed.authorName === 'string' && parsed.authorName.trim()
            ? parsed.authorName
            : offer.title || 'Customer',
        verifiedBuyer: parsed.verifiedBuyer !== false,
        dateText:
          typeof parsed.dateText === 'string'
            ? parsed.dateText
            : formatDefaultReviewDate(),
        rating: ratingNum,
        text: typeof parsed.text === 'string' ? parsed.text : '',
        images: Array.isArray(parsed.images)
          ? parsed.images.filter(
              (u): u is string => typeof u === 'string' && u.trim().length > 0
            )
          : [],
        visible: parsed.visible !== false,
        createdAt:
          typeof parsed.createdAt === 'string'
            ? parsed.createdAt
            : offer.createdAt,
      });
    } catch {
      // Ignore malformed rows
    }
  }
  return items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export function reviewToStoreOffer(review: CustomerReview): StoreOffer {
  const safeRating = Math.max(1, Math.min(5, Math.round(review.rating || 5)));
  const cleanedImages = review.images
    .filter((u) => typeof u === 'string' && u.trim().length > 0)
    .map((u) => u.trim());
  const payload: CustomerReview = {
    ...review,
    authorName: review.authorName.trim(),
    dateText: review.dateText.trim(),
    rating: safeRating,
    text: review.text.trim(),
    images: cleanedImages,
    visible: review.visible !== false,
  };
  return {
    id: review.id.startsWith(REVIEW_OFFER_PREFIX)
      ? review.id
      : `${REVIEW_OFFER_PREFIX}${review.id}`,
    title: payload.authorName || 'Customer Review',
    badgeText: 'REVIEW',
    description: JSON.stringify(payload),
    discountPercent: 0,
    targetType: 'all',
    // Keep offers.active false so discount/offer queries never treat a review as a promo
    active: false,
    createdAt: payload.createdAt || new Date().toISOString(),
  };
}
