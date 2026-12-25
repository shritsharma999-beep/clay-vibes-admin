import { useStore } from '../context/StoreContext';
import {
  getCategoryShortcutOptions,
  getVisibleCategoryShortcutIds,
  MAX_CATEGORY_SHORTCUTS,
} from '../utils/categoryShortcuts';
import type { PageRoute } from '../utils/router';
import { SafeImage } from './SafeImage';

const IMG_CLAY_JAR = '/src/assets/images/product_clay_jar_1797445436255.jpg';

interface CategoryStripProps {
  onNavigate: (route: PageRoute) => void;
}

interface ExploreBubble {
  id: string;
  label: string;
  image: string;
  cropClass?: string;
  route: PageRoute;
}

export function CategoryStrip({ onNavigate }: CategoryStripProps) {
  const { categories, homepageSettings } = useStore();
  const fallbackImg = IMG_CLAY_JAR;
  const shortcutOptions = getCategoryShortcutOptions(categories);
  const visibleShortcutIds = new Set(
    getVisibleCategoryShortcutIds(
      homepageSettings.visibleCategoryShortcutIds,
      shortcutOptions
    )
  );

  const showPick3 = homepageSettings.showPick3Shortcut !== false;
  const pick3Bubble: ExploreBubble = {
    id: 'special:pick-3-999',
    label: 'Pick Any 3 @ ₹999',
    image: '/assets/build-your-box.png',
    cropClass: 'object-center',
    route: { page: 'build-box' },
  };

  const categoryItems: ExploreBubble[] = categories
    .map((cat) => ({
      id: `category:${cat.id}`,
      label: cat.title,
      image: cat.image || fallbackImg,
      cropClass: cat.cropClass,
      route: { page: 'shop' as const, category: cat.id },
    }))
    .filter((item) => visibleShortcutIds.has(item.id))
    .slice(0, MAX_CATEGORY_SHORTCUTS);

  const items: ExploreBubble[] = showPick3
    ? [pick3Bubble, ...categoryItems]
    : categoryItems;

  return (
    <section
      id="collections"
      className="w-full py-3 sm:py-4"
    >
      <h2 className="font-serif text-2xl sm:text-3xl font-bold text-center text-[#1D0B3B] mb-2 px-4">
        {homepageSettings.exploreHeadingLead}{' '}
        <span className="text-[#9277FF]">{homepageSettings.exploreHeadingAccent}</span>
      </h2>

      <div className="relative w-full">
        <div className="flex items-start justify-start lg:justify-center gap-3 sm:gap-4 overflow-x-auto pt-2 pb-0.5 px-4 sm:px-6 lg:px-8">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.route)}
              className="group flex flex-col items-center gap-1.5 w-26 sm:w-30 shrink-0 text-center cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7B5CFA] rounded-xl"
            >
              <div
                className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 shadow-sm group-hover:scale-105 transition-all duration-200 ${
                  item.id === 'special:pick-3-999'
                    ? 'bg-[#EFEAFC] border-2 border-[#7B5CFA] group-hover:border-[#3B1785]'
                    : 'bg-[#EFEAFC] border border-[#E0D7FE] group-hover:border-[#7B5CFA]'
                }`}
              >
                <div className="w-full h-full rounded-full overflow-hidden">
                  <SafeImage
                    src={item.image}
                    alt={item.label}
                    loading="lazy"
                    className={`w-full h-full object-cover ${
                      item.cropClass ?? 'object-center'
                    }`}
                  />
                </div>
                {item.id === 'special:pick-3-999' && (
                  <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#7B5CFA] text-white text-[10px] font-extrabold tracking-wide whitespace-nowrap shadow-sm">
                    3 @ ₹999
                  </span>
                )}
              </div>
              <span
                className={`font-serif text-sm sm:text-base font-bold tracking-[-0.01em] leading-snug transition-colors ${
                  item.id === 'special:pick-3-999'
                    ? 'text-[#3B1785] group-hover:text-[#7B5CFA] mt-0.5'
                    : 'text-[#1D0B3B] group-hover:text-[#7B5CFA]'
                }`}
              >
                {item.label}
              </span>
            </button>
          ))}
        </div>

        {/* Soft Faded Right Edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-24 bg-gradient-to-l from-white via-white/80 to-transparent"
        />
      </div>
    </section>
  );
}
