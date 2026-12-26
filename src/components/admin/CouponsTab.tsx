import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Edit3,
  Eye,
  EyeOff,
  Percent,
  Plus,
  TicketPercent,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  COUPON_OFFER_PREFIX,
  couponToStoreOffer,
  normalizeCouponCode,
  parseCouponsFromOffers,
  type CouponDiscountType,
  type StoreCoupon,
} from '../../utils/coupons';
import { formatINR } from '../../utils/storeLogic';
import { SmoothCheckIcon, SmoothSaveButton } from './SmoothSaveButton';

function sanitizeNumericInput(val: string): string {
  return val.replace(/[^\d]/g, '').replace(/^0+(?=\d)/, '');
}

export function CouponsTab() {
  const { offers, saveOffer, deleteOffer } = useStore();
  const coupons = parseCouponsFromOffers(offers);

  const [editor, setEditor] = useState<StoreCoupon | null>(null);
  const [discountInput, setDiscountInput] = useState('');
  const [minCartInput, setMinCartInput] = useState('');
  const [maxDiscountInput, setMaxDiscountInput] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const openNewCoupon = () => {
    setError('');
    setDiscountInput('50');
    setMinCartInput('250');
    setMaxDiscountInput('');
    setEditor({
      id: `${COUPON_OFFER_PREFIX}${Date.now().toString(36)}`,
      code: '',
      discountType: 'flat',
      discountValue: 50,
      minCartValue: 250,
      maxDiscount: undefined,
      description: '',
      active: true,
      createdAt: new Date().toISOString(),
    });
  };

  const openEditCoupon = (coupon: StoreCoupon) => {
    setError('');
    setDiscountInput(String(coupon.discountValue));
    setMinCartInput(coupon.minCartValue > 0 ? String(coupon.minCartValue) : '');
    setMaxDiscountInput(coupon.maxDiscount ? String(coupon.maxDiscount) : '');
    setEditor({ ...coupon });
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    const cleanCode = normalizeCouponCode(editor.code);
    if (cleanCode.length < 2) {
      setError('Please enter a coupon code (at least 2 letters or numbers).');
      return;
    }

    const duplicate = coupons.find(
      (c) => c.id !== editor.id && normalizeCouponCode(c.code) === cleanCode
    );
    if (duplicate) {
      setError(`Coupon code "${cleanCode}" already exists.`);
      return;
    }

    const val = discountInput ? Number(discountInput) : 0;
    if (!Number.isFinite(val) || val <= 0) {
      setError('Please enter a valid discount amount.');
      return;
    }
    if (editor.discountType === 'percent' && val > 100) {
      setError('Percentage discount cannot be more than 100%.');
      return;
    }

    const minCart = minCartInput ? Math.max(0, Number(minCartInput)) : 0;
    const maxCap =
      editor.discountType === 'percent' && maxDiscountInput
        ? Math.max(0, Number(maxDiscountInput))
        : undefined;

    const payload: StoreCoupon = {
      ...editor,
      code: cleanCode,
      discountValue: Math.round(val),
      minCartValue: Math.round(minCart),
      maxDiscount: maxCap && maxCap > 0 ? Math.round(maxCap) : undefined,
    };

    setError('');
    try {
      await saveOffer(couponToStoreOffer(payload));
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Could not save coupon code.'
      );
      return;
    }

    setJustSaved(true);
    setToast(`Coupon "${cleanCode}" saved and ready for outer cart!`);
    window.setTimeout(() => {
      setJustSaved(false);
      setEditor(null);
    }, 950);
    window.setTimeout(() => setToast(''), 3200);
  };

  const handleToggleActive = async (coupon: StoreCoupon) => {
    try {
      await saveOffer(
        couponToStoreOffer({ ...coupon, active: !coupon.active })
      );
      setToast(
        coupon.active
          ? `Coupon "${coupon.code}" paused.`
          : `Coupon "${coupon.code}" is now active.`
      );
      window.setTimeout(() => setToast(''), 2800);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not update coupon status.'
      );
    }
  };

  const handleDeleteCoupon = async (coupon: StoreCoupon) => {
    try {
      await deleteOffer(coupon.id);
      setToast(`Coupon "${coupon.code}" deleted.`);
      window.setTimeout(() => setToast(''), 2800);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not delete coupon code.'
      );
    }
  };

  return (
    <div className="space-y-5 animate-tab-blur-slide">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#1D0B3B]">
            Coupon Codes
          </h2>
          <p className="text-sm text-[#1D0B3B]/65 mt-0.5">
            Create flat (₹) or percentage (%) coupon codes with a minimum cart
            value. Applies only in the regular outer cart (not Pick Any or Buy 1
            Get 1).
          </p>
        </div>

        <button
          type="button"
          onClick={openNewCoupon}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D0B3B] text-white text-xs font-bold hover:bg-[#3B1785] transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create Coupon</span>
        </button>
      </div>

      {toast && (
        <div
          role="status"
          className="rounded-xl bg-[#DCFCE7] border border-[#86EFAC] px-4 py-2.5 text-xs font-semibold text-[#166534] flex items-center gap-2 animate-smooth-label-in shadow-sm"
        >
          <SmoothCheckIcon />
          <span>{toast}</span>
        </div>
      )}

      {error && !editor && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {coupons.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#C6B8FF] bg-white p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F6F3FF] text-[#7B5CFA] flex items-center justify-center mx-auto">
            <TicketPercent className="w-6 h-6" />
          </div>
          <p className="font-serif text-xl font-bold text-[#1D0B3B]">
            No Coupon Codes Yet
          </p>
          <p className="text-xs text-[#1D0B3B]/60 max-w-sm mx-auto">
            Click <strong>Create Coupon</strong> to add your first flat or
            percentage discount code with a minimum cart amount.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {coupons.map((coupon) => (
            <article
              key={coupon.id}
              className={`rounded-2xl bg-white border p-5 flex flex-col justify-between gap-4 transition-all ${
                coupon.active
                  ? 'border-[#E0D7FE] shadow-sm'
                  : 'border-dashed border-[#CBD5E1] opacity-65'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F6F3FF] border border-dashed border-[#7B5CFA] px-3 py-1 text-sm font-extrabold tracking-wider text-[#3B1785]">
                      <TicketPercent className="w-4 h-4 text-[#7B5CFA]" />
                      <span>{coupon.code}</span>
                    </span>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      coupon.active
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {coupon.active ? 'Active' : 'Paused'}
                  </span>
                </div>

                <div className="mt-3.5 space-y-1.5">
                  <p className="text-lg font-extrabold text-[#1D0B3B]">
                    {coupon.discountType === 'percent'
                      ? `${coupon.discountValue}% OFF`
                      : `${formatINR(coupon.discountValue)} Flat OFF`}
                  </p>
                  <p className="text-xs font-medium text-[#1D0B3B]/70">
                    Minimum cart value:{' '}
                    <strong className="text-[#1D0B3B]">
                      {coupon.minCartValue > 0
                        ? formatINR(coupon.minCartValue)
                        : 'No minimum'}
                    </strong>
                  </p>
                  {coupon.discountType === 'percent' && coupon.maxDiscount && (
                    <p className="text-[11px] text-[#1D0B3B]/60">
                      Max discount cap: {formatINR(coupon.maxDiscount)}
                    </p>
                  )}
                  {coupon.description && (
                    <p className="text-xs text-[#1D0B3B]/65 pt-1">
                      {coupon.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#EFEAFC] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggleActive(coupon)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F8F5FF] border border-[#E0D7FE] text-[11px] font-semibold text-[#1D0B3B] hover:border-[#7B5CFA] transition-colors cursor-pointer"
                >
                  {coupon.active ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Activate</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditCoupon(coupon)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F8F5FF] border border-[#E0D7FE] text-[11px] font-semibold text-[#1D0B3B] hover:border-[#7B5CFA] transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteCoupon(coupon)}
                    aria-label={`Delete coupon ${coupon.code}`}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editor &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-[#E0D7FE] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#EFEAFC]">
                <div>
                  <h3 className="font-serif text-xl font-bold text-[#1D0B3B]">
                    {coupons.some((c) => c.id === editor.id)
                      ? 'Edit Coupon Code'
                      : 'Create Coupon Code'}
                  </h3>
                  <p className="text-xs text-[#1D0B3B]/60">
                    Works only in the outer regular cart on the storefront.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditor(null)}
                  aria-label="Close coupon editor"
                  className="w-9 h-9 rounded-full bg-[#F6F3FF] text-[#1D0B3B] flex items-center justify-center hover:bg-[#E0D7FE] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveCoupon} className="mt-4 space-y-4">
                {error && (
                  <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                    {error}
                  </p>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#1D0B3B] mb-1">
                    Coupon Code
                  </label>
                  <input
                    type="text"
                    value={editor.code}
                    onChange={(e) =>
                      setEditor((prev) =>
                        prev
                          ? {
                              ...prev,
                              code: e.target.value.toUpperCase().replace(/\s+/g, ''),
                            }
                          : prev
                      )
                    }
                    placeholder="e.g. SAVE50 or CLAY10"
                    className="w-full rounded-xl border border-[#E0D7FE] bg-[#FBF9FF] px-3.5 py-2.5 text-sm font-bold tracking-wider uppercase text-[#1D0B3B] focus:outline-none focus:border-[#7B5CFA]"
                  />
                </div>

                {/* Discount Type Selector */}
                <div>
                  <label className="block text-xs font-bold text-[#1D0B3B] mb-1.5">
                    Discount Type
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        { key: 'flat', label: 'Flat Discount (₹)' },
                        { key: 'percent', label: 'Percentage (%)' },
                      ] as Array<{ key: CouponDiscountType; label: string }>
                    ).map((opt) => {
                      const selected = editor.discountType === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() =>
                            setEditor((prev) =>
                              prev ? { ...prev, discountType: opt.key } : prev
                            )
                          }
                          className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            selected
                              ? 'bg-[#7B5CFA] text-white border-[#7B5CFA] shadow-sm'
                              : 'bg-[#F8F5FF] text-[#1D0B3B] border-[#E0D7FE] hover:border-[#7B5CFA]'
                          }`}
                        >
                          {opt.key === 'percent' ? (
                            <Percent className="w-3.5 h-3.5" />
                          ) : (
                            <span className="font-extrabold">₹</span>
                          )}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#1D0B3B] mb-1">
                      {editor.discountType === 'percent'
                        ? 'Discount (%)'
                        : 'Discount Amount (₹)'}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={discountInput}
                      onChange={(e) =>
                        setDiscountInput(sanitizeNumericInput(e.target.value))
                      }
                      placeholder={
                        editor.discountType === 'percent' ? 'e.g. 10' : 'e.g. 50'
                      }
                      className="w-full rounded-xl border border-[#E0D7FE] bg-[#FBF9FF] px-3.5 py-2.5 text-sm font-bold text-[#1D0B3B] focus:outline-none focus:border-[#7B5CFA]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1D0B3B] mb-1">
                      Minimum Cart Value (₹)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={minCartInput}
                      onChange={(e) =>
                        setMinCartInput(sanitizeNumericInput(e.target.value))
                      }
                      placeholder="e.g. 250 (0 = no min)"
                      className="w-full rounded-xl border border-[#E0D7FE] bg-[#FBF9FF] px-3.5 py-2.5 text-sm font-bold text-[#1D0B3B] focus:outline-none focus:border-[#7B5CFA]"
                    />
                  </div>
                </div>

                {editor.discountType === 'percent' && (
                  <div>
                    <label className="block text-xs font-bold text-[#1D0B3B] mb-1">
                      Max Discount Cap in ₹ (optional)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={maxDiscountInput}
                      onChange={(e) =>
                        setMaxDiscountInput(sanitizeNumericInput(e.target.value))
                      }
                      placeholder="e.g. 150 (leave blank for no limit)"
                      className="w-full rounded-xl border border-[#E0D7FE] bg-[#FBF9FF] px-3.5 py-2.5 text-sm text-[#1D0B3B] focus:outline-none focus:border-[#7B5CFA]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#1D0B3B] mb-1">
                    Short Note (optional)
                  </label>
                  <input
                    type="text"
                    value={editor.description}
                    onChange={(e) =>
                      setEditor((prev) =>
                        prev ? { ...prev, description: e.target.value } : prev
                      )
                    }
                    placeholder="e.g. Extra ₹50 off on orders above ₹250"
                    className="w-full rounded-xl border border-[#E0D7FE] bg-[#FBF9FF] px-3.5 py-2.5 text-sm text-[#1D0B3B] focus:outline-none focus:border-[#7B5CFA]"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D0B3B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editor.active}
                    onChange={(e) =>
                      setEditor((prev) =>
                        prev ? { ...prev, active: e.target.checked } : prev
                      )
                    }
                    className="w-4 h-4 accent-[#15803D] rounded"
                  />
                  <span>Active (customers can apply this code)</span>
                </label>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EFEAFC]">
                  <button
                    type="button"
                    onClick={() => setEditor(null)}
                    className="px-4 py-2.5 rounded-xl border border-[#E0D7FE] text-xs font-semibold text-[#1D0B3B] hover:bg-[#F6F3FF] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <SmoothSaveButton
                    label="Save Coupon"
                    savedLabel="Saved!"
                    saved={justSaved}
                    className="px-5 py-2.5 rounded-xl"
                  />
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
