import { useEffect, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { uploadStoreImage } from '../../lib/supabase';
import {
  getSectionMeta,
  sectionMetaToStoreOffer,
  type SpecialSectionKey,
  type SpecialSectionMeta,
} from '../../utils/sectionMeta';
import { SafeImage } from '../SafeImage';
import { ImageCropModal } from './ImageCropModal';
import { SmoothSaveButton } from './SmoothSaveButton';

interface SectionAppearanceCardProps {
  sectionKey: SpecialSectionKey;
  heading: string;
  defaultIconImage: string;
  badgePlaceholder: string;
  titlePlaceholder: string;
}

export function SectionAppearanceCard({
  sectionKey,
  heading,
  defaultIconImage,
  badgePlaceholder,
  titlePlaceholder,
}: SectionAppearanceCardProps) {
  const { offers, saveOffer } = useStore();
  const [meta, setMeta] = useState<SpecialSectionMeta>(() =>
    getSectionMeta(offers, sectionKey)
  );
  const [uploading, setUploading] = useState<'icon' | 'banner' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [justSaved, setJustSaved] = useState(false);
  const [pendingCrop, setPendingCrop] = useState<{
    file: File;
    kind: 'icon' | 'banner';
  } | null>(null);

  // Sync only when offers list changes externally (keep local typing uninterrupted)
  const storedJson = offers.find(
    (o) =>
      o.id ===
      (sectionKey === 'pick-any'
        ? 'section-meta-pick-any'
        : 'section-meta-bogo')
  )?.description;

  useEffect(() => {
    setMeta(getSectionMeta(offers, sectionKey));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storedJson, sectionKey]);

  const handleUploadIcon = async (file: File | undefined) => {
    if (!file) return;
    setUploading('icon');
    setErrorMsg('');
    try {
      const { url } = await uploadStoreImage(file, 'homepage');
      setMeta((prev) => ({ ...prev, iconImage: url }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Icon upload failed.');
    } finally {
      setUploading(null);
    }
  };

  const handleUploadBanner = async (file: File | undefined) => {
    if (!file) return;
    setUploading('banner');
    setErrorMsg('');
    try {
      const { url } = await uploadStoreImage(file, 'homepage');
      setMeta((prev) => ({ ...prev, banners: [...prev.banners, url] }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Banner upload failed.');
    } finally {
      setUploading(null);
    }
  };

  const handleConfirmCrop = (croppedFile: File) => {
    if (!pendingCrop) return;
    const { kind } = pendingCrop;
    setPendingCrop(null);
    if (kind === 'icon') {
      void handleUploadIcon(croppedFile);
    } else {
      void handleUploadBanner(croppedFile);
    }
  };

  const handleRemoveBanner = (index: number) => {
    setMeta((prev) => ({
      ...prev,
      banners: prev.banners.filter((_, idx) => idx !== index),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await saveOffer(sectionMetaToStoreOffer(sectionKey, meta));
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 2400);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not save appearance settings.'
      );
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl bg-white border border-[#DFD6FE] p-5 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-lg font-bold text-[#1D0B3B]">
            {heading}
          </h3>
          <p className="text-xs text-[#1D0B3B]/65 mt-0.5">
            Edit the homepage shortcut icon image, badge text, title, and add
            image-only banners (no buttons) for this section.
          </p>
        </div>

        <SmoothSaveButton
          saved={justSaved}
          label="Save Icon & Banners"
          savedLabel="Saved Live"
          className="px-5 py-2 rounded-xl font-bold"
        />
      </div>

      {errorMsg && (
        <p role="alert" className="rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
          {errorMsg}
        </p>
      )}

      {/* Shortcut Icon Image + Badge Text + Title */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start pt-1">
        <div className="md:col-span-4 flex items-center gap-3.5">
          <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-[#7B5CFA] bg-[#EFEAFC] shrink-0">
            <SafeImage
              src={meta.iconImage || defaultIconImage}
              alt="Shortcut icon preview"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-1.5">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F6F3FF] border border-[#C6B8FF] text-xs font-semibold text-[#1D0B3B] hover:border-[#3B1785] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading === 'icon' ? 'Uploading…' : 'Change Icon'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploading !== null}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setPendingCrop({ file, kind: 'icon' });
                  e.target.value = '';
                }}
              />
            </label>
            {meta.iconImage && (
              <button
                type="button"
                onClick={() => setMeta((prev) => ({ ...prev, iconImage: '' }))}
                className="block text-[11px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
              >
                Reset icon
              </button>
            )}
          </div>
        </div>

        <div className="md:col-span-4">
          <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
            Icon Badge Text
          </label>
          <input
            type="text"
            value={meta.iconBadgeText}
            onChange={(e) =>
              setMeta((prev) => ({ ...prev, iconBadgeText: e.target.value }))
            }
            placeholder={badgePlaceholder}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-sm text-[#1D0B3B]"
          />
          <p className="text-[11px] text-[#1D0B3B]/60 mt-1">
            Pill badge sitting on the bottom of the circle icon.
          </p>
        </div>

        <div className="md:col-span-4">
          <label className="block text-xs font-semibold text-[#1D0B3B] mb-1">
            Icon Title
          </label>
          <input
            type="text"
            value={meta.iconTitle}
            onChange={(e) =>
              setMeta((prev) => ({ ...prev, iconTitle: e.target.value }))
            }
            placeholder={titlePlaceholder}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FF] border border-[#C6B8FF] text-sm text-[#1D0B3B]"
          />
          <p className="text-[11px] text-[#1D0B3B]/60 mt-1">
            Title shown under the circle icon on the homepage.
          </p>
        </div>
      </div>

      {/* Image-Only Banners (No Buttons) */}
      <div className="pt-4 border-t border-[#E0D7FE] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#1D0B3B]">
              Section Banners ({meta.banners.length})
            </h4>
            <p className="text-[11px] text-[#1D0B3B]/60">
              Pure image banners only (no buttons). Add as many as you like.
            </p>
          </div>

          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D0B3B] text-white text-xs font-semibold hover:bg-[#3B1785] cursor-pointer">
            <ImagePlus className="w-3.5 h-3.5" />
            <span>{uploading === 'banner' ? 'Uploading…' : 'Add Banner'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploading !== null}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setPendingCrop({ file, kind: 'banner' });
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {meta.banners.length === 0 ? (
          <div className="rounded-xl bg-[#F8F5FF] border border-dashed border-[#C6B8FF] py-6 text-center text-xs text-[#1D0B3B]/60">
            No banners added yet. Click <strong>Add Banner</strong> to upload one.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {meta.banners.map((bannerUrl, idx) => (
              <div
                key={`${bannerUrl}-${idx}`}
                className="relative rounded-xl overflow-hidden border border-[#E0D7FE] bg-[#F8F5FF] group"
              >
                <SafeImage
                  src={bannerUrl}
                  alt={`Banner ${idx + 1}`}
                  className="w-full h-32 sm:h-36 object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveBanner(idx)}
                  aria-label={`Remove banner ${idx + 1}`}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-[#DC2626] text-white hover:bg-[#B91C1C] shadow cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {pendingCrop && (
        <ImageCropModal
          file={pendingCrop.file}
          defaultRatio={pendingCrop.kind === 'icon' ? 1 : 16 / 9}
          title={
            pendingCrop.kind === 'icon'
              ? 'Crop Shortcut Icon'
              : 'Crop & Adjust Banner Ratio'
          }
          onCancel={() => setPendingCrop(null)}
          onConfirm={handleConfirmCrop}
          onUseOriginal={() => {
            const { file, kind } = pendingCrop;
            setPendingCrop(null);
            if (kind === 'icon') {
              void handleUploadIcon(file);
            } else {
              void handleUploadBanner(file);
            }
          }}
        />
      )}
    </form>
  );
}
