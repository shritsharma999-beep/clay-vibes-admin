import type { StoreOffer } from '../types/store';

export const PICK_ANY_META_ID = 'section-meta-pick-any';
export const BOGO_META_ID = 'section-meta-bogo';

export type SpecialSectionKey = 'pick-any' | 'bogo';

export interface SpecialSectionMeta {
  iconImage: string;
  iconBadgeText: string;
  iconTitle: string;
  banners: string[];
}

export const EMPTY_SECTION_META: SpecialSectionMeta = {
  iconImage: '',
  iconBadgeText: '',
  iconTitle: '',
  banners: [],
};

export function getMetaOfferId(key: SpecialSectionKey): string {
  return key === 'pick-any' ? PICK_ANY_META_ID : BOGO_META_ID;
}

export function isSectionMetaOffer(offer: Pick<StoreOffer, 'id'>): boolean {
  return offer.id === PICK_ANY_META_ID || offer.id === BOGO_META_ID;
}

export function getSectionMeta(
  offers: readonly StoreOffer[],
  key: SpecialSectionKey
): SpecialSectionMeta {
  const id = getMetaOfferId(key);
  const found = offers.find((o) => o.id === id);
  if (!found || !found.description) return { ...EMPTY_SECTION_META };
  try {
    const parsed = JSON.parse(found.description) as Partial<SpecialSectionMeta>;
    return {
      iconImage: typeof parsed.iconImage === 'string' ? parsed.iconImage : '',
      iconBadgeText:
        typeof parsed.iconBadgeText === 'string' ? parsed.iconBadgeText : '',
      iconTitle: typeof parsed.iconTitle === 'string' ? parsed.iconTitle : '',
      banners: Array.isArray(parsed.banners)
        ? parsed.banners.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        : [],
    };
  } catch {
    return { ...EMPTY_SECTION_META };
  }
}

export function sectionMetaToStoreOffer(
  key: SpecialSectionKey,
  meta: SpecialSectionMeta
): StoreOffer {
  return {
    id: getMetaOfferId(key),
    title: key === 'pick-any' ? 'Pick Any Visual Settings' : 'Buy 1 Get 1 Visual Settings',
    badgeText: 'META',
    description: JSON.stringify({
      iconImage: meta.iconImage.trim(),
      iconBadgeText: meta.iconBadgeText,
      iconTitle: meta.iconTitle,
      banners: meta.banners.filter((u) => typeof u === 'string' && u.trim().length > 0),
    }),
    discountPercent: 0,
    targetType: 'all',
    active: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}
