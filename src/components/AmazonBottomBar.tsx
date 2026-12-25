import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Heart,
  Menu,
  PackageCheck,
  Plus,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product, ProductCategory } from '../data/catalog';
import {
  getCategoryShortcutOptions,
  getVisibleCategoryShortcutIds,
  MAX_CATEGORY_SHORTCUTS,
} from '../utils/categoryShortcuts';
import type { PageRoute } from '../utils/router';
import { LikeButton } from './LikeButton';
import { SafeImage } from './SafeImage';

export type ActiveDockPanel = 'none' | 'saved' | 'cart' | 'browse';

interface AmazonBottomBarProps {
  currentRoute: PageRoute;
  activePanel: ActiveDockPanel;
  cartCount: number;
  wishlistIds: string[];
  ordersCount: number;
  onNavigate: (route: PageRoute) => void;
  onToggleSaved: () => void;
  onToggleCart: () => void;
  onToggleBrowse: () => void;
  onCloseBrowse: () => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  hidden?: boolean;
}

type DockSlot = 'home' | 'saved' | 'cart' | 'track' | 'browse';

function AmazonHomeIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={`w-6 h-6 transition-transform duration-200 ${active ? 'scale-110' : ''}`}
      aria-hidden="true"
    >
      <path
        d="M5 11.5L14 4L23 11.5V21C23 22.1 22.1 23 21 23H7C5.9 23 5 22.1 5 21V11.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M11 23V15.5C11 14.95 11.45 14.5 12 14.5H16C16.55 14.5 17 14.95 17 15.5V23"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M5.5 25.5C9.5 27.6 18.5 27.6 22.5 25.5"
        stroke={active ? '#7B5CFA' : 'currentColor'}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function AmazonCartIcon({
  count,
  active,
  popKey = 0,
}: {
  count: number;
  active: boolean;
  popKey?: number;
}) {
  return (
    <div
      className={`relative w-7 h-6 flex items-center justify-center transition-transform duration-200 ${
        active ? 'scale-110' : ''
      }`}
    >
      <svg viewBox="0 0 30 26" fill="none" className="w-7 h-6" aria-hidden="true">
        <path
          d="M2 3H6.2L9.2 17.5H23.2L26.5 7.5H8"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="11" cy="22.5" r="2" fill="currentColor" />
        <circle cx="21.5" cy="22.5" r="2" fill="currentColor" />
      </svg>
      {count > 0 && (
        <span
          key={popKey}
          data-testid="cart-count-badge"
          className={`absolute -top-1 left-1/2 -translate-x-1/4 min-w-[16px] h-[16px] px-1 rounded-full bg-[#1D0B3B] text-white text-[10px] font-extrabold tabular-nums flex items-center justify-center shadow-sm ${
            popKey > 0 ? 'animate-saved-heart-pop' : ''
          }`}
        >
          {count}
        </span>
      )}
    </div>
  );
}

export function AmazonBottomBar({
  currentRoute,
  activePanel,
  cartCount,
  wishlistIds,
  ordersCount,
  onNavigate,
  onToggleSaved,
  onToggleCart,
  onToggleBrowse,
  onCloseBrowse,
  onAddToCart,
  onToggleWishlist,
  hidden = false,
}: AmazonBottomBarProps) {
  const {
    categories: storeCategories,
    products: storeProducts,
    homepageSettings,
  } = useStore();
  const [selectedCat, setSelectedCat] = useState<'All' | ProductCategory>('All');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [animatingTabKey, setAnimatingTabKey] = useState(0);
  const [isSliding, setIsSliding] = useState(false);
  const [savedPopKey, setSavedPopKey] = useState(0);
  const [cartPopKey, setCartPopKey] = useState(0);
  const prevWishlistCountRef = useRef(wishlistIds.length);
  const prevCartCountRef = useRef(cartCount);

  useEffect(() => {
    const prev = prevWishlistCountRef.current;
    prevWishlistCountRef.current = wishlistIds.length;
    if (wishlistIds.length > prev) {
      setSavedPopKey((k) => k + 1);
    }
  }, [wishlistIds.length]);

  useEffect(() => {
    const prev = prevCartCountRef.current;
    prevCartCountRef.current = cartCount;
    if (cartCount > prev) {
      setCartPopKey((k) => k + 1);
    }
  }, [cartCount]);

  const visibleCategories = useMemo(() => {
    const shortcutOptions = getCategoryShortcutOptions(storeCategories);
    const visibleIds = new Set(
      getVisibleCategoryShortcutIds(
        homepageSettings.visibleCategoryShortcutIds,
        shortcutOptions
      )
    );
    return storeCategories
      .filter((cat) => visibleIds.has(`category:${cat.id}`))
      .slice(0, MAX_CATEGORY_SHORTCUTS);
  }, [storeCategories, homepageSettings.visibleCategoryShortcutIds]);

  const allCategoryTabs: ProductCategory[] = useMemo(
    () => visibleCategories.map((c) => c.id),
    [visibleCategories]
  );

  useEffect(() => {
    if (
      visibleCategories.length > 0 &&
      !visibleCategories.some((c) => c.id === selectedCat)
    ) {
      setSelectedCat(visibleCategories[0].id);
    }
  }, [selectedCat, visibleCategories]);

  const browseOpen = activePanel === 'browse';

  const activeSlot: DockSlot = useMemo(() => {
    if (activePanel === 'saved') return 'saved';
    if (activePanel === 'cart') return 'cart';
    if (activePanel === 'browse') return 'browse';
    if (currentRoute.page === 'track-orders') return 'track';
    if (currentRoute.page === 'home') return 'home';
    return 'browse';
  }, [activePanel, currentRoute.page]);

  useEffect(() => {
    setIsSliding(true);
    const t = window.setTimeout(() => setIsSliding(false), 180);
    return () => window.clearTimeout(t);
  }, [activeSlot]);

  useEffect(() => {
    if (!browseOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseBrowse();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [browseOpen, onCloseBrowse]);

  const activeIndex: Record<DockSlot, number> = {
    home: 0,
    saved: 1,
    cart: 2,
    track: 3,
    browse: 4,
  };

  const categorizedGroups = useMemo(() => {
    const activeCat =
      selectedCat !== 'All' && visibleCategories.some((c) => c.id === selectedCat)
        ? selectedCat
        : visibleCategories[0]?.id;
    if (!activeCat) return [];
    const meta = visibleCategories.find((t) => t.id === activeCat);
    return [
      {
        category: activeCat,
        title: meta?.title ?? activeCat,
        subtitle: meta?.subtitle ?? '',
        items: storeProducts.filter((p) => p.category === activeCat),
      },
    ];
  }, [selectedCat, visibleCategories, storeProducts]);

  const handleSelectCat = (cat: 'All' | ProductCategory) => {
    setSelectedCat(cat);
    setAnimatingTabKey((k) => k + 1);
  };

  const handleQuickAdd = (product: Product) => {
    onAddToCart(product);
    setJustAddedId(product.id);
    window.setTimeout(() => setJustAddedId(null), 1100);
  };

  const goAndClose = (route: PageRoute) => {
    onCloseBrowse();
    onNavigate(route);
  };

  return (
    <>
      {/* Full-Screen Blinkit-Style Split Browse View */}
      {browseOpen && (
        <div
          className="animate-drawer-blur-up fixed inset-0 z-40 flex flex-col bg-white overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Categorized clay inventory browser"
        >
          {/* Compact Sticky Top Header */}
          <div className="px-4 sm:px-6 py-3 border-b border-[#EFEAFC] bg-white flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#1D0B3B] truncate">
                {categorizedGroups[0]?.title ?? 'Browse Categories'}
              </h2>
              <p className="text-[11px] text-[#6B5D99]">
                {categorizedGroups.reduce((acc, g) => acc + g.items.length, 0)} pieces available
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseBrowse}
              aria-label="Close browse panel"
              className="w-9 h-9 rounded-full bg-[#F6F3FF] border border-[#E0D7FE] text-[#1D0B3B] flex items-center justify-center hover:bg-[#1D0B3B] hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Split Body: Left Category Rail + Right Product Grid */}
          <div className="flex-1 min-h-0 flex overflow-hidden">
            {/* Left Vertical Category Rail */}
            <aside
              aria-label="Categories"
              className="w-[82px] sm:w-[98px] shrink-0 h-full overflow-y-auto bg-white border-r border-[#EFEAFC] pb-24"
            >
              {allCategoryTabs.map((cat) => {
                const active = categorizedGroups[0]?.category === cat;
                const catMeta = visibleCategories.find((c) => c.id === cat);
                const thumbSrc =
                  catMeta?.image ||
                  storeProducts.find((p) => p.category === cat)?.primaryImage ||
                  '';
                const label = catMeta?.title ?? cat;

                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleSelectCat(cat)}
                    aria-pressed={active}
                    className={`relative w-full px-1.5 py-2.5 flex flex-col items-center gap-1 text-center transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F4F0FF] text-[#1D0B3B]'
                        : 'text-[#554A75] hover:bg-[#FAF8FF]'
                    }`}
                  >
                    {/* Right-edge active indicator bar */}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute right-0 top-1.5 bottom-1.5 w-[3.5px] rounded-l-full bg-[#7B5CFA]"
                      />
                    )}
                    <div
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden bg-[#F6F3FF] border transition-transform duration-200 ${
                        active
                          ? 'border-[#7B5CFA] scale-105 shadow-xs'
                          : 'border-[#EAE3FF]'
                      }`}
                    >
                      {thumbSrc ? (
                        <SafeImage
                          src={thumbSrc}
                          alt={label}
                          className="w-full h-full object-cover object-center"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#7B5CFA]">
                          <Sparkles className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                    <span
                      className={`text-[10.5px] leading-tight line-clamp-2 px-0.5 ${
                        active ? 'font-bold text-[#1D0B3B]' : 'font-medium'
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </aside>

            {/* Right Scrollable Product Grid */}
            <div
              key={`${selectedCat}-${animatingTabKey}`}
              className="animate-tab-blur-slide flex-1 min-w-0 h-full overflow-y-auto bg-[#F8F7FC] px-3 sm:px-5 py-3.5 pb-28 space-y-5"
            >
              {categorizedGroups.map((group) => (
                <section key={group.category} aria-label={group.title}>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <h3 className="font-serif text-base sm:text-lg font-bold text-[#1D0B3B] truncate">
                      {group.title}{' '}
                      <span className="text-xs font-sans font-semibold text-[#7B5CFA]">
                        ({group.items.length})
                      </span>
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        goAndClose({ page: 'shop', category: group.category })
                      }
                      className="text-[11px] font-bold text-[#7B5CFA] hover:text-[#1D0B3B] whitespace-nowrap cursor-pointer shrink-0"
                    >
                      See All →
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3">
                    {group.items.map((product) => {
                      const isSaved = wishlistIds.includes(product.id);
                      const isJustAdded = justAddedId === product.id;
                      const discountPct =
                        product.originalPrice && product.originalPrice > product.price
                          ? Math.round(
                              ((product.originalPrice - product.price) /
                                product.originalPrice) *
                                100
                            )
                          : 0;
                      const optionCount = product.finishes?.length ?? 0;

                      return (
                        <article
                          key={product.id}
                          className="group flex flex-col rounded-xl bg-white border border-[#EAE3FF] p-2 hover:border-[#9277FF] hover:shadow-md transition-all"
                        >
                          {/* Image Frame */}
                          <div className="relative aspect-square rounded-lg overflow-hidden bg-[#F8F5FF]">
                            <button
                              type="button"
                              onClick={() =>
                                goAndClose({ page: 'product', productId: product.id })
                              }
                              className="w-full h-full block cursor-pointer"
                            >
                              <SafeImage
                                src={product.primaryImage}
                                alt={product.title}
                                className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
                                  product.primaryCropClass ?? 'object-center'
                                }`}
                              />
                            </button>

                            {discountPct > 0 && (
                              <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#2563EB] text-white text-[9px] font-extrabold leading-none shadow-xs">
                                {discountPct}% OFF
                              </span>
                            )}

                            <div className="absolute top-1.5 right-1.5">
                              <LikeButton
                                isLiked={isSaved}
                                onToggle={() => onToggleWishlist(product.id)}
                                ariaLabel={
                                  isSaved
                                    ? `Remove ${product.title} from saved pieces`
                                    : `Save ${product.title}`
                                }
                                sizeClass="w-6.5 h-6.5"
                                iconClass="w-3.5 h-3.5"
                                idleClass="bg-white/90 backdrop-blur-xs border-[#E0D7FE] text-[#1D0B3B] hover:border-[#FCA5A5] hover:text-[#DC2626]"
                              />
                            </div>
                          </div>

                          {/* Card Info */}
                          <div className="pt-2 flex flex-col flex-1">
                            <button
                              type="button"
                              onClick={() =>
                                goAndClose({ page: 'product', productId: product.id })
                              }
                              className="text-left text-xs font-bold text-[#1D0B3B] hover:text-[#7B5CFA] leading-snug line-clamp-2 min-h-[2.1rem] cursor-pointer"
                            >
                              {product.title}
                            </button>

                            <p className="mt-0.5 text-[10.5px] text-[#6B5D99] truncate">
                              {product.capacity || product.category}
                            </p>

                            {/* Price + Outlined ADD Button */}
                            <div className="mt-auto pt-2 flex items-end justify-between gap-1.5">
                              <div className="min-w-0 leading-tight tabular-nums">
                                <p className="text-xs sm:text-[13px] font-extrabold text-[#1D0B3B]">
                                  ₹{product.price.toLocaleString('en-IN')}
                                </p>
                                {product.originalPrice &&
                                  product.originalPrice > product.price && (
                                    <p className="text-[10px] text-[#9E93C7] line-through">
                                      ₹{product.originalPrice.toLocaleString('en-IN')}
                                    </p>
                                  )}
                              </div>

                              <button
                                type="button"
                                onClick={() => handleQuickAdd(product)}
                                className={`shrink-0 min-w-[58px] px-2.5 py-1 rounded-lg border text-[11px] font-extrabold uppercase tracking-wide transition-all cursor-pointer flex flex-col items-center justify-center leading-tight ${
                                  isJustAdded
                                    ? 'bg-[#15803D] border-[#15803D] text-white'
                                    : 'bg-white border-[#15803D] text-[#15803D] hover:bg-[#15803D] hover:text-white'
                                }`}
                              >
                                {isJustAdded ? (
                                  <span className="inline-flex items-center gap-0.5">
                                    <Check className="w-3 h-3" />
                                    Added
                                  </span>
                                ) : (
                                  <>
                                    <span>ADD</span>
                                    {optionCount > 1 && (
                                      <span className="text-[8.5px] font-semibold normal-case tracking-normal opacity-80">
                                        {optionCount} opts
                                      </span>
                                    )}
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Sticky Amazon-Style Bottom Functions Bar (Slides away during Checkout) */}
      <nav
        aria-label="Amazon style quick functions bar"
        aria-hidden={hidden}
        className={`fixed bottom-2.5 sm:bottom-3.5 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-1.25rem)] max-w-[660px] will-change-transform transition-[transform,opacity] ${
          hidden
            ? 'duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] translate-y-[160%] opacity-0 pointer-events-none'
            : 'duration-350 ease-[cubic-bezier(0.34,1.35,0.64,1)] translate-y-0 opacity-100 pointer-events-auto'
        }`}
      >
        <div className="relative rounded-2xl bg-white/95 backdrop-blur-xl border border-[#DDD4FF] shadow-[0_14px_40px_-10px_rgba(29,11,59,0.3)] px-2 py-2 overflow-hidden">
          {/* Fast Sliding Pill Indicator with Motion Blur Trail */}
          <div
            aria-hidden="true"
            className={`absolute top-1.5 bottom-1.5 left-2 w-[calc((100%-1rem)/5)] rounded-xl bg-[#F4F0FF] border border-[#E0D7FE]/70 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none ${
              isSliding ? 'blur-[1.5px] scale-x-105 opacity-90' : 'blur-0 scale-x-100 opacity-100'
            }`}
            style={{
              transform: `translateX(${activeIndex[activeSlot] * 100}%)`,
            }}
          />

          <div className="relative z-10 grid grid-cols-5 items-center">
            {/* 1. Home */}
            <button
              type="button"
              onClick={() => goAndClose({ page: 'home' })}
              aria-label="Home storefront"
              aria-pressed={activeSlot === 'home'}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-all duration-150 cursor-pointer active:scale-95 ${
                activeSlot === 'home'
                  ? 'text-[#1D0B3B] font-bold'
                  : 'text-[#3D2E60] hover:text-[#1D0B3B]'
              }`}
            >
              <AmazonHomeIcon active={activeSlot === 'home'} />
              <span className="text-[11px] leading-tight">Home</span>
            </button>

            {/* 2. Saved Pieces */}
            <button
              type="button"
              onClick={onToggleSaved}
              aria-label={`Saved pieces (${wishlistIds.length})`}
              aria-pressed={activeSlot === 'saved'}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-all duration-150 cursor-pointer active:scale-95 ${
                activeSlot === 'saved'
                  ? 'text-[#7B5CFA] font-bold'
                  : 'text-[#3D2E60] hover:text-[#1D0B3B]'
              }`}
            >
              <div className="relative">
                <Heart
                  className={`w-5 h-5 transition-transform duration-200 ${
                    activeSlot === 'saved'
                      ? 'scale-110 fill-current text-[#7B5CFA]'
                      : wishlistIds.length > 0
                        ? 'text-[#B85D3B]'
                        : ''
                  }`}
                />
                {wishlistIds.length > 0 && (
                  <span
                    key={savedPopKey}
                    className={`absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold tabular-nums flex items-center justify-center shadow-sm ${
                      savedPopKey > 0 ? 'animate-saved-heart-pop' : ''
                    }`}
                  >
                    {wishlistIds.length}
                  </span>
                )}
              </div>
              <span className="text-[11px] leading-tight">Saved</span>
            </button>

            {/* 3. Cart */}
            <button
              type="button"
              onClick={onToggleCart}
              aria-label={`Open cart (${cartCount} items)`}
              aria-pressed={activeSlot === 'cart'}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-all duration-150 cursor-pointer active:scale-95 ${
                activeSlot === 'cart'
                  ? 'text-[#7B5CFA] font-bold'
                  : 'text-[#1D0B3B] font-semibold hover:text-[#7B5CFA]'
              }`}
            >
              <AmazonCartIcon
                count={cartCount}
                active={activeSlot === 'cart'}
                popKey={cartPopKey}
              />
              <span className="text-[11px] leading-tight">Cart</span>
            </button>

            {/* 4. Your Orders */}
            <button
              type="button"
              onClick={() => goAndClose({ page: 'track-orders' })}
              aria-label={`Your orders (${ordersCount} total)`}
              aria-pressed={activeSlot === 'track'}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-all duration-150 cursor-pointer active:scale-95 ${
                activeSlot === 'track'
                  ? 'text-[#7B5CFA] font-bold'
                  : 'text-[#3D2E60] hover:text-[#1D0B3B]'
              }`}
            >
              <div className="relative">
                {ordersCount > 0 ? (
                  <PackageCheck className="w-5 h-5 text-[#7B5CFA]" />
                ) : (
                  <UserCheck className="w-5 h-5" />
                )}
                {ordersCount > 0 && (
                  <span
                    data-testid="orders-count-badge"
                    className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#7B5CFA] text-white text-[10px] font-bold tabular-nums flex items-center justify-center"
                  >
                    {ordersCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] leading-tight">Orders</span>
            </button>

            {/* 5. Browse All Categorized Inventory */}
            <button
              type="button"
              onClick={onToggleBrowse}
              aria-expanded={browseOpen}
              aria-label="Browse all categorized inventory"
              aria-pressed={browseOpen}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-all duration-150 cursor-pointer active:scale-95 ${
                browseOpen
                  ? 'text-[#7B5CFA] font-bold'
                  : 'text-[#3D2E60] hover:text-[#1D0B3B]'
              }`}
            >
              <div className="relative">
                {browseOpen ? (
                  <X className="w-5 h-5 text-[#7B5CFA]" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
                <Sparkles className="w-2.5 h-2.5 text-[#7B5CFA] absolute -top-1 -right-1.5" />
              </div>
              <span className="text-[11px] leading-tight">Browse</span>
            </button>
          </div>
        </div>
      </nav>
    </>
  );
}
