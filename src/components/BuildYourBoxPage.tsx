import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { STORE_CONFIG } from '../config/storeConfig';
import { useStore } from '../context/StoreContext';
import type { Product } from '../data/catalog';
import { getBuildBoxProductIds } from '../utils/buildBoxProducts';
import type { PageRoute } from '../utils/router';
import {
  buildWhatsAppOrderUrl,
  formatINR,
  validateCheckoutForm,
  type CartItem,
  type CheckoutFormInput,
} from '../utils/storeLogic';
import { SafeImage } from './SafeImage';

const BOX_OFFER_PRICE = 999;
const PICK3_STORAGE_KEY = 'mitti_atelier_pick3_box_v1';

function loadSavedBoxIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PICK3_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string').slice(0, 3)
      : [];
  } catch {
    return [];
  }
}

interface BuildYourBoxPageProps {
  onNavigate: (route: PageRoute) => void;
  onAddBundle?: (products: Product[]) => void;
  standalone?: boolean;
}

const INITIAL_BOX_FORM: CheckoutFormInput = {
  fullName: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  postalCode: '',
  paymentMethod: 'upi',
};

export function BuildYourBoxPage({
  onNavigate,
  standalone = true,
}: BuildYourBoxPageProps) {
  const { homepageSettings, products, customerProfile, saveCustomerProfile } =
    useStore();

  const boxItems = getBuildBoxProductIds(
    homepageSettings.buildBoxProductIds,
    products
  )
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product));

  const [boxIds, setBoxIds] = useState<string[]>(() => loadSavedBoxIds());
  const [boxCartOpen, setBoxCartOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (boxIds.length === 0) {
        window.localStorage.removeItem(PICK3_STORAGE_KEY);
      } else {
        window.localStorage.setItem(PICK3_STORAGE_KEY, JSON.stringify(boxIds));
      }
    } catch {
      // ignore storage quota errors
    }
  }, [boxIds]);
  const [form, setForm] = useState<CheckoutFormInput>(INITIAL_BOX_FORM);
  const [errors, setErrors] = useState<
    Partial<Record<keyof CheckoutFormInput, string>>
  >({});
  const [paymentExpanded, setPaymentExpanded] = useState(false);
  const [formError, setFormError] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [orderConfirmed, setOrderConfirmed] = useState(false);

  useEffect(() => {
    if (!boxCartOpen) return;
    setForm((current) => ({
      ...current,
      fullName: customerProfile?.fullName || current.fullName,
      phone: customerProfile?.phone || current.phone,
      email: customerProfile?.email || current.email || '',
      address: customerProfile?.address || current.address,
      city: customerProfile?.city || current.city,
      postalCode: customerProfile?.postalCode || current.postalCode,
    }));
  }, [boxCartOpen, customerProfile]);

  const toggleBoxItem = (id: string) => {
    setBoxIds((prev) => {
      const currentIds = prev.filter((item) =>
        boxItems.some((product) => product.id === item)
      );
      if (currentIds.includes(id)) {
        return currentIds.filter((item) => item !== id);
      }
      if (currentIds.length >= 3) {
        return [...currentIds.slice(1), id];
      }
      return [...currentIds, id];
    });
  };

  const selectedIds = boxIds.filter((id) =>
    boxItems.some((product) => product.id === id)
  );
  const selectedProducts = selectedIds
    .map((id) => boxItems.find((product) => product.id === id))
    .filter((p): p is Product => Boolean(p));

  const isFullBox = selectedProducts.length === 3;
  const rawTotal = selectedProducts.reduce((sum, p) => sum + p.price, 0);
  const payableTotal = isFullBox ? BOX_OFFER_PRICE : rawTotal;
  const savings = isFullBox && rawTotal > BOX_OFFER_PRICE ? rawTotal - BOX_OFFER_PRICE : 0;

  const closeBoxCart = () => {
    setBoxCartOpen(false);
    setFormError('');
    setErrors({});
    if (orderConfirmed) {
      setOrderConfirmed(false);
      setWhatsappUrl('');
      setPaymentExpanded(false);
      setBoxIds([]);
    }
  };

  const handleConfirmBoxOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedProducts.length === 0) {
      setFormError('Please select at least 1 product for your box.');
      return;
    }
    if (!paymentExpanded) {
      setFormError('Please select UPI / QR or Cash on Delivery to confirm your order.');
      return;
    }
    const validation = validateCheckoutForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setFormError('');

    const cartItems: CartItem[] = selectedProducts.map((product) => ({
      product,
      quantity: 1,
      selectedColor: product.finishes?.[0]?.name,
    }));

    const orderRef = isFullBox
      ? `BOX999-${Date.now().toString(36).toUpperCase().slice(-5)}`
      : `BOX-${Date.now().toString(36).toUpperCase().slice(-5)}`;

    const waUrl = buildWhatsAppOrderUrl(
      STORE_CONFIG.whatsappNumber,
      STORE_CONFIG.brandName,
      cartItems,
      {
        itemCount: selectedProducts.length,
        subtotal: rawTotal,
        shippingFee: 0,
        total: payableTotal,
      },
      {
        orderId: isFullBox ? `${orderRef} (Pick Any 3 @ ₹999 Offer)` : orderRef,
        originUrl:
          typeof window !== 'undefined' ? window.location.origin : undefined,
        customer: {
          fullName: form.fullName,
          phone: form.phone.replace(/\D/g, ''),
          email: form.email ?? '',
          address: form.address,
          city: form.city,
          postalCode: form.postalCode,
          paymentMethod: form.paymentMethod,
        },
      }
    );

    try {
      saveCustomerProfile({
        fullName: form.fullName,
        phone: form.phone.replace(/\D/g, ''),
        email: form.email ?? '',
        address: form.address,
        city: form.city,
        postalCode: form.postalCode,
      });
    } catch {
      // ignore storage errors
    }

    setWhatsappUrl(waUrl);
    setOrderConfirmed(true);
    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <section
      className={`max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 ${
        standalone ? 'pb-44 sm:pb-48' : 'pb-10 sm:pb-12'
      }`}
    >
      {/* Header */}
      <div className="mb-5">
        <p className="text-xs tracking-[0.14em] uppercase font-bold text-[#7B5CFA] mb-1">
          Separate Offer Store · Pick Any 3 for Only ₹999
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#1D0B3B]">
          Pick Any 3 <span className="text-[#7B5CFA]">@ ₹999</span>
        </h2>
        <p className="mt-1.5 text-sm text-[#1D0B3B]/70">
          This store has its own <strong>separate Box Cart</strong> (does not mix with your
          regular cart). Pick any 3 pieces — your selection stays saved until you finish
          your order on WhatsApp for <strong className="text-[#15803D]">₹999</strong>.
        </p>
      </div>

      {/* Floating Box Cart Popup Dock Above Bottom Navigation Bar */}
      {standalone && !boxCartOpen && (
        <div
          role="region"
          aria-label="Pick Any 3 Box Cart"
          className="animate-box-dock-pop fixed bottom-[84px] sm:bottom-[92px] left-1/2 z-[55] w-[calc(100%-1.25rem)] max-w-[660px]"
        >
          <div className="rounded-2xl bg-[#F0FDF4]/95 backdrop-blur-xl border-2 border-[#86EFAC] shadow-[0_14px_34px_-10px_rgba(21,128,61,0.35)] px-3.5 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-xs sm:text-sm font-bold text-[#1D0B3B] truncate">
                  Box Cart: {selectedProducts.length} / 3 Selected
                </p>
                {isFullBox && (
                  <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] text-[10px] font-extrabold whitespace-nowrap">
                    ₹999 Unlocked!
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#166534] tabular-nums truncate">
                {isFullBox ? (
                  <>
                    Offer Total: <strong className="font-extrabold">₹999</strong>{' '}
                    {rawTotal > BOX_OFFER_PRICE && (
                      <span className="line-through text-[#1D0B3B]/45">
                        {formatINR(rawTotal)}
                      </span>
                    )}
                  </>
                ) : selectedProducts.length > 0 ? (
                  `Pick ${3 - selectedProducts.length} more to unlock ₹999 · ${formatINR(rawTotal)}`
                ) : (
                  'Select 3 pieces to unlock the ₹999 bundle'
                )}
              </p>
            </div>

            <button
              type="button"
              disabled={selectedProducts.length === 0}
              onClick={() => {
                setFormError('');
                setErrors({});
                setBoxCartOpen(true);
              }}
              className="shrink-0 inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-[#15803D] text-white text-[11px] sm:text-xs font-bold hover:bg-[#166534] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>
                Box Cart ({selectedProducts.length}/3)
                <span className="hidden sm:inline"> · Confirm Order</span>
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Blinkit-Style Compact Product Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3">
        {boxItems.map((product) => {
          const inBox = selectedIds.includes(product.id);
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
              className={`group flex flex-col rounded-xl bg-white p-2 transition-all hover:shadow-md border ${
                inBox
                  ? 'border-[#15803D] ring-1 ring-[#15803D]/30'
                  : 'border-[#EAE3FF] hover:border-[#9277FF]'
              }`}
            >
              {/* Square Image Frame */}
              <div className="relative aspect-square rounded-lg overflow-hidden bg-[#F8F5FF]">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({ page: 'product', productId: product.id })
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

                {inBox && (
                  <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[#15803D] text-white text-[9px] font-extrabold leading-none shadow-xs">
                    In Box
                  </span>
                )}
              </div>

              {/* Card Info */}
              <div className="pt-2 flex flex-col flex-1">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({ page: 'product', productId: product.id })
                  }
                  className="text-left text-xs font-bold text-[#1D0B3B] hover:text-[#7B5CFA] leading-snug line-clamp-2 min-h-[2.1rem] cursor-pointer"
                >
                  {product.title}
                </button>

                <p className="mt-0.5 text-[10.5px] text-[#6B5D99] truncate">
                  {product.capacity || product.category}
                </p>

                {/* Price + Outlined ADD / Selected ADDED Button */}
                <div className="mt-auto pt-2 flex items-end justify-between gap-1.5">
                  <div className="min-w-0 leading-tight tabular-nums">
                    <p className="text-xs sm:text-[13px] font-extrabold text-[#1D0B3B]">
                      {formatINR(product.price)}
                    </p>
                    {product.originalPrice &&
                      product.originalPrice > product.price && (
                        <p className="text-[10px] text-[#9E93C7] line-through">
                          {formatINR(product.originalPrice)}
                        </p>
                      )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleBoxItem(product.id)}
                    aria-pressed={inBox}
                    className={`shrink-0 min-w-[58px] px-2.5 py-1 rounded-lg border text-[11px] font-extrabold uppercase tracking-wide transition-all cursor-pointer flex flex-col items-center justify-center leading-tight ${
                      inBox
                        ? 'bg-[#15803D] border-[#15803D] text-white hover:bg-[#166534]'
                        : 'bg-white border-[#15803D] text-[#15803D] hover:bg-[#15803D] hover:text-white'
                    }`}
                  >
                    {inBox ? (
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

      {!standalone && (
        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'build-box' })}
            className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full border border-[#4A23A6] text-[#4A23A6] text-xs font-semibold hover:bg-[#4A23A6] hover:text-white transition-colors cursor-pointer"
          >
            <PackageCheck className="w-4 h-4" />
            <span>Open Full ₹999 Box Store</span>
          </button>
        </div>
      )}

      {/* Dedicated Separate Box Cart & Checkout Modal */}
      {boxCartOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="box-cart-modal-title"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6"
        >
          <div
            onClick={closeBoxCart}
            aria-hidden="true"
            className="absolute inset-0 bg-[#1D0B3B]/55 backdrop-blur-sm"
          />

          <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#86EFAC] shadow-2xl p-5 sm:p-7 animate-fade-slide-up">
            <button
              type="button"
              onClick={closeBoxCart}
              aria-label="Close box cart"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#F6F3FF] text-[#1D0B3B] border border-[#E0D7FE] flex items-center justify-center hover:bg-[#1D0B3B] hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {orderConfirmed ? (
              <div className="py-5 text-center">
                <div className="w-14 h-14 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <p className="text-xs tracking-[0.16em] uppercase font-bold text-[#15803D]">
                  {isFullBox ? 'Pick Any 3 @ ₹999 Order Ready' : 'Box Order Ready'}
                </p>
                <h3
                  id="box-cart-modal-title"
                  className="mt-1.5 font-serif text-2xl sm:text-3xl font-bold text-[#1D0B3B]"
                >
                  Confirm on WhatsApp
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-[#1D0B3B]/75">
                  Total payable:{' '}
                  <strong className="text-[#15803D] tabular-nums">
                    {formatINR(payableTotal)}
                  </strong>
                  . Your regular store cart was <strong>not</strong> affected.
                </p>
                <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#15803D] text-white text-sm font-bold hover:bg-[#166534] transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Open Order on WhatsApp</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={closeBoxCart}
                    className="w-full sm:w-auto px-6 py-3 rounded-full border border-[#C6B8FF] text-[#1D0B3B] text-sm font-semibold hover:bg-[#F6F3FF] transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#15803D]">
                  Separate Offer Cart
                </p>
                <h3
                  id="box-cart-modal-title"
                  className="font-serif text-2xl font-bold text-[#1D0B3B]"
                >
                  Your Pick Any 3 Box ({selectedProducts.length}/3)
                </h3>

                {/* Items inside separate Box Cart */}
                <div className="mt-4 space-y-2">
                  {selectedProducts.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 rounded-xl bg-[#F6F3FF] border border-[#E0D7FE] p-2.5"
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-white shrink-0">
                        <SafeImage
                          src={item.primaryImage}
                          alt={item.title}
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#1D0B3B] truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#1D0B3B]/65 truncate">
                          {item.category} · {item.capacity}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#1D0B3B] tabular-nums shrink-0">
                        {formatINR(item.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleBoxItem(item.id)}
                        aria-label={`Remove ${item.title} from box`}
                        className="w-7 h-7 rounded-full text-[#1D0B3B]/55 hover:text-[#DC2626] hover:bg-white flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Bundle Summary */}
                <div className="mt-3 rounded-xl bg-[#F0FDF4] border border-[#86EFAC] px-4 py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-[#1D0B3B]">
                      {isFullBox
                        ? 'Pick Any 3 Bundle Offer Applied!'
                        : `Add ${3 - selectedProducts.length} more item${
                            3 - selectedProducts.length === 1 ? '' : 's'
                          } for ₹999`}
                    </p>
                    {savings > 0 && (
                      <p className="text-[11px] text-[#166534]">
                        You save {formatINR(savings)} vs individual prices
                      </p>
                    )}
                  </div>
                  <div className="text-right tabular-nums">
                    {isFullBox && rawTotal > BOX_OFFER_PRICE && (
                      <span className="block text-[11px] text-[#1D0B3B]/45 line-through">
                        {formatINR(rawTotal)}
                      </span>
                    )}
                    <span className="text-base font-extrabold text-[#15803D]">
                      {formatINR(payableTotal)}
                    </span>
                  </div>
                </div>

                {/* Checkout Form */}
                <form onSubmit={handleConfirmBoxOrder} className="mt-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        placeholder="Ananya Deshmukh"
                        className="w-full px-3 py-2 rounded-lg bg-[#F6F3FF]/60 border border-[#C6B8FF] text-sm focus:outline-none focus:border-[#3B1785]"
                      />
                      {errors.fullName && (
                        <p className="mt-0.5 text-[11px] text-[#B91C1C]">{errors.fullName}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                        Mobile Number *
                      </label>
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="9876543210"
                        className="w-full px-3 py-2 rounded-lg bg-[#F6F3FF]/60 border border-[#C6B8FF] text-sm tabular-nums focus:outline-none focus:border-[#3B1785]"
                      />
                      {errors.phone && (
                        <p className="mt-0.5 text-[11px] text-[#B91C1C]">{errors.phone}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={form.email ?? ''}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="ananya@example.in"
                      className="w-full px-3 py-2 rounded-lg bg-[#F6F3FF]/60 border border-[#C6B8FF] text-sm focus:outline-none focus:border-[#3B1785]"
                    />
                    {errors.email && (
                      <p className="mt-0.5 text-[11px] text-[#B91C1C]">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                      Street Address &amp; Landmark *
                    </label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="42, 12th Main Road, Indiranagar"
                      className="w-full px-3 py-2 rounded-lg bg-[#F6F3FF]/60 border border-[#C6B8FF] text-sm focus:outline-none focus:border-[#3B1785]"
                    />
                    {errors.address && (
                      <p className="mt-0.5 text-[11px] text-[#B91C1C]">{errors.address}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                        City *
                      </label>
                      <input
                        type="text"
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        placeholder="Bengaluru"
                        className="w-full px-3 py-2 rounded-lg bg-[#F6F3FF]/60 border border-[#C6B8FF] text-sm focus:outline-none focus:border-[#3B1785]"
                      />
                      {errors.city && (
                        <p className="mt-0.5 text-[11px] text-[#B91C1C]">{errors.city}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                        PIN Code *
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={form.postalCode}
                        onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                        placeholder="560038"
                        className="w-full px-3 py-2 rounded-lg bg-[#F6F3FF]/60 border border-[#C6B8FF] text-sm tabular-nums focus:outline-none focus:border-[#3B1785]"
                      />
                      {errors.postalCode && (
                        <p className="mt-0.5 text-[11px] text-[#B91C1C]">{errors.postalCode}</p>
                      )}
                    </div>
                  </div>

                  {/* Two-way sliding UPI / QR vs COD selector */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-xs font-semibold text-[#1D0B3B]">
                        Preferred Payment Method
                      </p>
                      {paymentExpanded && (
                        <button
                          type="button"
                          onClick={() => setPaymentExpanded(false)}
                          className="text-[11px] font-semibold text-[#7B5CFA] hover:text-[#3B1785] underline underline-offset-2 cursor-pointer"
                        >
                          Change
                        </button>
                      )}
                    </div>
                    <div className="relative h-10 w-full rounded-xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => {
                          setForm({ ...form, paymentMethod: 'upi' });
                          setPaymentExpanded(true);
                          setFormError('');
                        }}
                        className={`absolute top-0 left-0 h-full inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                          paymentExpanded && form.paymentMethod === 'upi'
                            ? 'w-full z-20 bg-[#3B1785] text-white border-[#3B1785]'
                            : paymentExpanded && form.paymentMethod === 'cod'
                              ? 'w-[calc(50%-0.25rem)] z-10 opacity-0 -translate-x-4 pointer-events-none bg-[#F6F3FF] border-[#C6B8FF]'
                              : 'w-[calc(50%-0.25rem)] z-10 bg-[#F6F3FF] text-[#1D0B3B] border-[#C6B8FF] hover:border-[#3B1785]'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {paymentExpanded && form.paymentMethod === 'upi'
                            ? 'Selected: UPI / QR'
                            : 'UPI / QR'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setForm({ ...form, paymentMethod: 'cod' });
                          setPaymentExpanded(true);
                          setFormError('');
                        }}
                        className={`absolute top-0 right-0 h-full inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                          paymentExpanded && form.paymentMethod === 'cod'
                            ? 'w-full z-20 bg-[#3B1785] text-white border-[#3B1785]'
                            : paymentExpanded && form.paymentMethod === 'upi'
                              ? 'w-[calc(50%-0.25rem)] z-10 opacity-0 translate-x-4 pointer-events-none bg-[#F6F3FF] border-[#C6B8FF]'
                              : 'w-[calc(50%-0.25rem)] z-10 bg-[#F6F3FF] text-[#1D0B3B] border-[#C6B8FF] hover:border-[#3B1785]'
                        }`}
                      >
                        <Wallet className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {paymentExpanded && form.paymentMethod === 'cod'
                            ? 'Selected: Cash on Delivery'
                            : 'Cash on Delivery'}
                        </span>
                      </button>
                    </div>
                    {paymentExpanded && form.paymentMethod === 'upi' && (
                      <p className="mt-1.5 text-[11px] font-medium text-[#166534]">
                        UPI payment will be held safely on our WhatsApp trusted chat.
                      </p>
                    )}
                    {!paymentExpanded && (
                      <p className="mt-1.5 text-[11px] text-[#1D0B3B]/60">
                        Select <strong>UPI / QR</strong> or <strong>Cash on Delivery</strong>{' '}
                        to enable order confirmation.
                      </p>
                    )}
                  </div>

                  {formError && (
                    <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                      {formError}
                    </p>
                  )}

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#166534]">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      100% Breakage Replacement Guarantee
                    </span>
                    <button
                      type="submit"
                      disabled={!paymentExpanded || selectedProducts.length === 0}
                      className={`inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-white text-sm font-semibold transition-all whitespace-nowrap ${
                        !paymentExpanded || selectedProducts.length === 0
                          ? 'bg-[#1D0B3B]/35 cursor-not-allowed'
                          : 'bg-[#15803D] hover:bg-[#166534] cursor-pointer'
                      }`}
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>
                        Confirm Box Order · {formatINR(payableTotal)}
                      </span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
