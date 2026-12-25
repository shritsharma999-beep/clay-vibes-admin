import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Edit3, Eye, EyeOff, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  comboToStoreOffer,
  parseComboOffers,
  type ComboDeal,
} from '../../utils/combos';
import { formatINR } from '../../utils/storeLogic';
import { SafeImage } from '../SafeImage';
import { SectionAppearanceCard } from './SectionAppearanceCard';
import { SmoothCheckIcon, SmoothSaveButton } from './SmoothSaveButton';

export function CombosTab() {
  const { offers, products, saveOffer, toggleOfferActive, deleteOffer } =
    useStore();
  const combos = parseComboOffers(offers);

  const [editor, setEditor] = useState<ComboDeal | null>(null);
  const [priceInput, setPriceInput] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const openNewCombo = () => {
    const firstId = products[0]?.id ?? '';
    const secondId = products[1]?.id ?? firstId;
    const defaultPrice = Math.max(
      1,
      Math.round(((products[0]?.price ?? 0) + (products[1]?.price ?? 0)) * 0.75) || 499
    );
    setError('');
    setPriceInput(String(defaultPrice));
    setEditor({
      id: `combo-${Date.now().toString(36)}`,
      title: '',
      productAId: firstId,
      productBId: secondId,
      comboPrice: defaultPrice,
      active: true,
      createdAt: new Date().toISOString(),
    });
  };

  const openEditCombo = (combo: ComboDeal) => {
    setError('');
    setPriceInput(String(combo.comboPrice));
    setEditor({ ...combo });
  };

  const handleSaveCombo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    if (!editor.productAId || !editor.productBId) {
      setError('Please select both products for this combo.');
      return;
    }
    const finalPrice = priceInput ? Math.max(1, Number(priceInput)) : 0;
    if (finalPrice <= 0) {
      setError('Please enter a valid combo price.');
      return;
    }

    const nextCombo: ComboDeal = {
      ...editor,
      comboPrice: Math.round(finalPrice),
    };

    try {
      await saveOffer(comboToStoreOffer(nextCombo, products));
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : 'Could not save combo.'
      );
      return;
    }

    setJustSaved(true);
    setToast(`Combo saved live at ${formatINR(nextCombo.comboPrice)}!`);
    window.setTimeout(() => {
      setJustSaved(false);
      setEditor(null);
    }, 950);
    window.setTimeout(() => setToast(''), 3200);
  };

  const editorProdA = editor
    ? products.find((p) => p.id === editor.productAId)
    : undefined;
  const editorProdB = editor
    ? products.find((p) => p.id === editor.productBId)
    : undefined;
  const editorTotal = (editorProdA?.price ?? 0) + (editorProdB?.price ?? 0);
  const editorPriceNum = priceInput ? Math.max(0, Number(priceInput)) : 0;
  const editorSavingsPct =
    editorTotal > 0 && editorPriceNum > 0 && editorTotal > editorPriceNum
      ? Math.round(((editorTotal - editorPriceNum) / editorTotal) * 100)
      : 0;

  return (
    <div className="space-y-5 animate-tab-blur-slide">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#1D0B3B]">
            Buy 1 Get 1 Free
          </h2>
          <p className="text-sm text-[#1D0B3B]/65 mt-0.5">
            Pair any 2 products together for a Buy 1 Get 1 Free offer price.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewCombo}
          disabled={products.length === 0}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D0B3B] text-white text-xs font-bold hover:bg-[#3B1785] transition-colors self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>Create BOGO Offer</span>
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

      <SectionAppearanceCard
        sectionKey="bogo"
        heading="Buy 1 Get 1 Shortcut Icon & Banners"
        defaultIconImage="/assets/sale-purple-icon.jpg"
        badgePlaceholder="BOGO Free"
        titlePlaceholder="Buy 1 Get 1 Free"
      />

      {error && !editor && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {combos.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#C6B8FF] p-10 text-center">
          <p className="font-serif text-xl font-bold text-[#1D0B3B]">
            No combos created yet
          </p>
          <p className="mt-1 text-xs text-[#1D0B3B]/65">
            Click <strong>Create Combo</strong> to pair 2 products at one special price.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {combos.map((combo) => {
            const prodA = products.find((p) => p.id === combo.productAId);
            const prodB = products.find((p) => p.id === combo.productBId);
            const regularTotal = (prodA?.price ?? 0) + (prodB?.price ?? 0);
            const savingsPct =
              regularTotal > combo.comboPrice
                ? Math.round(
                    ((regularTotal - combo.comboPrice) / regularTotal) * 100
                  )
                : 0;

            return (
              <article
                key={combo.id}
                className={`rounded-2xl bg-white border p-4 sm:p-5 space-y-4 transition-all ${
                  combo.active
                    ? 'border-[#DFD6FE]'
                    : 'border-[#E5E7EB] opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-serif text-base font-bold text-[#1D0B3B] truncate">
                      {combo.title}
                    </h3>
                    <span
                      className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        combo.active
                          ? 'bg-[#DCFCE7] text-[#166534]'
                          : 'bg-[#F3F4F6] text-[#4B5563]'
                      }`}
                    >
                      {combo.active ? 'Shown on Store' : 'Hidden'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void toggleOfferActive(combo.id)}
                      title={combo.active ? 'Hide combo' : 'Show combo'}
                      className="p-2 rounded-lg border border-[#E0D7FE] text-[#1D0B3B] hover:bg-[#F6F3FF] cursor-pointer"
                    >
                      {combo.active ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditCombo(combo)}
                      title="Edit combo"
                      className="p-2 rounded-lg border border-[#E0D7FE] text-[#1D0B3B] hover:bg-[#F6F3FF] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteOffer(combo.id)}
                      title="Delete combo"
                      className="p-2 rounded-lg border border-[#FECACA] text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Visual Equation: [Prod A] + [Prod B] = ₹ComboPrice */}
                <div className="flex items-center justify-between gap-2 sm:gap-3 rounded-xl bg-[#F8F5FF] border border-[#E0D7FE] p-3">
                  <div className="flex flex-col items-center gap-1 w-20 sm:w-24 shrink-0 text-center">
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-white border border-[#E0D7FE]">
                      {prodA && (
                        <SafeImage
                          src={prodA.primaryImage}
                          alt={prodA.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <span className="text-[10px] font-semibold text-[#1D0B3B] line-clamp-1 w-full">
                      {prodA?.title ?? 'Missing'}
                    </span>
                  </div>

                  <span className="text-xl font-bold text-[#7B5CFA] shrink-0">+</span>

                  <div className="flex flex-col items-center gap-1 w-20 sm:w-24 shrink-0 text-center">
                    <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-white border-2 border-[#15803D]/70">
                      {prodB && (
                        <SafeImage
                          src={prodB.primaryImage}
                          alt={prodB.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                      <span className="absolute top-0.5 right-0.5 px-1.5 py-0.5 rounded-full bg-[#15803D] text-white text-[8px] font-extrabold uppercase leading-none">
                        FREE
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-[#1D0B3B] line-clamp-1 w-full">
                      {prodB?.title ?? 'Missing'}
                    </span>
                  </div>

                  <span className="text-xl font-bold text-[#1D0B3B]/60 shrink-0">=</span>

                  <div className="text-right min-w-[70px] tabular-nums">
                    <p className="text-xl sm:text-2xl font-extrabold text-[#15803D] leading-none">
                      {formatINR(combo.comboPrice)}
                    </p>
                    {regularTotal > combo.comboPrice && (
                      <>
                        <p className="text-[11px] text-[#1D0B3B]/45 line-through mt-0.5">
                          {formatINR(regularTotal)}
                        </p>
                        <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-[#DCFCE7] text-[#166534] text-[9px] font-extrabold">
                          SAVE {savingsPct}%
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Combo Modal */}
      {editor &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Combo Editor"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div
              onClick={() => setEditor(null)}
              aria-hidden="true"
              className="absolute inset-0 bg-[#1D0B3B]/60 backdrop-blur-sm"
            />

            <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#DFD6FE] shadow-2xl p-6 sm:p-7 animate-fade-slide-up">
              <button
                type="button"
                onClick={() => setEditor(null)}
                aria-label="Close combo editor"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#F6F3FF] border border-[#E0D7FE] flex items-center justify-center text-[#1D0B3B] hover:bg-[#1D0B3B] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <h3 className="font-serif text-2xl font-bold text-[#1D0B3B]">
                {combos.some((c) => c.id === editor.id)
                  ? 'Edit BOGO Offer'
                  : 'Create BOGO Offer'}
              </h3>
              <p className="text-xs text-[#1D0B3B]/65 mt-0.5">
                Pick 2 products and set one special discounted combo price.
              </p>

              <form onSubmit={handleSaveCombo} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                    Combo Name (optional)
                  </label>
                  <input
                    type="text"
                    value={editor.title}
                    onChange={(e) =>
                      setEditor({ ...editor, title: e.target.value })
                    }
                    placeholder="e.g. Morning Mug + Pickle Jar Combo"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                      Product 1
                    </label>
                    <select
                      value={editor.productAId}
                      onChange={(e) =>
                        setEditor({ ...editor, productAId: e.target.value })
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-xs font-semibold text-[#1D0B3B]"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({formatINR(p.price)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                      Product 2
                    </label>
                    <select
                      value={editor.productBId}
                      onChange={(e) =>
                        setEditor({ ...editor, productBId: e.target.value })
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-xs font-semibold text-[#1D0B3B]"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({formatINR(p.price)})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                    Combo Price (₹)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="e.g. 499"
                    value={priceInput}
                    onChange={(e) => {
                      const digits = e.target.value
                        .replace(/\D/g, '')
                        .replace(/^0+(?=\d)/, '');
                      setPriceInput(digits);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-base font-extrabold text-[#15803D] tabular-nums"
                  />
                  {editorTotal > 0 && (
                    <p className="mt-1 text-[11px] text-[#1D0B3B]/65">
                      Individual total: <strong>{formatINR(editorTotal)}</strong>
                      {editorSavingsPct > 0 && (
                        <>
                          {' '}
                          · Customer saves{' '}
                          <strong className="text-[#15803D]">
                            {formatINR(editorTotal - editorPriceNum)} ({editorSavingsPct}% off)
                          </strong>
                        </>
                      )}
                    </p>
                  )}
                </div>

                {/* Live Equation Preview */}
                <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F0FDF4] border border-[#86EFAC] p-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-white border border-[#E0D7FE] shrink-0">
                      {editorProdA && (
                        <SafeImage
                          src={editorProdA.primaryImage}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <span className="text-lg font-bold text-[#15803D]">+</span>
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-white border border-[#E0D7FE] shrink-0">
                      {editorProdB && (
                        <SafeImage
                          src={editorProdB.primaryImage}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                  </div>
                  <span className="text-xl font-bold text-[#1D0B3B]/60">=</span>
                  <div className="text-right tabular-nums">
                    <span className="text-2xl font-extrabold text-[#15803D]">
                      {editorPriceNum > 0 ? formatINR(editorPriceNum) : '₹—'}
                    </span>
                    {editorTotal > editorPriceNum && editorPriceNum > 0 && (
                      <span className="block text-[11px] text-[#1D0B3B]/45 line-through">
                        {formatINR(editorTotal)}
                      </span>
                    )}
                  </div>
                </div>

                {error && (
                  <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                    {error}
                  </p>
                )}

                <div className="pt-2 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditor(null)}
                    className="px-4 py-2 rounded-xl border border-[#C6B8FF] text-xs font-semibold text-[#1D0B3B] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <SmoothSaveButton
                    saved={justSaved}
                    label="Save Combo"
                    savedLabel="Saved"
                    className="px-6 py-2 rounded-xl"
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
