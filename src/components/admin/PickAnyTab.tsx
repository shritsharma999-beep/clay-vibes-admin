import { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, PackageCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { HomepageSettings } from '../../types/store';
import {
  formatBuildBoxBadgeText,
  getBuildBoxProductIds,
  MIN_BUILD_BOX_PRODUCTS,
  parseBuildBoxOffer,
} from '../../utils/buildBoxProducts';
import { SafeImage } from '../SafeImage';

export function PickAnyTab() {
  const { homepageSettings, products, updateHomepageSettings } = useStore();
  const [draft, setDraft] = useState<HomepageSettings>(homepageSettings);
  const [savedMsg, setSavedMsg] = useState('');
  const [justSaved, setJustSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const buildBoxOffer = parseBuildBoxOffer(draft.buildBoxBadgeText);
  const [pickQtyInput, setPickQtyInput] = useState<string>(
    String(buildBoxOffer.quantity)
  );
  const [pickPriceInput, setPickPriceInput] = useState<string>(
    String(buildBoxOffer.price)
  );

  const selectedBuildBoxProductIds = getBuildBoxProductIds(
    draft.buildBoxProductIds,
    products
  );

  useEffect(() => {
    setDraft(homepageSettings);
    const parsed = parseBuildBoxOffer(homepageSettings.buildBoxBadgeText);
    setPickQtyInput(String(parsed.quantity));
    setPickPriceInput(String(parsed.price));
  }, [homepageSettings]);

  const toggleBuildBoxProduct = (productId: string) => {
    setDraft((prev) => {
      const currentIds = getBuildBoxProductIds(prev.buildBoxProductIds, products);
      const isSelected = currentIds.includes(productId);
      if (isSelected && currentIds.length <= MIN_BUILD_BOX_PRODUCTS) {
        return prev;
      }
      return {
        ...prev,
        buildBoxProductIds: isSelected
          ? currentIds.filter((id) => id !== productId)
          : [...currentIds, productId],
      };
    });
  };

  const triggerSavedAnimation = (message: string) => {
    setSavedMsg(message);
    setJustSaved(true);
    window.setTimeout(() => {
      setJustSaved(false);
    }, 2400);
    window.setTimeout(() => setSavedMsg(''), 3200);
  };

  const handleToggleDisplay = async () => {
    setErrorMsg('');
    const nextShown = draft.showPick3Shortcut === false;
    const nextDraft: HomepageSettings = {
      ...draft,
      showPick3Shortcut: nextShown,
    };
    setDraft(nextDraft);
    try {
      await updateHomepageSettings({
        ...nextDraft,
        buildBoxProductIds: selectedBuildBoxProductIds,
      });
      triggerSavedAnimation(
        nextShown
          ? 'Pick Any is now displayed on your store!'
          : 'Pick Any is now hidden from your store!'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not update visibility.'
      );
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const finalQty = pickQtyInput
      ? Math.min(20, Math.max(1, Number(pickQtyInput)))
      : buildBoxOffer.quantity;
    const finalPrice = pickPriceInput
      ? Math.max(1, Number(pickPriceInput))
      : buildBoxOffer.price;
    const nextBadge = formatBuildBoxBadgeText(finalQty, finalPrice);

    try {
      await updateHomepageSettings({
        ...draft,
        buildBoxBadgeText: nextBadge,
        buildBoxProductIds: selectedBuildBoxProductIds,
      });
      setPickQtyInput(String(finalQty));
      setPickPriceInput(String(finalPrice));
      triggerSavedAnimation(
        `Pick Any ${finalQty} ₹${finalPrice.toLocaleString('en-IN')} saved live!`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not save Pick Any settings.'
      );
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 animate-tab-blur-slide">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#1D0B3B]">
            Pick Any
          </h2>
          <p className="text-sm text-[#1D0B3B]/65 mt-0.5">
            Set the bundle item count, offer price, and choose which products are inside the Pick Any box.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => void handleToggleDisplay()}
            aria-pressed={draft.showPick3Shortcut !== false}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              draft.showPick3Shortcut !== false
                ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#166534] hover:bg-[#BBF7D0]'
                : 'bg-[#F3F4F6] border-[#D1D5DB] text-[#4B5563] hover:bg-[#E5E7EB]'
            }`}
          >
            {draft.showPick3Shortcut !== false ? (
              <>
                <Eye className="w-4 h-4" />
                <span>Displayed on Store</span>
              </>
            ) : (
              <>
                <EyeOff className="w-4 h-4" />
                <span>Hidden (Removed)</span>
              </>
            )}
          </button>

          <button
            type="submit"
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold transition-all duration-200 cursor-pointer whitespace-nowrap ${
              justSaved
                ? 'bg-[#15803D] animate-saved-heart-pop shadow-md shadow-[#15803D]/25'
                : 'bg-[#1D0B3B] hover:bg-[#3B1785]'
            }`}
          >
            {justSaved ? (
              <>
                <Check className="w-4 h-4 animate-cart-tick-in" />
                <span>Saved Live!</span>
              </>
            ) : (
              <>
                <PackageCheck className="w-4 h-4" />
                <span>Save Pick Any Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {savedMsg && (
        <div
          role="status"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#DCFCE7] border border-[#86EFAC] text-[#166534] text-xs font-semibold animate-fade-slide-up"
        >
          <Check className="w-4 h-4 animate-cart-tick-in" />
          <span>{savedMsg}</span>
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMsg}
        </p>
      )}

      {/* Pick Any Offer Settings */}
      <div className="rounded-2xl bg-white border border-[#DFD6FE] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#1D0B3B]">
              Pick Any Offer Settings
            </h3>
            <p className="text-xs text-[#1D0B3B]/65 mt-1">
              Set how many items shoppers pick and the total bundle price. Updates
              the shortcut bubble, offer page heading, and floating Box Cart live.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-extrabold whitespace-nowrap">
            Live Preview: Pick Any {buildBoxOffer.quantity} ₹
            {buildBoxOffer.price.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
          <div>
            <label
              htmlFor="pick-any-quantity"
              className="block text-xs font-semibold text-[#1D0B3B] mb-1"
            >
              Number of Items (Pick Any)
            </label>
            <input
              id="pick-any-quantity"
              type="text"
              inputMode="numeric"
              placeholder="e.g. 3"
              value={pickQtyInput}
              onChange={(e) => {
                const digits = e.target.value
                  .replace(/\D/g, '')
                  .replace(/^0+(?=\d)/, '');
                setPickQtyInput(digits);
                if (digits !== '') {
                  const parsed = Math.min(20, Math.max(1, Number(digits)));
                  setDraft((prev) => ({
                    ...prev,
                    buildBoxBadgeText: formatBuildBoxBadgeText(
                      parsed,
                      buildBoxOffer.price
                    ),
                  }));
                }
              }}
              onBlur={() => {
                const finalQty = pickQtyInput
                  ? Math.min(20, Math.max(1, Number(pickQtyInput)))
                  : buildBoxOffer.quantity;
                setPickQtyInput(String(finalQty));
                setDraft((prev) => ({
                  ...prev,
                  buildBoxBadgeText: formatBuildBoxBadgeText(
                    finalQty,
                    buildBoxOffer.price
                  ),
                }));
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-sm font-bold text-[#1D0B3B] tabular-nums"
            />
            <p className="text-[11px] text-[#1D0B3B]/60 mt-1">
              Example: 2, 3, 4, or 5 items per box.
            </p>
          </div>

          <div>
            <label
              htmlFor="pick-any-price"
              className="block text-xs font-semibold text-[#1D0B3B] mb-1"
            >
              Offer Price (₹)
            </label>
            <input
              id="pick-any-price"
              type="text"
              inputMode="numeric"
              placeholder="e.g. 999"
              value={pickPriceInput}
              onChange={(e) => {
                const digits = e.target.value
                  .replace(/\D/g, '')
                  .replace(/^0+(?=\d)/, '');
                setPickPriceInput(digits);
                if (digits !== '') {
                  const parsed = Math.max(1, Number(digits));
                  setDraft((prev) => ({
                    ...prev,
                    buildBoxBadgeText: formatBuildBoxBadgeText(
                      buildBoxOffer.quantity,
                      parsed
                    ),
                  }));
                }
              }}
              onBlur={() => {
                const finalPrice = pickPriceInput
                  ? Math.max(1, Number(pickPriceInput))
                  : buildBoxOffer.price;
                setPickPriceInput(String(finalPrice));
                setDraft((prev) => ({
                  ...prev,
                  buildBoxBadgeText: formatBuildBoxBadgeText(
                    buildBoxOffer.quantity,
                    finalPrice
                  ),
                }));
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-sm font-bold text-[#1D0B3B] tabular-nums"
            />
            <p className="text-[11px] text-[#1D0B3B]/60 mt-1">
              Saved format: <strong>{draft.buildBoxBadgeText || '—'}</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Build Your Box Inventory */}
      <div className="rounded-2xl bg-white border border-[#DFD6FE] p-5 space-y-4">
        <div>
          <h3 className="font-serif text-lg font-bold text-[#1D0B3B]">
            Build Your Box Inventory
          </h3>
          <p className="text-xs text-[#1D0B3B]/65 mt-1">
            Choose the products shoppers can put in a box. Stock remains shared
            with your regular inventory.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {products.map((product) => {
            const selected = selectedBuildBoxProductIds.includes(product.id);
            const cannotRemove =
              selected &&
              selectedBuildBoxProductIds.length <= MIN_BUILD_BOX_PRODUCTS;
            return (
              <label
                key={product.id}
                className={`flex items-center gap-2.5 p-2.5 rounded-xl border ${
                  selected
                    ? 'bg-[#F6F3FF] border-[#3B1785]'
                    : 'bg-white border-[#E0D7FE] cursor-pointer hover:border-[#9277FF]'
                } ${cannotRemove ? 'cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  disabled={cannotRemove}
                  onChange={() => toggleBuildBoxProduct(product.id)}
                  className="accent-[#3B1785]"
                />
                <span className="w-11 h-11 rounded-lg overflow-hidden bg-[#F8F5FF] shrink-0">
                  <SafeImage
                    src={product.primaryImage}
                    alt=""
                    className={`w-full h-full object-cover ${
                      product.primaryCropClass ?? 'object-center'
                    }`}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold text-[#1D0B3B] truncate">
                    {product.title}
                  </span>
                  <span className="block text-[10px] text-[#7B5CFA]">
                    {product.category} · ₹{product.price.toLocaleString('en-IN')}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        <p className="text-[11px] text-[#1D0B3B]/65">
          {selectedBuildBoxProductIds.length} products selected · keep at least{' '}
          {MIN_BUILD_BOX_PRODUCTS} available.
        </p>
      </div>
    </form>
  );
}
