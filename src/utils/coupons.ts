import type { StoreOffer } from '../types/store';
import { formatINR } from './storeLogic';

export const COUPON_OFFER_PREFIX = 'coupon-';

export type CouponDiscountType = 'flat' | 'percent';

export interface StoreCoupon {
  id: string;
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minCartValue: number;
  maxDiscount?: number;
  description: string;
  active: boolean;
  createdAt: string;
}

export interface CouponEvaluation {
  valid: boolean;
  reason?: 'empty' | 'not_found' | 'inactive' | 'min_cart';
  message?: string;
  remainingAmount?: number;
  discountAmount: number;
  coupon?: StoreCoupon;
}

export function isCouponOffer(offer: Pick<StoreOffer, 'id'>): boolean {
  return offer.id.startsWith(COUPON_OFFER_PREFIX);
}

export function normalizeCouponCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function parseCouponsFromOffers(
  offers: readonly StoreOffer[]
): StoreCoupon[] {
  const list: StoreCoupon[] = [];
  for (const offer of offers) {
    if (!isCouponOffer(offer) || !offer.description) continue;
    try {
      const parsed = JSON.parse(offer.description) as Partial<StoreCoupon>;
      const code = normalizeCouponCode(parsed.code || offer.promoCode || offer.title || '');
      if (!code) continue;
      const discountType: CouponDiscountType =
        parsed.discountType === 'percent' ? 'percent' : 'flat';
      const discountValue =
        typeof parsed.discountValue === 'number' && Number.isFinite(parsed.discountValue)
          ? Math.max(1, parsed.discountValue)
          : 0;
      const minCartValue =
        typeof parsed.minCartValue === 'number' && Number.isFinite(parsed.minCartValue)
          ? Math.max(0, Math.round(parsed.minCartValue))
          : 0;
      const maxDiscount =
        typeof parsed.maxDiscount === 'number' &&
        Number.isFinite(parsed.maxDiscount) &&
        parsed.maxDiscount > 0
          ? Math.round(parsed.maxDiscount)
          : undefined;
      list.push({
        id: offer.id,
        code,
        discountType,
        discountValue,
        minCartValue,
        maxDiscount,
        description: typeof parsed.description === 'string' ? parsed.description : '',
        active: parsed.active !== false,
        createdAt:
          typeof parsed.createdAt === 'string'
            ? parsed.createdAt
            : offer.createdAt,
      });
    } catch {
      // Ignore malformed coupon rows
    }
  }
  return list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export function couponToStoreOffer(coupon: StoreCoupon): StoreOffer {
  const cleanCode = normalizeCouponCode(coupon.code);
  const safeVal =
    coupon.discountType === 'percent'
      ? Math.max(1, Math.min(100, Math.round(coupon.discountValue)))
      : Math.max(1, Math.round(coupon.discountValue));
  const safeMin = Math.max(0, Math.round(coupon.minCartValue || 0));
  const safeCap =
    coupon.discountType === 'percent' && coupon.maxDiscount && coupon.maxDiscount > 0
      ? Math.round(coupon.maxDiscount)
      : undefined;

  const payload: StoreCoupon = {
    ...coupon,
    code: cleanCode,
    discountValue: safeVal,
    minCartValue: safeMin,
    maxDiscount: safeCap,
    description: coupon.description.trim(),
    active: coupon.active !== false,
  };

  return {
    id: coupon.id.startsWith(COUPON_OFFER_PREFIX)
      ? coupon.id
      : `${COUPON_OFFER_PREFIX}${coupon.id}`,
    title: cleanCode,
    badgeText:
      coupon.discountType === 'percent'
        ? `${safeVal}% OFF`
        : `${formatINR(safeVal)} OFF`,
    description: JSON.stringify(payload),
    discountPercent: coupon.discountType === 'percent' ? safeVal : 0,
    promoCode: cleanCode,
    targetType: 'all',
    // Keep offers.active false so discount badges / promo queries ignore coupons
    active: false,
    createdAt: payload.createdAt || new Date().toISOString(),
  };
}

export function evaluateCoupon(
  rawCode: string,
  subtotal: number,
  coupons: readonly StoreCoupon[]
): CouponEvaluation {
  const code = normalizeCouponCode(rawCode);
  if (!code) {
    return {
      valid: false,
      reason: 'empty',
      message: 'Please enter a coupon code.',
      discountAmount: 0,
    };
  }

  const found = coupons.find((c) => normalizeCouponCode(c.code) === code);
  if (!found) {
    return {
      valid: false,
      reason: 'not_found',
      message: `Coupon code "${code}" is invalid or does not exist.`,
      discountAmount: 0,
    };
  }

  if (!found.active) {
    return {
      valid: false,
      reason: 'inactive',
      message: `Coupon code "${found.code}" is currently paused.`,
      discountAmount: 0,
      coupon: found,
    };
  }

  if (found.minCartValue > 0 && subtotal < found.minCartValue) {
    const remaining = Math.max(1, Math.ceil(found.minCartValue - subtotal));
    return {
      valid: false,
      reason: 'min_cart',
      remainingAmount: remaining,
      message: `Add ${formatINR(remaining)} more to cart to apply ${found.code} (minimum order ${formatINR(found.minCartValue)}).`,
      discountAmount: 0,
      coupon: found,
    };
  }

  let discount =
    found.discountType === 'percent'
      ? Math.round((subtotal * found.discountValue) / 100)
      : Math.round(found.discountValue);

  if (found.discountType === 'percent' && found.maxDiscount && found.maxDiscount > 0) {
    discount = Math.min(discount, found.maxDiscount);
  }

  // Never discount more than the cart subtotal
  discount = Math.max(0, Math.min(discount, Math.round(subtotal)));

  return {
    valid: true,
    discountAmount: discount,
    coupon: found,
    message: `${found.code} applied! You saved ${formatINR(discount)}.`,
  };
}
