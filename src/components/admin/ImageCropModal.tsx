import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Crop, X, ZoomIn, ZoomOut } from 'lucide-react';

export interface AspectRatioOption {
  label: string;
  value: number; // width / height
}

export const BANNER_RATIO_PRESETS: AspectRatioOption[] = [
  { label: '16:9 Wide', value: 16 / 9 },
  { label: '3:1 Banner', value: 3 / 1 },
  { label: '21:9 Ultra', value: 21 / 9 },
  { label: '4:3 Standard', value: 4 / 3 },
  { label: '1:1 Square', value: 1 },
];

interface ImageCropModalProps {
  file: File;
  defaultRatio?: number;
  title?: string;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
  onUseOriginal?: () => void;
}

export function ImageCropModal({
  file,
  defaultRatio = 16 / 9,
  title = 'Crop & Adjust Banner',
  onCancel,
  onConfirm,
  onUseOriginal,
}: ImageCropModalProps) {
  const [imageUrl, setImageUrl] = useState<string>('');
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [ratio, setRatio] = useState<number>(defaultRatio);
  const [originalRatio, setOriginalRatio] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Reset pan when aspect ratio changes so image stays nicely centered
  useEffect(() => {
    setOffset({ x: 0, y: 0 });
    setZoom(1);
  }, [ratio]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset({
      x: dragStartRef.current.ox + dx,
      y: dragStartRef.current.oy + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleApplyCrop = async () => {
    const img = imgRef.current;
    const frame = frameRef.current;
    if (!img || !frame || !naturalSize) return;
    setIsExporting(true);

    try {
      const frameRect = frame.getBoundingClientRect();
      const fw = Math.max(1, frameRect.width);
      const fh = Math.max(1, frameRect.height);

      // Pixel-accurate mapping using actual rendered image rect vs frame rect
      const imgRect = img.getBoundingClientRect();
      const scaleX = naturalSize.w / Math.max(1, imgRect.width);
      const scaleY = naturalSize.h / Math.max(1, imgRect.height);

      const sx = Math.max(0, Math.min(naturalSize.w, (frameRect.left - imgRect.left) * scaleX));
      const sy = Math.max(0, Math.min(naturalSize.h, (frameRect.top - imgRect.top) * scaleY));
      const sw = Math.max(1, Math.min(naturalSize.w - sx, fw * scaleX));
      const sh = Math.max(1, Math.min(naturalSize.h - sy, fh * scaleY));

      const outWidth = Math.min(1800, Math.max(600, Math.round(sw)));
      const outHeight = Math.max(1, Math.round(outWidth / ratio));

      const canvas = document.createElement('canvas');
      canvas.width = outWidth;
      canvas.height = outHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        onConfirm(file);
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outWidth, outHeight);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outWidth, outHeight);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.9)
      );
      if (!blob) {
        onConfirm(file);
        return;
      }
      const cleanName = file.name.replace(/\.[^.]+$/, '') || 'banner';
      const croppedFile = new File([blob], `${cleanName}-cropped.jpg`, {
        type: 'image/jpeg',
      });
      onConfirm(croppedFile);
    } finally {
      setIsExporting(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
    >
      <div
        onClick={onCancel}
        aria-hidden="true"
        className="absolute inset-0 bg-[#1D0B3B]/70 backdrop-blur-sm"
      />

      <div className="relative z-10 w-full max-w-2xl rounded-2xl bg-white border border-[#DFD6FE] shadow-2xl p-5 sm:p-6 space-y-4 animate-fade-slide-up max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 text-[#7B5CFA]" />
            <h3 className="font-serif text-xl font-bold text-[#1D0B3B]">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel crop"
            className="w-8 h-8 rounded-full bg-[#F6F3FF] text-[#1D0B3B] flex items-center justify-center hover:bg-[#1D0B3B] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Aspect Ratio Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-[#1D0B3B]/65 mr-1">
            Ratio:
          </span>
          {originalRatio !== null && (
            <button
              type="button"
              onClick={() => setRatio(originalRatio)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                Math.abs(ratio - originalRatio) < 0.02
                  ? 'bg-[#3B1785] border-[#3B1785] text-white'
                  : 'bg-[#F8F5FF] border-[#C6B8FF] text-[#1D0B3B] hover:border-[#3B1785]'
              }`}
            >
              Original
            </button>
          )}
          {BANNER_RATIO_PRESETS.map((preset) => {
            const isOriginal =
              originalRatio !== null && Math.abs(originalRatio - preset.value) < 0.02;
            const active = !isOriginal && Math.abs(ratio - preset.value) < 0.02;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setRatio(preset.value)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#3B1785] border-[#3B1785] text-white'
                    : 'bg-[#F8F5FF] border-[#C6B8FF] text-[#1D0B3B] hover:border-[#3B1785]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Interactive Drag-to-Pan Crop Frame */}
        <div className="w-full rounded-xl bg-[#110824] p-3 flex items-center justify-center overflow-hidden">
          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ aspectRatio: String(ratio) }}
            className={`relative w-full max-h-[340px] overflow-hidden rounded-lg border-2 border-white/80 bg-[#1D0B3B] select-none touch-none ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {imageUrl && (
              <img
                ref={imgRef}
                src={imageUrl}
                alt="Crop preview"
                draggable={false}
                onLoad={(e) => {
                  const target = e.currentTarget;
                  const nw = target.naturalWidth;
                  const nh = target.naturalHeight;
                  setNaturalSize({ w: nw, h: nh });
                  if (nw > 0 && nh > 0) {
                    const natRatio = nw / nh;
                    setOriginalRatio(natRatio);
                    setRatio(natRatio);
                    setOffset({ x: 0, y: 0 });
                    setZoom(1);
                  }
                }}
                style={{
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) scale(${zoom})`,
                }}
                className="absolute top-1/2 left-1/2 w-full h-full object-contain pointer-events-none"
              />
            )}

            {/* Rule-of-thirds subtle grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
            >
              <div className="border-r border-b border-white/25" />
              <div className="border-r border-b border-white/25" />
              <div className="border-b border-white/25" />
              <div className="border-r border-b border-white/25" />
              <div className="border-r border-b border-white/25" />
              <div className="border-b border-white/25" />
              <div className="border-r border-white/25" />
              <div className="border-r border-white/25" />
              <div />
            </div>
          </div>
        </div>

        {/* Zoom Slider */}
        <div className="flex items-center gap-3">
          <ZoomOut className="w-4 h-4 text-[#7B5CFA] shrink-0" />
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom level"
            className="flex-1 accent-[#3B1785] cursor-pointer"
          />
          <ZoomIn className="w-4 h-4 text-[#7B5CFA] shrink-0" />
          <span className="text-xs font-bold text-[#1D0B3B] tabular-nums w-10 text-right">
            {zoom.toFixed(1)}×
          </span>
        </div>

        <p className="text-[11px] text-[#1D0B3B]/60">
          Drag the image to position it, pick an aspect ratio, and zoom to crop perfectly.
        </p>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {onUseOriginal ? (
            <button
              type="button"
              onClick={onUseOriginal}
              className="px-4 py-2 rounded-xl border border-[#C6B8FF] text-xs font-semibold text-[#1D0B3B] hover:bg-[#F6F3FF] cursor-pointer"
            >
              Upload Without Crop
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-xl border border-[#C6B8FF] text-xs font-semibold text-[#1D0B3B] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isExporting || !naturalSize}
              onClick={() => void handleApplyCrop()}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
            >
              <Crop className="w-3.5 h-3.5" />
              <span>{isExporting ? 'Cropping…' : 'Crop & Upload'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
