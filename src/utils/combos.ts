import type { Product } from '../data/catalog';
import type { StoreOffer } from '../types/store';

export const COMBO_OFFER_PREFIX = 'combo-';

export interface ComboDeal {
  id: string;
  title: string;
  productAId: string;
  productBId: string;
  comboPrice: number;
  active: boolean;
  createdAt: string;
}

interface StoredComboPayload {
  _combo: true;
  productAId: string;
  productBId: string;
  comboPrice: number;
}

export function isComboOffer(offer: Pick<StoreOffer, 'id' | 'description'>): boolean {
  if (offer.id.startsWith(COMBO_OFFER_PREFIX)) return true;
  if (!offer.description || !offer.description.startsWith('{')) return false;
  try {
    const parsed = JSON.parse(offer.description) as Partial<StoredComboPayload>;
    return parsed._combo === true;
  } catch {
    return false;
  }
}

export function parseComboOffers(offers: readonly StoreOffer[]): ComboDeal[] {
  const combos: ComboDeal[] = [];
  for (const offer of offers) {
    if (!isComboOffer(offer)) continue;
    try {
      const parsed = JSON.parse(offer.description) as Partial<StoredComboPayload>;
      if (
        parsed._combo === true &&
        typeof parsed.productAId === 'string' &&
        typeof parsed.productBId === 'string' &&
        typeof parsed.comboPrice === 'number' &&
        parsed.comboPrice > 0
      ) {
        combos.push({
          id: offer.id,
          title: offer.title || 'Special Combo',
          productAId: parsed.productAId,
          productBId: parsed.productBId,
          comboPrice: Math.round(parsed.comboPrice),
          active: offer.active !== false,
          createdAt: offer.createdAt || new Date().toISOString(),
        });
      }
    } catch {
      // ignore malformed combo entries
    }
  }
  return combos;
}

export function comboToStoreOffer(
  combo: ComboDeal,
  products: readonly Product[]
): StoreOffer {
  const prodA = products.find((p) => p.id === combo.productAId);
  const prodB = products.find((p) => p.id === combo.productBId);
  const combinedTotal = (prodA?.price ?? 0) + (prodB?.price ?? 0);
  const safePrice = Math.max(1, Math.round(combo.comboPrice));
  const discountPct =
    combinedTotal > safePrice
      ? Math.round(((combinedTotal - safePrice) / combinedTotal) * 100)
      : 0;

  const payload: StoredComboPayload = {
    _combo: true,
    productAId: combo.productAId,
    productBId: combo.productBId,
    comboPrice: safePrice,
  };

  return {
    id: combo.id.startsWith(COMBO_OFFER_PREFIX)
      ? combo.id
      : `${COMBO_OFFER_PREFIX}${combo.id}`,
    title:
      combo.title.trim() ||
      (prodA && prodB ? `${prodA.title} + ${prodB.title}` : 'Special Combo'),
    badgeText: `COMBO ₹${safePrice.toLocaleString('en-IN')}`,
    description: JSON.stringify(payload),
    discountPercent: discountPct,
    targetType: 'all',
    active: combo.active,
    createdAt: combo.createdAt || new Date().toISOString(),
  };
}
