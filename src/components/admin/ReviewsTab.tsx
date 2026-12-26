import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BadgeCheck,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { uploadStoreImage } from '../../lib/supabase';
import {
  formatDefaultReviewDate,
  parseReviewsFromOffers,
  REVIEW_OFFER_PREFIX,
  reviewToStoreOffer,
  type CustomerReview,
} from '../../utils/reviews';
import { SafeImage } from '../SafeImage';
import { SmoothCheckIcon, SmoothSaveButton } from './SmoothSaveButton';

const STAR_COLOR = '#F59E0B';
const VERIFIED_BLUE = '#2563EB';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'C';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function ReviewsTab() {
  const { offers, saveOffer, deleteOffer } = useStore();
  const reviews = parseReviewsFromOffers(offers);

  const [editor, setEditor] = useState<CustomerReview | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const openNewReview = () => {
    setError('');
    setEditor({
      id: `${REVIEW_OFFER_PREFIX}${Date.now().toString(36)}`,
      authorName: '',
      verifiedBuyer: true,
      dateText: formatDefaultReviewDate(),
      rating: 5,
      text: '',
      images: [],
      visible: true,
      createdAt: new Date().toISOString(),
    });
  };

  const openEditReview = (review: CustomerReview) => {
    setError('');
    setEditor({ ...review, images: [...review.images] });
  };

  const handleUploadImages = async (files: FileList | null) => {
    if (!files || files.length === 0 || !editor) return;
    setUploading(true);
    setError('');
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const { url } = await uploadStoreImage(file, 'homepage');
        uploadedUrls.push(url);
      }
      setEditor((prev) =>
        prev ? { ...prev, images: [...prev.images, ...uploadedUrls] } : prev
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not upload review image.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = (index: number) => {
    setEditor((prev) =>
      prev
        ? { ...prev, images: prev.images.filter((_, idx) => idx !== index) }
        : prev
    );
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    if (!editor.authorName.trim()) {
      setError('Please enter a reviewer name.');
      return;
    }
    if (!editor.text.trim()) {
      setError('Please enter the review message.');
      return;
    }
    setError('');

    try {
      await saveOffer(reviewToStoreOffer(editor));
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : 'Could not save review.'
      );
      return;
    }

    setJustSaved(true);
    setToast(`Review by "${editor.authorName.trim()}" saved and live!`);
    window.setTimeout(() => {
      setJustSaved(false);
      setEditor(null);
    }, 950);
    window.setTimeout(() => setToast(''), 3200);
  };

  const handleToggleVisible = async (review: CustomerReview) => {
    try {
      await saveOffer(
        reviewToStoreOffer({ ...review, visible: !review.visible })
      );
      setToast(
        review.visible
          ? `Review by "${review.authorName}" hidden.`
          : `Review by "${review.authorName}" shown on store.`
      );
      window.setTimeout(() => setToast(''), 2800);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not update review visibility.'
      );
    }
  };

  const handleDeleteReview = async (review: CustomerReview) => {
    try {
      await deleteOffer(review.id);
      setToast(`Review by "${review.authorName}" deleted.`);
      window.setTimeout(() => setToast(''), 2800);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not delete review.'
      );
    }
  };

  return (
    <div className="space-y-5 animate-tab-blur-slide">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#1D0B3B]">
            Customer Reviews
          </h2>
          <p className="text-sm text-[#1D0B3B]/65 mt-0.5">
            Create custom 5-star reviews with name, Verified Buyer badge, custom
            date, and photos. They auto-slide at the bottom of every section.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewReview}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D0B3B] text-white text-xs font-bold hover:bg-[#3B1785] transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Review</span>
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

      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#C6B8FF] bg-white p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-[#F59E0B] flex items-center justify-center mx-auto">
            <Star className="w-6 h-6 fill-[#F59E0B]" />
          </div>
          <p className="font-serif text-xl font-bold text-[#1D0B3B]">
            No Reviews Yet
          </p>
          <p className="text-xs text-[#1D0B3B]/60 max-w-sm mx-auto">
            Click <strong>Add Review</strong> to create your first custom customer
            review with photo, rating, and date.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((review) => (
            <article
              key={review.id}
              className={`rounded-2xl bg-white border p-5 flex flex-col justify-between gap-4 transition-all ${
                review.visible
                  ? 'border-[#E5E7EB] shadow-[0_2px_10px_rgba(15,23,42,0.04)]'
                  : 'border-dashed border-[#CBD5E1] opacity-65'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitials(review.authorName)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-bold text-[#0F172A] truncate">
                        {review.authorName}
                      </h3>
                      <div className="mt-1 flex items-center flex-wrap gap-1.5 text-xs">
                        {review.verifiedBuyer && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                            <BadgeCheck
                              className="w-3.5 h-3.5 shrink-0"
                              style={{ color: VERIFIED_BLUE }}
                            />
                            <span>Verified Buyer</span>
                          </span>
                        )}
                        {review.dateText && (
                          <span className="text-[11px] font-medium text-[#64748B]">
                            {review.dateText}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      review.visible
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {review.visible ? 'Live' : 'Hidden'}
                  </span>
                </div>

                {/* Yellow Star Rating */}
                <div className="mt-3 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((starNum) => (
                    <Star
                      key={starNum}
                      className="w-4 h-4"
                      style={{
                        color: starNum <= review.rating ? STAR_COLOR : '#E2E8F0',
                        fill: starNum <= review.rating ? STAR_COLOR : '#E2E8F0',
                      }}
                    />
                  ))}
                  <span className="ml-1.5 text-[11px] font-semibold text-[#475569] tabular-nums">
                    {review.rating}.0
                  </span>
                </div>

                {/* Review Text */}
                <p className="mt-3 text-xs leading-relaxed text-[#334155] line-clamp-3">
                  {review.text}
                </p>

                {/* Review Images */}
                {review.images.length > 0 && (
                  <div className="mt-3.5 flex items-center gap-2 flex-wrap">
                    {review.images.slice(0, 4).map((imgUrl, idx) => (
                      <div
                        key={`${review.id}-img-${idx}`}
                        className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-[#E6E2DC]"
                      >
                        <SafeImage
                          src={imgUrl}
                          alt={`Review photo ${idx + 1} by ${review.authorName}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                    {review.images.length > 4 && (
                      <span className="text-[11px] font-semibold text-[#5C534A]">
                        +{review.images.length - 4} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Action Controls */}
              <div className="pt-3 border-t border-[#E6E2DC] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggleVisible(review)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E0D7FE] text-[11px] font-semibold text-[#1D0B3B] hover:border-[#7B5CFA] transition-colors cursor-pointer"
                >
                  {review.visible ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Show</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditReview(review)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E0D7FE] text-[11px] font-semibold text-[#1D0B3B] hover:border-[#7B5CFA] transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteReview(review)}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                    aria-label={`Delete review by ${review.authorName}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Review Modal */}
      {editor &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-[#E0D7FE] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#EFEAFC]">
                <div>
                  <h3 className="font-serif text-xl font-bold text-[#1D0B3B]">
                    {reviews.some((r) => r.id === editor.id)
                      ? 'Edit Review'
                      : 'Create Custom Review'}
                  </h3>
                  <p className="text-xs text-[#1D0B3B]/60">
                    Customize name, badge, date, star rating, text, and photos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditor(null)}
                  className="w-9 h-9 rounded-full bg-[#F6F3FF] text-[#1D0B3B] flex items-center justify-center hover:bg-[#E0D7FE] transition-colors cursor-pointer"
                  aria-label="Close review editor"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveReview} className="mt-4 space-y-4">
                {error && (
                  <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                    {error}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#1D0B3B] mb-1">
                      Reviewer Name
                    </label>
                    <input
                      type="text"
                      value={editor.authorName}
                      onChange={(e) =>
                        setEditor((prev) =>
                          prev ? { ...prev, authorName: e.target.value } : prev
                        )
                      }
                      placeholder="e.g. Kavya"
                      className="w-full rounded-xl border border-[#E0D7FE] bg-[#FBF9FF] px-3.5 py-2.5 text-sm text-[#1D0B3B] focus:outline-none focus:border-[#7B5CFA]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1D0B3B] mb-1">
                      Custom Date
                    </label>
                    <input
                      type="text"
                      value={editor.dateText}
                      onChange={(e) =>
                        setEditor((prev) =>
                          prev ? { ...prev, dateText: e.target.value } : prev
                        )
                      }
                      placeholder="e.g. 24/04/25"
                      className="w-full rounded-xl border border-[#E0D7FE] bg-[#FBF9FF] px-3.5 py-2.5 text-sm text-[#1D0B3B] focus:outline-none focus:border-[#7B5CFA]"
                    />
                  </div>
                </div>

                {/* Star Rating + Verified Buyer + Visibility */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-center">
                  <div>
                    <label className="block text-xs font-bold text-[#1D0B3B] mb-1.5">
                      Star Rating ({editor.rating} / 5)
                    </label>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((starNum) => (
                        <button
                          key={starNum}
                          type="button"
                          onClick={() =>
                            setEditor((prev) =>
                              prev ? { ...prev, rating: starNum } : prev
                            )
                          }
                          aria-label={`Set ${starNum} star rating`}
                          className="p-1 rounded-lg hover:bg-[#F6F3FF] transition-transform hover:scale-110 cursor-pointer"
                        >
                          <Star
                            className="w-7 h-7"
                            style={{
                              color:
                                starNum <= editor.rating
                                  ? STAR_COLOR
                                  : '#E2E8F0',
                              fill:
                                starNum <= editor.rating
                                  ? STAR_COLOR
                                  : '#E2E8F0',
                            }}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-2 sm:pt-5">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D0B3B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editor.verifiedBuyer}
                        onChange={(e) =>
                          setEditor((prev) =>
                            prev
                              ? { ...prev, verifiedBuyer: e.target.checked }
                              : prev
                          )
                        }
                        className="w-4 h-4 accent-[#2563EB] rounded"
                      />
                      <span>Verified Buyer badge</span>
                    </label>

                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D0B3B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editor.visible}
                        onChange={(e) =>
                          setEditor((prev) =>
                            prev ? { ...prev, visible: e.target.checked } : prev
                          )
                        }
                        className="w-4 h-4 accent-[#15803D] rounded"
                      />
                      <span>Show on store</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1D0B3B] mb-1">
                    Full Review Text
                  </label>
                  <textarea
                    rows={4}
                    value={editor.text}
                    onChange={(e) =>
                      setEditor((prev) =>
                        prev ? { ...prev, text: e.target.value } : prev
                      )
                    }
                    placeholder="Very pleased with my purchase. The quality is good, looks elegant..."
                    className="w-full rounded-xl border border-[#E0D7FE] bg-[#FBF9FF] px-3.5 py-2.5 text-sm text-[#1D0B3B] focus:outline-none focus:border-[#7B5CFA] resize-y"
                  />
                </div>

                {/* Upload Review Images */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="text-xs font-bold text-[#1D0B3B]">
                      Review Photos ({editor.images.length})
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F6F3FF] border border-[#C6B8FF] text-xs font-semibold text-[#1D0B3B] hover:bg-[#EFEAFC] transition-colors cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{uploading ? 'Uploading…' : 'Upload Photos'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        disabled={uploading}
                        onChange={(e) => {
                          void handleUploadImages(e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {editor.images.length > 0 && (
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {editor.images.map((imgUrl, idx) => (
                        <div
                          key={`editor-img-${idx}`}
                          className="relative w-20 h-20 rounded-xl overflow-hidden border border-[#E0D7FE] bg-[#F6F3FF]"
                        >
                          <SafeImage
                            src={imgUrl}
                            alt={`Review upload ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            aria-label={`Remove photo ${idx + 1}`}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-600 transition-colors cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Live Preview */}
                <div className="pt-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D0B3B]/50 mb-2">
                    Live Card Preview
                  </p>
                  <div className="rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 max-w-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-xs font-bold flex items-center justify-center shrink-0">
                          {getInitials(editor.authorName.trim() || 'Kavya')}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[15px] font-bold text-[#0F172A] truncate">
                            {editor.authorName.trim() || 'Kavya'}
                          </p>
                          {editor.verifiedBuyer && (
                            <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                              <BadgeCheck
                                className="w-3.5 h-3.5"
                                style={{ color: VERIFIED_BLUE }}
                              />
                              <span>Verified Buyer</span>
                            </span>
                          )}
                        </div>
                      </div>
                      {editor.dateText && (
                        <span className="text-[11px] font-medium text-[#64748B] whitespace-nowrap pt-0.5">
                          {editor.dateText}
                        </span>
                      )}
                    </div>
                    <div className="mt-3 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((starNum) => (
                        <Star
                          key={starNum}
                          className="w-4 h-4"
                          style={{
                            color:
                              starNum <= editor.rating ? STAR_COLOR : '#E2E8F0',
                            fill:
                              starNum <= editor.rating
                                ? STAR_COLOR
                                : '#E2E8F0',
                          }}
                        />
                      ))}
                      <span className="ml-1.5 text-[11px] font-semibold text-[#475569] tabular-nums">
                        {editor.rating}.0
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#334155] line-clamp-3">
                      {editor.text.trim() ||
                        'Very pleased with my purchase. The quality is good, looks elegant, and adds a beautiful character to my home.'}
                    </p>
                    {editor.images.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-[#F1F5F9] flex items-center gap-2">
                        {editor.images.slice(0, 3).map((url, idx) => (
                          <div
                            key={`preview-img-${idx}`}
                            className="w-16 h-16 rounded-xl overflow-hidden bg-[#F8FAFC] border border-[#E2E8F0]"
                          >
                            <SafeImage
                              src={url}
                              alt={`Preview ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EFEAFC]">
                  <button
                    type="button"
                    onClick={() => setEditor(null)}
                    className="px-4 py-2.5 rounded-xl border border-[#E0D7FE] text-xs font-semibold text-[#1D0B3B] hover:bg-[#F6F3FF] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <SmoothSaveButton
                    label="Save Review"
                    savedLabel="Saved!"
                    saved={justSaved}
                    disabled={uploading}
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
