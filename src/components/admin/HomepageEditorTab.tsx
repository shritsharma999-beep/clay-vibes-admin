import { useEffect, useState } from 'react';
import { Check, LayoutTemplate, Plus, Trash2, Upload } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { uploadStoreImage } from '../../lib/supabase';
import {
  HERO_GRADIENT_PRESETS,
  type HeroSlideConfig,
  type HomepageSettings,
} from '../../types/store';
import {
  getCategoryShortcutOptions,
  getVisibleCategoryShortcutIds,
  MAX_CATEGORY_SHORTCUTS,
} from '../../utils/categoryShortcuts';
import {
  formatBuildBoxBadgeText,
  getBuildBoxProductIds,
  MIN_BUILD_BOX_PRODUCTS,
  parseBuildBoxOffer,
} from '../../utils/buildBoxProducts';
import { SafeImage } from '../SafeImage';

export function HomepageEditorTab() {
  const { homepageSettings, products, categories, updateHomepageSettings } =
    useStore();
  const [draft, setDraft] = useState<HomepageSettings>(homepageSettings);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [slideCategoryFilters, setSlideCategoryFilters] = useState<
    Record<string, string>
  >({});
  const shortcutOptions = getCategoryShortcutOptions(categories, products);
  const selectedShortcutIds = getVisibleCategoryShortcutIds(
    draft.visibleCategoryShortcutIds,
    shortcutOptions
  );
  const selectedBuildBoxProductIds = getBuildBoxProductIds(
    draft.buildBoxProductIds,
    products
  );
  const buildBoxOffer = parseBuildBoxOffer(draft.buildBoxBadgeText);
  const [pickQtyInput, setPickQtyInput] = useState<string>(
    String(buildBoxOffer.quantity)
  );
  const [pickPriceInput, setPickPriceInput] = useState<string>(
    String(buildBoxOffer.price)
  );

  useEffect(() => {
    setDraft(homepageSettings);
    const parsed = parseBuildBoxOffer(homepageSettings.buildBoxBadgeText);
    setPickQtyInput(String(parsed.quantity));
    setPickPriceInput(String(parsed.price));
  }, [homepageSettings]);

  const handleSaveHomepage = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError('');
    try {
      await updateHomepageSettings({
        ...draft,
        visibleCategoryShortcutIds: selectedShortcutIds,
      });
      setSavedMsg('Homepage layout, banners, and headings updated live.');
      window.setTimeout(() => setSavedMsg(''), 2800);
    } catch (saveError) {
      setUploadError(
        saveError instanceof Error
          ? saveError.message
          : 'Could not save homepage settings.'
      );
    }
  };

  const handleSlideUpdate = (
    slideIdx: number,
    patch: Partial<HeroSlideConfig>
  ) => {
    setDraft((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.map((s, idx) =>
        idx === slideIdx ? { ...s, ...patch } : s
      ),
    }));
  };

  const handleSlideImageUpload = async (
    slideIdx: number,
    imgIdx: number,
    file: File | undefined
  ) => {
    if (!file) return;
    setUploadingKey(`slide-${slideIdx}-${imgIdx}`);
    setUploadError('');
    try {
      const { url } = await uploadStoreImage(file, 'homepage');
      setDraft((prev) => ({
        ...prev,
        heroSlides: prev.heroSlides.map((s, idx) => {
          if (idx !== slideIdx) return s;
          const nextImages = s.images.map((im, i) =>
            i === imgIdx ? { ...im, src: url } : im
          );
          return { ...s, images: nextImages };
        }),
      }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleAddSlide = () => {
    const firstProd = products[0];
    const preset = HERO_GRADIENT_PRESETS[0];
    const newSlide: HeroSlideConfig = {
      id: `slide-${Date.now().toString(36)}`,
      headlineLine1: 'New Studio Batch.',
      headlineLine2: 'Hand-Thrown Clay.',
      subline: 'Fresh kiln-fired vessels crafted in small batches.',
      stamp: 'Featured',
      ctaLabel: 'Shop Collection',
      ctaTextColor: preset.ctaTextColor,
      route: { page: 'shop', category: categories[0]?.id ?? 'All' },
      productId: firstProd?.id ?? '',
      gradient: preset.gradient,
      images: [
        {
          src: firstProd?.primaryImage ?? '/src/assets/images/product_clay_jar_1797445436255.jpg',
          alt: firstProd?.title ?? 'Studio Vessel',
          productId: firstProd?.id ?? '',
        },
      ],
    };
    setDraft((prev) => ({
      ...prev,
      heroSlides: [...prev.heroSlides, newSlide],
    }));
  };

  const handleRemoveSlide = (slideIdx: number) => {
    if (draft.heroSlides.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.filter((_, i) => i !== slideIdx),
    }));
  };

  const toggleFeaturedProduct = (productId: string) => {
    setDraft((prev) => {
      const exists = prev.featuredProductIds.includes(productId);
      return {
        ...prev,
        featuredProductIds: exists
          ? prev.featuredProductIds.filter((id) => id !== productId)
          : [...prev.featuredProductIds, productId],
      };
    });
  };

  const toggleBuildBoxProduct = (productId: string) => {
    setDraft((prev) => {
      const selectedIds = getBuildBoxProductIds(
        prev.buildBoxProductIds,
        products
      );
      const isSelected = selectedIds.includes(productId);
      if (isSelected && selectedIds.length <= MIN_BUILD_BOX_PRODUCTS) {
        return prev;
      }

      return {
        ...prev,
        buildBoxProductIds: isSelected
          ? selectedIds.filter((id) => id !== productId)
          : [...selectedIds, productId],
      };
    });
  };

  const handleSlideInventoryImageSelect = (
    slideIdx: number,
    imgIdx: number,
    productId: string
  ) => {
    const product = products.find((item) => item.id === productId);
    if (!product) return;

    setDraft((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.map((slide, index) =>
        index === slideIdx
          ? {
              ...slide,
              ...(imgIdx === 0
                ? {
                    productId: product.id,
                    route: { page: 'shop' as const, category: product.category },
                  }
                : {}),
              images: slide.images.map((image, imageIndex) =>
                imageIndex === imgIdx
                  ? {
                      ...image,
                      src: product.primaryImage,
                      alt: product.title,
                      productId: product.id,
                    }
                  : image
              ),
            }
          : slide
      ),
    }));
  };

  const handleSlideBackgroundUpload = async (
    slideIdx: number,
    file: File | undefined
  ) => {
    if (!file) return;
    setUploadingKey(`slide-bg-${slideIdx}`);
    setUploadError('');
    try {
      const { url } = await uploadStoreImage(file, 'homepage');
      handleSlideUpdate(slideIdx, { backgroundImage: url });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleAddSlideVisual = (slideIdx: number, categoryFilter: string) => {
    const slide = draft.heroSlides[slideIdx];
    if (!slide) return;
    const pool =
      categoryFilter === 'All'
        ? products
        : products.filter((product) => product.category === categoryFilter);
    const existingSrcs = new Set(slide.images.map((img) => img.src));
    const nextProduct =
      pool.find((product) => !existingSrcs.has(product.primaryImage)) ??
      pool[0] ??
      products[0];
    if (!nextProduct) return;

    setDraft((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.map((s, idx) =>
        idx === slideIdx
          ? {
              ...s,
              images: [
                ...s.images,
                {
                  src: nextProduct.primaryImage,
                  alt: nextProduct.title,
                  productId: nextProduct.id,
                },
              ],
            }
          : s
      ),
    }));
  };

  const handleAddCategoryVisuals = (slideIdx: number, categoryId: string) => {
    if (categoryId === 'All') return;
    setDraft((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.map((s, idx) => {
        if (idx !== slideIdx) return s;
        const existingSrcs = new Set(s.images.map((img) => img.src));
        const additions = products
          .filter(
            (product) =>
              product.category === categoryId &&
              !existingSrcs.has(product.primaryImage)
          )
          .map((product) => ({
            src: product.primaryImage,
            alt: product.title,
            productId: product.id,
          }));
        if (additions.length === 0) return s;
        return {
          ...s,
          images: [...s.images, ...additions],
        };
      }),
    }));
  };

  const handleRemoveSlideVisual = (slideIdx: number, imgIdx: number) => {
    setDraft((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.map((s, idx) =>
        idx === slideIdx
          ? {
              ...s,
              images: s.images.filter((_, i) => i !== imgIdx),
            }
          : s
      ),
    }));
  };

  const toggleCategoryShortcut = (shortcutId: string) => {
    const isSelected = selectedShortcutIds.includes(shortcutId);
    if (
      (!isSelected && selectedShortcutIds.length >= MAX_CATEGORY_SHORTCUTS) ||
      (isSelected && selectedShortcutIds.length <= 1)
    ) {
      return;
    }

    setUploadError('');
    setDraft({
      ...draft,
      visibleCategoryShortcutIds: isSelected
        ? selectedShortcutIds.filter((id) => id !== shortcutId)
        : [...selectedShortcutIds, shortcutId],
    });
  };

  const handleSelectAllCategories = () => {
    setUploadError('');
    setDraft({
      ...draft,
      visibleCategoryShortcutIds: shortcutOptions
        .slice(0, MAX_CATEGORY_SHORTCUTS)
        .map((option) => option.id),
    });
  };

  return (
    <form onSubmit={(e) => void handleSaveHomepage(e)} className="space-y-6 animate-fade-slide-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#1D0B3B]">
            Homepage Live Editor
          </h2>
          <p className="text-xs text-[#1D0B3B]/65">
            Update hero slides, upload banner visuals from your device, edit section
            headings, and pick featured products.
          </p>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#1D0B3B] text-white text-xs font-semibold hover:bg-[#3B1785] transition-colors self-start sm:self-auto cursor-pointer"
        >
          <LayoutTemplate className="w-4 h-4" />
          <span>Publish Homepage Changes</span>
        </button>
      </div>

      {savedMsg && (
        <div className="rounded-xl bg-[#DCFCE7] border border-[#86EFAC] px-4 py-2.5 text-xs font-semibold text-[#166534] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {uploadError && (
        <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
          {uploadError}
        </p>
      )}

      <div className="rounded-2xl bg-white border border-[#DFD6FE] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#1D0B3B]">
              Homepage Shortcuts
            </h3>
            <p className="text-xs text-[#1D0B3B]/65 mt-1">
              Manually check the categories you want to show on the homepage and
              uncheck the ones you want to hide (up to {MAX_CATEGORY_SHORTCUTS};
              keep at least one visible).
            </p>
          </div>

          {selectedShortcutIds.length < shortcutOptions.length && (
            <button
              type="button"
              onClick={handleSelectAllCategories}
              className="px-3.5 py-1.5 rounded-full border border-[#C6B8FF] bg-[#F8F5FF] text-xs font-semibold text-[#3B1785] hover:border-[#3B1785] transition-colors shrink-0 cursor-pointer"
            >
              Show All Categories
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          <label
            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition-colors cursor-pointer ${
              draft.showPick3Shortcut !== false
                ? 'bg-[#DCFCE7]/60 border-[#15803D]'
                : 'bg-white border-[#E0D7FE] hover:border-[#15803D]'
            }`}
          >
            <input
              type="checkbox"
              checked={draft.showPick3Shortcut !== false}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  showPick3Shortcut: e.target.checked,
                }))
              }
              className="accent-[#15803D]"
            />
            <span className="w-10 h-10 rounded-lg overflow-hidden bg-[#DCFCE7] shrink-0">
              <SafeImage
                src="/assets/build-your-box.png"
                alt={`Pick Any ${buildBoxOffer.quantity} ₹${buildBoxOffer.price.toLocaleString('en-IN')}`}
                className="w-full h-full object-cover object-center"
              />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-bold text-[#1D0B3B] truncate">
                Pick Any {buildBoxOffer.quantity} ₹{buildBoxOffer.price.toLocaleString('en-IN')}
              </span>
              <span className="block text-[10px] text-[#166534] font-semibold">
                Special Offer Shortcut
              </span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                draft.showPick3Shortcut !== false
                  ? 'bg-[#DCFCE7] text-[#166534]'
                  : 'bg-[#F3F4F6] text-[#6B7280]'
              }`}
            >
              {draft.showPick3Shortcut !== false ? 'Shown' : 'Hidden'}
            </span>
          </label>

          {shortcutOptions.map((option) => {
            const selected = selectedShortcutIds.includes(option.id);
            const atLimit =
              !selected && selectedShortcutIds.length >= MAX_CATEGORY_SHORTCUTS;
            const lockedLast = selected && selectedShortcutIds.length === 1;
            return (
              <label
                key={option.id}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition-colors ${
                  selected
                    ? 'bg-[#F6F3FF] border-[#3B1785]'
                    : 'bg-white border-[#E0D7FE]'
                } ${atLimit || lockedLast ? 'opacity-60' : 'cursor-pointer hover:border-[#7B5CFA]'}`}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  disabled={atLimit || lockedLast}
                  onChange={() => toggleCategoryShortcut(option.id)}
                  className="accent-[#3B1785]"
                />
                <span className="w-10 h-10 rounded-lg overflow-hidden bg-[#F8F5FF] shrink-0">
                  <SafeImage
                    src={option.image}
                    alt=""
                    className={`w-full h-full object-cover ${
                      option.cropClass ?? 'object-center'
                    }`}
                  />
                </span>
                <span className="flex-1 min-w-0 font-medium text-[#1D0B3B] truncate">
                  {option.label}
                </span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                    selected
                      ? 'bg-[#DCFCE7] text-[#166534]'
                      : 'bg-[#F3F4F6] text-[#6B7280]'
                  }`}
                >
                  {selected ? 'Shown' : 'Hidden'}
                </span>
              </label>
            );
          })}
        </div>
        <p className="text-[11px] text-[#1D0B3B]/65">
          {selectedShortcutIds.length} / {shortcutOptions.length} categories shown
          (max {MAX_CATEGORY_SHORTCUTS})
          {categories.length > MAX_CATEGORY_SHORTCUTS
            ? ` · capped from ${categories.length} total categories`
            : ''}
        </p>

        <div className="max-w-sm">
          <label
            htmlFor="build-box-shortcut-badge"
            className="block text-xs font-semibold text-[#1D0B3B] mb-1"
          >
            Build Your Box badge
          </label>
          <input
            id="build-box-shortcut-badge"
            type="text"
            value={draft.buildBoxBadgeText}
            onChange={(e) =>
              setDraft({ ...draft, buildBoxBadgeText: e.target.value })
            }
            placeholder="3@₹2,999"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-sm"
          />
          <p className="text-[11px] text-[#1D0B3B]/65 mt-1">
            Leave blank to hide the badge.
          </p>
        </div>
      </div>

      {/* Separate Pick Any Offer Settings Section */}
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
            Live Preview: Pick Any {buildBoxOffer.quantity} · ₹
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
                const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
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
                const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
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
              Saved badge format: <strong>{draft.buildBoxBadgeText || '—'}</strong>
            </p>
          </div>
        </div>

        <p className="text-[11px] text-[#166534] font-medium">
          Click &ldquo;Save Homepage Changes&rdquo; below to publish your new Pick Any{' '}
          {buildBoxOffer.quantity} · ₹{buildBoxOffer.price.toLocaleString('en-IN')}{' '}
          offer live to the storefront.
        </p>
      </div>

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

      {/* Section Headings & Promo Visuals */}
      <div className="rounded-2xl bg-white border border-[#DFD6FE] p-5 space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#1D0B3B]">
          Homepage Headings &amp; Promotional Banner Copy
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="home-explore-lead"
              className="block text-xs font-semibold text-[#1D0B3B] mb-1"
            >
              Explore Section Heading (Lead)
            </label>
            <input
              id="home-explore-lead"
              type="text"
              value={draft.exploreHeadingLead}
              onChange={(e) =>
                setDraft({ ...draft, exploreHeadingLead: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="home-explore-accent"
              className="block text-xs font-semibold text-[#1D0B3B] mb-1"
            >
              Explore Section Heading (Accent)
            </label>
            <input
              id="home-explore-accent"
              type="text"
              value={draft.exploreHeadingAccent}
              onChange={(e) =>
                setDraft({ ...draft, exploreHeadingAccent: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="home-promo-sub"
              className="block text-xs font-semibold text-[#1D0B3B] mb-1"
            >
              Promo Section Eyebrow / Offer Label
            </label>
            <input
              id="home-promo-sub"
              type="text"
              value={draft.promoBannerSubtitle}
              onChange={(e) =>
                setDraft({ ...draft, promoBannerSubtitle: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="home-promo-title"
              className="block text-xs font-semibold text-[#1D0B3B] mb-1"
            >
              Promo Section Main Headline
            </label>
            <input
              id="home-promo-title"
              type="text"
              value={draft.promoBannerTitle}
              onChange={(e) =>
                setDraft({ ...draft, promoBannerTitle: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-sm"
            />
          </div>
        </div>
      </div>

      {/* Hero Carousel Slides Editor */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-bold text-[#1D0B3B]">
            Hero Banner Slides ({draft.heroSlides.length})
          </h3>
          <button
            type="button"
            onClick={handleAddSlide}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F6F3FF] border border-[#C6B8FF] text-xs font-semibold text-[#3B1785] hover:bg-[#3B1785] hover:text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Hero Slide</span>
          </button>
        </div>

        {draft.heroSlides.map((slide, sIdx) => {
          const defaultFilter =
            slide.route.page === 'shop' && slide.route.category
              ? slide.route.category
              : 'All';
          const activeCategoryFilter =
            slideCategoryFilters[slide.id] ?? defaultFilter;
          const filteredProducts =
            activeCategoryFilter === 'All'
              ? products
              : products.filter(
                  (product) => product.category === activeCategoryFilter
                );
          const existingSrcs = new Set(slide.images.map((img) => img.src));
          const unaddedCategoryCount =
            activeCategoryFilter === 'All'
              ? 0
              : filteredProducts.filter(
                  (product) => !existingSrcs.has(product.primaryImage)
                ).length;

          return (
          <div
            key={slide.id}
            className="rounded-2xl bg-white border border-[#DFD6FE] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFEAFC]">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#7B5CFA]">
                Slide {sIdx + 1} · {slide.stamp}
              </span>
              {draft.heroSlides.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveSlide(sIdx)}
                  aria-label={`Delete slide ${sIdx + 1}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Slide</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                  Headline Line 1
                </label>
                <input
                  type="text"
                  value={slide.headlineLine1}
                  onChange={(e) =>
                    handleSlideUpdate(sIdx, { headlineLine1: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                  Headline Line 2
                </label>
                <input
                  type="text"
                  value={slide.headlineLine2}
                  onChange={(e) =>
                    handleSlideUpdate(sIdx, { headlineLine2: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                  Badge Stamp
                </label>
                <input
                  type="text"
                  value={slide.stamp}
                  onChange={(e) => handleSlideUpdate(sIdx, { stamp: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                  Subheadline / Offer Text
                </label>
                <input
                  type="text"
                  value={slide.subline}
                  onChange={(e) => handleSlideUpdate(sIdx, { subline: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                  CTA Button Label
                </label>
                <input
                  type="text"
                  value={slide.ctaLabel}
                  onChange={(e) => handleSlideUpdate(sIdx, { ctaLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                  Spotlight Product
                </label>
                <select
                  value={slide.productId}
                  onChange={(e) => {
                    const chosen = products.find((p) => p.id === e.target.value);
                    handleSlideUpdate(sIdx, {
                      productId: e.target.value,
                      ...(chosen
                        ? { route: { page: 'shop', category: chosen.category } }
                        : {}),
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-xs"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                  Banner Color Theme
                </label>
                <select
                  value={slide.backgroundColor ? 'custom' : slide.gradient}
                  onChange={(e) => {
                    const preset =
                      HERO_GRADIENT_PRESETS.find((g) => g.gradient === e.target.value) ??
                      HERO_GRADIENT_PRESETS[0];
                    handleSlideUpdate(sIdx, {
                      gradient: preset.gradient,
                      ctaTextColor: preset.ctaTextColor,
                      backgroundColor: undefined,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-xs"
                >
                  {slide.backgroundColor && (
                    <option value="custom" disabled>
                      Custom Color
                    </option>
                  )}
                  {HERO_GRADIENT_PRESETS.map((preset) => (
                    <option key={preset.label} value={preset.gradient}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
                  Fallback Banner Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label={`Custom banner background color for slide ${sIdx + 1}`}
                    value={
                      slide.backgroundColor ??
                      HERO_GRADIENT_PRESETS.find(
                        (preset) => preset.gradient === slide.gradient
                      )?.backgroundColor ??
                      HERO_GRADIENT_PRESETS[0].backgroundColor
                    }
                    onChange={(e) =>
                      handleSlideUpdate(sIdx, {
                        backgroundColor: e.target.value,
                        backgroundImage: undefined,
                      })
                    }
                    className="h-9 w-12 rounded-lg border border-[#C6B8FF] bg-white p-1 cursor-pointer"
                  />
                  <span className="text-[11px] text-[#1D0B3B]/65">
                    {slide.backgroundImage
                      ? 'Image active below (remove image to use color).'
                      : 'Solid color or preset theme.'}
                  </span>
                </div>
              </div>
            </div>

            {/* Custom Banner Background Image (instead of color) */}
            <div className="rounded-xl bg-[#F8F5FF] border border-[#E0D7FE] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#1D0B3B]">
                    Custom Banner Background Image (Replaces Color)
                  </p>
                  <p className="text-[11px] text-[#1D0B3B]/65">
                    Upload a banner photo, paste an image URL, or pick from your
                    inventory. A subtle dark overlay keeps text readable.
                  </p>
                </div>
                {slide.backgroundImage && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSlideUpdate(sIdx, { backgroundImage: undefined })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#FCA5A5] text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove Image (Use Color)</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-3 items-center">
                <div className="relative h-24 rounded-xl overflow-hidden border border-[#C6B8FF] bg-white">
                  {slide.backgroundImage ? (
                    <>
                      <SafeImage
                        src={slide.backgroundImage}
                        alt={`Slide ${sIdx + 1} background preview`}
                        className="w-full h-full object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-r from-[#1D0B3B]/60 via-[#1D0B3B]/30 to-transparent"
                      />
                      <span className="absolute bottom-1.5 left-2 text-[10px] font-bold text-white drop-shadow">
                        Image Background Active
                      </span>
                    </>
                  ) : (
                    <div
                      className={`w-full h-full flex items-center justify-center text-[11px] font-semibold text-white ${
                        slide.backgroundColor
                          ? ''
                          : `bg-gradient-to-r ${slide.gradient}`
                      }`}
                      style={
                        slide.backgroundColor
                          ? { backgroundColor: slide.backgroundColor }
                          : undefined
                      }
                    >
                      Using Color Theme
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white border border-[#C6B8FF] text-xs font-semibold text-[#1D0B3B] hover:border-[#3B1785] cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#7B5CFA]" />
                    <span>
                      {uploadingKey === `slide-bg-${sIdx}`
                        ? 'Uploading Background...'
                        : slide.backgroundImage
                          ? 'Replace Background Image from Device'
                          : 'Upload Background Image from Device'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) =>
                        void handleSlideBackgroundUpload(
                          sIdx,
                          e.target.files?.[0]
                        )
                      }
                    />
                  </label>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#1D0B3B] mb-1">
                      Or paste image URL
                    </label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={slide.backgroundImage ?? ''}
                      onChange={(e) =>
                        handleSlideUpdate(sIdx, {
                          backgroundImage: e.target.value.trim()
                            ? e.target.value
                            : undefined,
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#C6B8FF] text-[11px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#1D0B3B] mb-1">
                      Or pick inventory image
                    </label>
                    <select
                      value={
                        products.find(
                          (product) =>
                            product.primaryImage === slide.backgroundImage
                        )?.id ?? ''
                      }
                      onChange={(e) => {
                        const chosen = products.find(
                          (product) => product.id === e.target.value
                        );
                        if (chosen) {
                          handleSlideUpdate(sIdx, {
                            backgroundImage: chosen.primaryImage,
                          });
                        }
                      }}
                      className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#C6B8FF] text-[11px]"
                    >
                      <option value="">Select product image</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.title} ({product.category})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Slide Banner Images (Device Upload or Inventory) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#1D0B3B]">
                  Slide Visuals ({slide.images.length}) — Inventory Images or
                  Device Uploads
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Filter inventory images by category for slide ${sIdx + 1}`}
                    value={activeCategoryFilter}
                    onChange={(e) => {
                      const nextCategory = e.target.value;
                      setSlideCategoryFilters((prev) => ({
                        ...prev,
                        [slide.id]: nextCategory,
                      }));
                      handleSlideUpdate(sIdx, {
                        route: { page: 'shop', category: nextCategory },
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-full bg-[#F8F5FF] border border-[#C6B8FF] text-[11px] font-semibold text-[#1D0B3B]"
                  >
                    <option value="All">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.title}
                      </option>
                    ))}
                  </select>

                  {activeCategoryFilter !== 'All' && unaddedCategoryCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        handleAddCategoryVisuals(sIdx, activeCategoryFilter)
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EFEAFC] border border-[#C6B8FF] text-[11px] font-semibold text-[#3B1785] hover:bg-[#3B1785] hover:text-white transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>
                        Add All ({unaddedCategoryCount}) from{' '}
                        {categories.find((c) => c.id === activeCategoryFilter)
                          ?.title ?? activeCategoryFilter}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      handleAddSlideVisual(sIdx, activeCategoryFilter)
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1D0B3B] text-white text-[11px] font-semibold hover:bg-[#3B1785] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Visual</span>
                  </button>
                </div>
              </div>

              {slide.images.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#C6B8FF] bg-[#F8F5FF] p-4 text-center text-xs text-[#1D0B3B]/65">
                  No overlay visuals on this slide — the full-bleed banner
                  background will show cleanly. Click <strong>Add Visual</strong>{' '}
                  to add inventory images.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {slide.images.map((img, iIdx) => {
                    const currentProduct = products.find(
                      (product) =>
                        product.id === img.productId &&
                        product.primaryImage === img.src
                    );
                    const dropdownProducts =
                      currentProduct &&
                      !filteredProducts.some(
                        (product) => product.id === currentProduct.id
                      )
                        ? [currentProduct, ...filteredProducts]
                        : filteredProducts;

                    return (
                      <div
                        key={`${slide.id}-visual-${iIdx}`}
                        className="rounded-xl bg-[#F8F5FF] border border-[#E0D7FE] p-2.5 space-y-2"
                      >
                        <div className="relative h-36 rounded-lg overflow-hidden bg-white flex items-center justify-center p-1">
                          <SafeImage
                            src={img.src}
                            alt={img.alt}
                            className="max-w-full max-h-full w-auto h-auto object-contain rounded-md"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveSlideVisual(sIdx, iIdx)}
                            aria-label={`Remove visual ${iIdx + 1} from slide ${sIdx + 1}`}
                            className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-white/95 border border-[#FCA5A5] text-[#B91C1C] flex items-center justify-center hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <label className="block text-[11px] font-semibold text-[#1D0B3B]">
                          Choose from product inventory
                          <select
                            value={currentProduct ? currentProduct.id : ''}
                            onChange={(e) =>
                              handleSlideInventoryImageSelect(
                                sIdx,
                                iIdx,
                                e.target.value
                              )
                            }
                            className="mt-1 w-full px-2.5 py-2 rounded-lg bg-white border border-[#C6B8FF] text-[11px]"
                          >
                            <option value="">Select a product image</option>
                            {dropdownProducts.map((product) => (
                              <option key={product.id} value={product.id}>
                                {product.title} ({product.category})
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-white border border-[#C6B8FF] text-[11px] font-semibold text-[#1D0B3B] hover:border-[#3B1785] cursor-pointer">
                          <Upload className="w-3 h-3 text-[#7B5CFA]" />
                          <span>
                            {uploadingKey === `slide-${sIdx}-${iIdx}`
                              ? 'Uploading...'
                              : `Replace Visual ${iIdx + 1}`}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) =>
                              void handleSlideImageUpload(
                                sIdx,
                                iIdx,
                                e.target.files?.[0]
                              )
                            }
                          />
                        </label>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          );
        })}
      </div>

      {/* Featured Product Selection */}
      <div className="rounded-2xl bg-white border border-[#DFD6FE] p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold text-[#1D0B3B]">
          Featured Homepage Products
        </h3>
        <p className="text-xs text-[#1D0B3B]/65">
          Select vessels highlighted across curated storefront promotions.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {products.map((p) => {
            const selected = draft.featuredProductIds.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => toggleFeaturedProduct(p.id)}
                aria-pressed={selected}
                className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#F6F3FF] border-[#3B1785]'
                    : 'bg-white border-[#E0D7FE] hover:border-[#9277FF]'
                }`}
              >
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#F8F5FF] shrink-0">
                  <SafeImage
                    src={p.primaryImage}
                    alt={p.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#1D0B3B] truncate">{p.title}</p>
                  <p className="text-[10px] text-[#7B5CFA]">{p.category}</p>
                </div>
                {selected && <Check className="w-4 h-4 text-[#3B1785] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </form>
  );
}
