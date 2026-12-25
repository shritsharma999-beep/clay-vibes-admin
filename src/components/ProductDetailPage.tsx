import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Utensils,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { type Product } from '../data/catalog';
import type { PageRoute } from '../utils/router';
import { getProductGalleryImages } from '../utils/productImages';
import {
  calculateDiscountPercent,
  calculateProductStock,
  formatINR,
  shuffleProducts,
} from '../utils/storeLogic';
import { AddToCartButton } from './AddToCartButton';
import { LikeButton } from './LikeButton';
import { QuantityStepper } from './QuantityStepper';
import { SafeImage } from './SafeImage';

interface ProductDetailPageProps {
  product: Product;
  isWishlisted: boolean;
  onNavigate: (route: PageRoute) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, quantity: number, selectedColor?: string) => void;
  onBuyNow: (product: Product, quantity: number, selectedColor?: string) => void;
}

export function ProductDetailPage({
  product,
  isWishlisted,
  onNavigate,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}: ProductDetailPageProps) {
  const { products, offers } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [angleIndex, setAngleIndex] = useState<number>(0);
  const [angleDirection, setAngleDirection] = useState<'next' | 'prev'>('next');
  const [selectedFinish, setSelectedFinish] = useState<string>(
    product.finishes?.[0]?.name ?? product.material
  );
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [showDescription, setShowDescription] = useState(false);

  const suggestionsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuantity(1);
    setAngleIndex(0);
    setAngleDirection('next');
    setSelectedFinish(product.finishes?.[0]?.name ?? product.material);
    setAddedFeedback(false);
    setShowDescription(false);
    suggestionsRef.current?.scrollTo({ left: 0, behavior: 'auto' });
  }, [product.id]);

  const galleryImages = getProductGalleryImages(product);
  const safeAngleIndex =
    galleryImages.length > 0 ? angleIndex % galleryImages.length : 0;
  const activeImage = galleryImages[safeAngleIndex] ?? product.primaryImage;
  const activeCrop =
    safeAngleIndex === 0
      ? product.primaryCropClass
      : safeAngleIndex === 1
        ? product.secondaryCropClass
        : 'object-center';

  const sameCategoryCount = useMemo(
    () =>
      products.filter(
        (p) => p.id !== product.id && p.category === product.category
      ).length,
    [products, product.id, product.category]
  );

  const relatedProducts = useMemo(() => {
    const others = products.filter((p) => p.id !== product.id);
    const sameCategory = shuffleProducts(
      others.filter((p) => p.category === product.category)
    );
    if (sameCategory.length >= 8) {
      return sameCategory;
    }
    const otherCategories = shuffleProducts(
      others.filter((p) => p.category !== product.category)
    );
    return [...sameCategory, ...otherCategories].slice(0, 12);
  }, [products, product.id, product.category]);
  const discountPercent = calculateDiscountPercent(
    product.originalPrice,
    product.price
  );
  const activeFinishObj = product.finishes?.find((f) => f.name === selectedFinish);
  const totalProductStock = calculateProductStock(product);
  const activeFinishStock =
    typeof activeFinishObj?.stock === 'number'
      ? activeFinishObj.stock
      : totalProductStock;
  const isOutOfStock = totalProductStock <= 0 || activeFinishStock <= 0;

  useEffect(() => {
    setQuantity((q) => {
      const cap = Math.max(1, activeFinishStock);
      return q > cap ? cap : q;
    });
  }, [activeFinishStock]);

  const activeOffer = offers.find(
    (o) =>
      o.active &&
      ((o.targetType === 'product' && o.targetId === product.id) ||
        (o.targetType === 'category' && o.targetId === product.category))
  );

  // Amazon-style linked colour products (bidirectional: linking A->B shows switcher on both A and B)
  const linkedColourOptions = useMemo(() => {
    const labelById = new Map<string, string>();
    const relatedIds: string[] = [];
    const addId = (id: string, label?: string) => {
      if (!id) return;
      if (!relatedIds.includes(id)) relatedIds.push(id);
      if (label && label.trim() && !labelById.has(id)) {
        labelById.set(id, label.trim());
      }
    };

    // Include current product first
    addId(product.id, product.finishes?.[0]?.name || product.title);

    // Forward links from current product
    for (const lv of product.linkedVariants ?? []) {
      if (lv.productId && lv.productId !== product.id) {
        addId(lv.productId, lv.label);
      }
    }

    // Reverse links: any other product that links to current product (and its siblings)
    for (const p of products) {
      if (p.id === product.id) continue;
      const match = (p.linkedVariants ?? []).find((lv) => lv.productId === product.id);
      if (match) {
        if (match.label && match.label.trim()) {
          labelById.set(product.id, match.label.trim());
        }
        addId(p.id, p.finishes?.[0]?.name || p.title);
        for (const sibling of p.linkedVariants ?? []) {
          if (sibling.productId && sibling.productId !== product.id) {
            addId(sibling.productId, sibling.label);
          }
        }
      }
    }

    return relatedIds
      .map((id) => {
        const p = products.find((item) => item.id === id);
        if (!p) return null;
        return {
          product: p,
          label: labelById.get(id) || p.finishes?.[0]?.name || p.title,
          inStock: calculateProductStock(p) > 0,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [products, product]);

  const activeLinkedLabel =
    linkedColourOptions.find((entry) => entry.product.id === product.id)?.label ??
    product.finishes?.[0]?.name ??
    product.title;

  const handleSelectAngle = (nextAngle: number) => {
    if (nextAngle === safeAngleIndex || galleryImages.length === 0) return;
    const bounded = (nextAngle + galleryImages.length) % galleryImages.length;
    setAngleDirection(bounded > safeAngleIndex ? 'next' : 'prev');
    setAngleIndex(bounded);
  };

  const handleAdd = () => {
    onAddToCart(product, quantity, selectedFinish);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1400);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-10 sm:pt-6 sm:pb-12 animate-product-fade-slide">
      {/* Main Product Showcase Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        {/* Left Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#F6F3FF] border border-[#E0D7FE] shadow-sm">
            <div
              key={`${product.id}-${safeAngleIndex}`}
              className={`w-full h-full ${
                angleDirection === 'next'
                  ? 'animate-fade-slide-next'
                  : 'animate-fade-slide-prev'
              }`}
            >
              <SafeImage
                src={activeImage}
                alt={product.title}
                loading="eager"
                className={`w-full h-full object-cover transition-all duration-500 ${
                  activeCrop ?? 'object-center'
                }`}
              />
            </div>

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => handleSelectAngle(safeAngleIndex - 1)}
                  aria-label="Previous product image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 border border-[#E0D7FE] text-[#1D0B3B] shadow-md flex items-center justify-center hover:bg-[#1D0B3B] hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectAngle(safeAngleIndex + 1)}
                  aria-label="Next product image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 border border-[#E0D7FE] text-[#1D0B3B] shadow-md flex items-center justify-center hover:bg-[#1D0B3B] hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-[#1D0B3B]/75 text-white text-[11px] font-semibold tabular-nums">
                  {safeAngleIndex + 1} / {galleryImages.length}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {galleryImages.map((imgSrc, idx) => (
                <button
                  key={`${product.id}-thumb-${idx}`}
                  type="button"
                  onClick={() => handleSelectAngle(idx)}
                  aria-label={`Show image ${idx + 1}`}
                  className={`w-20 sm:w-22 shrink-0 aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    safeAngleIndex === idx
                      ? 'border-[#3B1785]'
                      : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={imgSrc}
                    alt={`${product.title} angle ${idx + 1}`}
                    className={`w-full h-full object-cover ${
                      idx === 0
                        ? product.primaryCropClass ?? 'object-center'
                        : idx === 1
                          ? product.secondaryCropClass ?? 'object-center'
                          : 'object-center'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Details */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-[#7B5CFA] font-semibold">
            <span>{product.category}</span>
            <span aria-hidden="true">|</span>
            <span>{product.material}</span>
            <span aria-hidden="true">|</span>
            <span className="inline-flex items-center gap-1 text-[#1D0B3B]">
              <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
              <span>{product.rating.toFixed(1)}</span>
              <span className="text-[#1D0B3B]/55">({product.reviewCount} reviews)</span>
            </span>
            {product.finishes && product.finishes.length > 0 && (
              <>
                <span aria-hidden="true">|</span>
                <div className="inline-flex flex-wrap items-center gap-1.5">
                  {product.finishes.map((finish) => {
                    const active = selectedFinish === finish.name;
                    return (
                      <button
                        key={finish.name}
                        type="button"
                        onClick={() => setSelectedFinish(finish.name)}
                        aria-label={finish.name}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold transition-all cursor-pointer ${
                          active
                            ? 'border-[#3B1785] bg-[#F6F3FF] text-[#1D0B3B]'
                            : 'border-[#E0D7FE] bg-white text-[#1D0B3B]/75 hover:border-[#9277FF]'
                        }`}
                      >
                        <span
                          style={{ backgroundColor: finish.hex }}
                          className="w-2.5 h-2.5 rounded-full border border-[#1D0B3B]/20 shrink-0"
                        />
                        <span>{finish.name}</span>
                      </button>
                    );
                  })}
                  {typeof activeFinishObj?.stock === 'number' && (
                    <span className="text-[11px] font-semibold text-[#1D0B3B]/65">
                      ({activeFinishObj.stock} available)
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="mt-1.5 flex items-start justify-between gap-3">
            <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#1D0B3B] leading-[1.08]">
              {product.title}
            </h1>
            <LikeButton
              isLiked={isWishlisted}
              onToggle={() => onToggleWishlist(product.id)}
              ariaLabel={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              sizeClass="w-10 h-10 shrink-0 mt-0.5"
              idleClass="bg-white border-[#C6B8FF] text-[#1D0B3B] hover:border-[#FCA5A5] hover:text-[#DC2626]"
            />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2.5 tabular-nums">
            <span className="text-2xl font-bold text-[#1D0B3B]">
              {formatINR(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <>
                <span className="text-sm text-[#1D0B3B]/45 line-through">
                  {formatINR(product.originalPrice)}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-bold">
                  {discountPercent}% OFF
                </span>
              </>
            )}
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                isOutOfStock
                  ? 'bg-[#FEE2E2] text-[#B91C1C]'
                  : 'bg-[#EFEAFC] text-[#3B1785]'
              }`}
            >
              {isOutOfStock ? 'Out of Stock · Available Soon' : `${activeFinishStock} in stock`}
            </span>
          </div>

          {activeOffer && (
            <div className="mt-2.5 px-3 py-1.5 rounded-xl bg-[#1D0B3B] text-white text-xs flex items-center justify-between gap-2">
              <span className="font-semibold text-[#D4F542]">
                {activeOffer.badgeText} · {activeOffer.title}
              </span>
              {activeOffer.promoCode && (
                <span className="px-2 py-0.5 rounded bg-white/15 font-mono text-[11px]">
                  Code: {activeOffer.promoCode}
                </span>
              )}
            </div>
          )}

          <div className="mt-2.5">
            <button
              type="button"
              onClick={() => setShowDescription((prev) => !prev)}
              aria-expanded={showDescription}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#C6B8FF] bg-[#F6F3FF] text-xs font-semibold text-[#1D0B3B] hover:border-[#3B1785] hover:bg-[#EFEAFC] transition-colors cursor-pointer"
            >
              <span>{showDescription ? 'Hide Description' : 'Read Description'}</span>
              <ChevronRight
                className={`w-3.5 h-3.5 text-[#7B5CFA] transition-transform duration-200 ${
                  showDescription ? 'rotate-90' : ''
                }`}
              />
            </button>

            {showDescription && (
              <p className="mt-2 text-sm leading-snug text-[#1D0B3B]/80 rounded-xl bg-[#F8F5FF] border border-[#E0D7FE] p-3 animate-product-fade-slide">
                {product.description}
              </p>
            )}
          </div>

          {/* Amazon-Style Linked Colour Switcher (redirects to linked product page) */}
          {linkedColourOptions.length > 1 && (
            <div className="mt-3.5 pt-3 border-t border-[#E0D7FE]">
              <div className="flex items-center gap-1.5 text-sm mb-2.5">
                <span className="text-[#1D0B3B]/75 font-medium">Colour:</span>
                <span className="font-bold text-[#1D0B3B]">{activeLinkedLabel}</span>
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {linkedColourOptions.map((entry) => {
                  const isCurrent = entry.product.id === product.id;
                  return (
                    <button
                      key={entry.product.id}
                      type="button"
                      onClick={() => {
                        if (!isCurrent) {
                          onNavigate({ page: 'product', productId: entry.product.id });
                        }
                      }}
                      aria-pressed={isCurrent}
                      className={`group shrink-0 w-[112px] sm:w-[122px] text-left rounded-xl bg-white p-1.5 transition-all cursor-pointer ${
                        isCurrent
                          ? 'border-2 border-[#3B1785] shadow-[0_4px_14px_-4px_rgba(59,23,133,0.3)]'
                          : 'border border-[#D8CEFE] hover:border-[#7B5CFA]'
                      }`}
                    >
                      <div className="aspect-square rounded-lg overflow-hidden bg-[#F8F5FF] mb-1.5">
                        <SafeImage
                          src={entry.product.primaryImage}
                          alt={`${entry.product.title} - ${entry.label}`}
                          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                            entry.product.primaryCropClass ?? 'object-center'
                          }`}
                        />
                      </div>
                      <div className="px-0.5 space-y-0.5">
                        <p className="text-xs font-bold text-[#1D0B3B] truncate">
                          {entry.label}
                        </p>
                        <p className="text-xs font-bold text-[#1D0B3B] tabular-nums leading-tight">
                          {formatINR(entry.product.price)}
                        </p>
                        {entry.product.originalPrice &&
                          entry.product.originalPrice > entry.product.price && (
                            <p className="text-[10px] text-[#1D0B3B]/45 line-through tabular-nums leading-tight">
                              {formatINR(entry.product.originalPrice)}
                            </p>
                          )}
                        <p
                          className={`text-[10px] font-semibold leading-tight pt-0.5 ${
                            entry.inStock ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {entry.inStock ? 'In stock' : 'Out of stock'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Vessel Specs */}
          <div className="mt-3.5 pt-3 border-t border-[#E0D7FE] grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-[#1D0B3B]/80">
            <div className="flex items-center gap-2">
              <Ruler className="w-4 h-4 text-[#7B5CFA] shrink-0" />
              <span>{product.dimensions}</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#7B5CFA] shrink-0" />
              <span>Capacity: {product.capacity}</span>
            </div>
            <div className="flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#166534] shrink-0" />
              <span>{product.foodSafe ? '100% Food Safe' : 'Decorative Vessel'}</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#166534] shrink-0" />
              <span>
                {product.microwaveSafe ? 'Microwave Safe' : 'Hand Wash Recommended'}
              </span>
            </div>
          </div>

          {/* Purchase Actions */}
          <div className="mt-4 space-y-2.5">
            {isOutOfStock && (
              <div className="relative overflow-hidden rounded-2xl border border-[#DDD4FF] bg-gradient-to-r from-[#F8F5FF] via-[#FFF7ED] to-[#F3EFFE] p-3.5 shadow-[0_8px_24px_-12px_rgba(59,23,133,0.22)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-6 -top-6 w-24 h-24 rounded-full bg-[#F59E0B]/15 blur-xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-6 -bottom-6 w-20 h-20 rounded-full bg-[#7B5CFA]/15 blur-xl"
                />
                <div className="relative flex items-center gap-3">
                  <div className="relative w-11 h-11 rounded-xl bg-gradient-to-br from-[#1D0B3B] to-[#5B21B6] text-[#FDE047] flex items-center justify-center shrink-0 shadow-md">
                    <Clock className="w-5 h-5" />
                    <Sparkles className="absolute -top-1.5 -right-1.5 w-4 h-4 text-[#F59E0B] animate-pulse" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-base font-bold text-[#1D0B3B] leading-tight">
                        Available Soon
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#B91C1C] text-[10px] font-bold uppercase tracking-wide">
                        Out of Stock
                      </span>
                    </div>
                    <p className="text-[11px] text-[#1D0B3B]/70 mt-0.5 leading-snug">
                      This item is out of stock right now. It will be back soon!
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div
              className={`flex flex-wrap items-center gap-2.5 transition-all duration-300 ${
                isOutOfStock ? 'opacity-35 grayscale pointer-events-none select-none' : ''
              }`}
            >
              <QuantityStepper
                quantity={quantity}
                maxQuantity={activeFinishStock}
                size="lg"
                onDecrease={() => setQuantity((q) => Math.max(1, q - 1))}
                onIncrease={() =>
                  setQuantity((q) => Math.min(Math.max(1, activeFinishStock), q + 1))
                }
              />

              <AddToCartButton
                disabled={isOutOfStock}
                onClick={handleAdd}
                addedLabel="Added to Cart"
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1D0B3B] text-white text-sm font-semibold hover:bg-[#3B1785] whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
              >
                {isOutOfStock ? (
                  <>
                    <Clock className="w-4 h-4" />
                    <span>Available Soon</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Cart · {formatINR(product.price * quantity)}</span>
                  </>
                )}
              </AddToCartButton>
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => onBuyNow(product, quantity, selectedFinish)}
              className={`w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-[#7B5CFA] text-white text-sm font-semibold hover:bg-[#3B1785] transition-all duration-300 cursor-pointer ${
                isOutOfStock
                  ? 'opacity-35 grayscale cursor-not-allowed pointer-events-none select-none'
                  : ''
              }`}
            >
              <Zap className="w-4 h-4" />
              <span>{isOutOfStock ? 'Available Soon' : 'Buy Now & Checkout'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Connected Same-Category Suggested Products Slider */}
      <div className="mt-4 pt-4 border-t border-[#E0D7FE]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-3">
          <div>
            <p className="text-[11px] tracking-[0.16em] uppercase font-bold text-[#7B5CFA]">
              {sameCategoryCount > 0 ? `More in ${product.category}` : 'Pairs Well With'}
            </p>
            <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-bold text-[#1D0B3B]">
              You May Also Like
            </h2>
          </div>

          <button
            type="button"
            onClick={() =>
              onNavigate({
                page: 'shop',
                category: sameCategoryCount > 0 ? product.category : 'All',
              })
            }
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D0B3B] hover:text-[#7B5CFA] transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>
              {sameCategoryCount > 0
                ? `View All ${product.category}`
                : 'Browse All Vessels'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="relative w-screen left-1/2 -translate-x-1/2">
          <div
            ref={suggestionsRef}
            className="flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1 px-4 sm:px-6 lg:px-8"
          >
            {relatedProducts.map((rel) => {
              const isSameCategory = rel.category === product.category;
              return (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onNavigate({ page: 'product', productId: rel.id })}
                  className="group shrink-0 snap-start w-[220px] sm:w-[250px] text-left rounded-2xl bg-[#F6F3FF] border border-[#E0D7FE] p-2.5 hover:border-[#9277FF] transition-all cursor-pointer"
                >
                  <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-white">
                    <div className="w-full h-full transition-transform duration-500 group-hover:scale-105">
                      <SafeImage
                        src={rel.primaryImage}
                        alt={rel.title}
                        className={`w-full h-full object-cover ${
                          rel.primaryCropClass ?? 'object-center'
                        }`}
                      />
                    </div>
                    {isSameCategory && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#1D0B3B]/85 text-white text-[10px] font-semibold">
                        {rel.category}
                      </span>
                    )}
                  </div>
                  <div className="pt-2 px-0.5">
                    <p className="text-[11px] text-[#1D0B3B]/60 truncate">
                      {rel.category} · {rel.capacity}
                    </p>
                    <p className="mt-0.5 font-sans text-sm font-bold text-[#1D0B3B] group-hover:text-[#3B1785] transition-colors line-clamp-1">
                      {rel.title}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#1D0B3B] tabular-nums">
                      {formatINR(rel.price)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
