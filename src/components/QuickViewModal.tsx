import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import type { Product } from '../data/catalog';
import { getProductGalleryImages } from '../utils/productImages';
import { formatINR, getAvailableStockForFinish } from '../utils/storeLogic';
import { AddToCartButton } from './AddToCartButton';
import { LikeButton } from './LikeButton';
import { QuantityStepper } from './QuantityStepper';
import { SafeImage } from './SafeImage';

interface QuickViewModalProps {
  product: Product | null;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, quantity: number, selectedColor?: string) => void;
  onBuyNow: (product: Product, quantity: number, selectedColor?: string) => void;
}

export function QuickViewModal({
  product,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}: QuickViewModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [angleIndex, setAngleIndex] = useState<number>(0);
  const [angleDirection, setAngleDirection] = useState<'next' | 'prev'>('next');
  const [selectedColor, setSelectedColor] = useState<string>('');

  useEffect(() => {
    setQuantity(1);
    setAngleIndex(0);
    setAngleDirection('next');
    setSelectedColor(product?.finishes?.[0]?.name ?? product?.material ?? '');
  }, [product]);

  if (!product) return null;

  const availableStock = getAvailableStockForFinish(product, selectedColor);
  const isOutOfStock = availableStock <= 0;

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

  const handleSelectAngle = (nextAngle: number) => {
    if (nextAngle === safeAngleIndex || galleryImages.length === 0) return;
    const bounded = (nextAngle + galleryImages.length) % galleryImages.length;
    setAngleDirection(bounded > safeAngleIndex ? 'next' : 'prev');
    setAngleIndex(bounded);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className="absolute inset-0 bg-[#1D0B3B]/55 backdrop-blur-sm animate-backdrop-fade"
      />

      <div className="relative z-10 w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#E0D7FE] shadow-2xl animate-product-fade-slide">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product quick view"
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-[#F6F3FF] text-[#1D0B3B] border border-[#E0D7FE] flex items-center justify-center hover:bg-[#1D0B3B] hover:text-white transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7B5CFA]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Gallery Column */}
          <div className="md:col-span-6 bg-[#F6F3FF] p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-white border border-[#E0D7FE]">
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
                    aria-label="Previous image"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 border border-[#E0D7FE] text-[#1D0B3B] shadow-md flex items-center justify-center hover:bg-[#1D0B3B] hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectAngle(safeAngleIndex + 1)}
                    aria-label="Next image"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 border border-[#E0D7FE] text-[#1D0B3B] shadow-md flex items-center justify-center hover:bg-[#1D0B3B] hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-[#1D0B3B]/75 text-white text-[10px] font-semibold tabular-nums">
                    {safeAngleIndex + 1} / {galleryImages.length}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {galleryImages.map((imgSrc, idx) => (
                <button
                  key={`${product.id}-qv-thumb-${idx}`}
                  type="button"
                  onClick={() => handleSelectAngle(idx)}
                  aria-label={`Show image ${idx + 1}`}
                  className={`w-18 shrink-0 aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                    safeAngleIndex === idx
                      ? 'border-[#3B1785]'
                      : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={imgSrc}
                    alt={`${product.title} view ${idx + 1}`}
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

          {/* Product Details & Buy Module */}
          <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#7B5CFA] font-semibold">
                <span>{product.category}</span>
                <span aria-hidden="true">|</span>
                <span>{product.material}</span>
                <span aria-hidden="true">|</span>
                <span className="inline-flex items-center gap-1 text-[#1D0B3B]">
                  <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  <span>{product.rating.toFixed(1)}</span>
                  <span className="text-[#1D0B3B]/55">({product.reviewCount})</span>
                </span>
              </div>

              <h2
                id="quick-view-title"
                className="mt-2 font-serif text-3xl font-bold text-[#1D0B3B] leading-tight pr-8"
              >
                {product.title}
              </h2>

              <div className="mt-2 flex items-baseline gap-2.5 tabular-nums">
                <span className="text-xl font-bold text-[#1D0B3B]">
                  {formatINR(product.price)}
                </span>
                {product.originalPrice && (
                  <span className="text-sm text-[#1D0B3B]/45 line-through">
                    {formatINR(product.originalPrice)}
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#1D0B3B]/75">
                {product.description}
              </p>

              <div className="mt-5 pt-5 border-t border-[#E0D7FE] grid grid-cols-2 gap-3 text-xs text-[#1D0B3B]/80">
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
                    {product.microwaveSafe ? 'Microwave Safe' : 'Hand Wash Only'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E0D7FE] space-y-3">
              {isOutOfStock && (
                <div className="relative overflow-hidden rounded-2xl border border-[#DDD4FF] bg-gradient-to-r from-[#F8F5FF] via-[#FFF7ED] to-[#F3EFFE] p-3">
                  <div className="relative flex items-center gap-2.5">
                    <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-[#1D0B3B] to-[#5B21B6] text-[#FDE047] flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                      <Sparkles className="absolute -top-1 -right-1 w-3.5 h-3.5 text-[#F59E0B] animate-pulse" />
                    </div>
                    <div>
                      <p className="font-serif text-sm font-bold text-[#1D0B3B] leading-tight">
                        Available Soon
                      </p>
                      <p className="text-[11px] text-[#1D0B3B]/70 leading-snug">
                        Out of stock right now. Back soon!
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div
                className={`flex flex-wrap items-center gap-3 transition-all duration-300 ${
                  isOutOfStock ? 'opacity-35 grayscale pointer-events-none select-none' : ''
                }`}
              >
                {/* Quantity Stepper */}
                <QuantityStepper
                  quantity={quantity}
                  maxQuantity={availableStock}
                  size="md"
                  testId="quickview-quantity"
                  onDecrease={() => setQuantity((q) => Math.max(1, q - 1))}
                  onIncrease={() =>
                    setQuantity((q) => Math.min(Math.max(1, availableStock), q + 1))
                  }
                />

                <AddToCartButton
                  disabled={isOutOfStock}
                  onClick={() => onAddToCart(product, quantity, selectedColor)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1D0B3B] text-white text-sm font-semibold hover:bg-[#3B1785] whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>
                    {isOutOfStock
                      ? 'Available Soon'
                      : `Add to Cart · ${formatINR(product.price * quantity)}`}
                  </span>
                </AddToCartButton>

                <LikeButton
                  isLiked={isWishlisted}
                  onToggle={() => onToggleWishlist(product.id)}
                  ariaLabel={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  sizeClass="w-11 h-11"
                  idleClass="bg-white border-[#C6B8FF] text-[#1D0B3B] hover:border-[#FCA5A5] hover:text-[#DC2626]"
                />
              </div>

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => {
                  onBuyNow(product, quantity, selectedColor);
                  onClose();
                }}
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
      </div>
    </div>
  );
}
