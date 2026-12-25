import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface QuantityStepperProps {
  quantity: number;
  maxQuantity: number;
  onDecrease: () => void;
  onIncrease: () => void;
  size?: 'sm' | 'md' | 'lg';
  testId?: string;
  decreaseLabel?: string;
  increaseLabel?: string;
}

export function QuantityStepper({
  quantity,
  maxQuantity,
  onDecrease,
  onIncrease,
  size = 'md',
  testId,
  decreaseLabel = 'Decrease quantity',
  increaseLabel = 'Increase quantity',
}: QuantityStepperProps) {
  const [shakeKey, setShakeKey] = useState(0);
  const [limitHit, setLimitHit] = useState(false);

  const safeMax = Math.max(0, maxQuantity);
  const atLimit = quantity >= safeMax;

  useEffect(() => {
    if (!limitHit) return;
    const timer = window.setTimeout(() => setLimitHit(false), 1200);
    return () => window.clearTimeout(timer);
  }, [limitHit, shakeKey]);

  const handleIncreaseClick = () => {
    if (safeMax <= 0 || quantity >= safeMax) {
      setShakeKey((k) => k + 1);
      setLimitHit(true);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(60);
        } catch {
          // Ignore vibration errors on unsupported devices
        }
      }
      return;
    }
    onIncrease();
  };

  const buttonSize =
    size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-9 h-9' : 'w-8 h-8';
  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';
  const valueClass =
    size === 'sm'
      ? 'w-6 text-center text-xs font-bold tabular-nums'
      : size === 'lg'
        ? 'w-9 text-center text-sm font-bold tabular-nums'
        : 'w-8 text-center text-sm font-bold tabular-nums';
  const wrapperPad = size === 'sm' ? 'px-1 py-0.5' : 'px-2 py-1';
  const baseWrapperBg = size === 'sm' ? 'bg-white' : 'bg-[#F6F3FF]';

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <div
        key={shakeKey}
        className={`inline-flex items-center rounded-full border transition-colors duration-200 ${wrapperPad} ${
          limitHit
            ? 'border-[#EF4444] bg-[#FEE2E2] text-[#DC2626] animate-stock-shake shadow-[0_0_0_2px_rgba(239,68,68,0.18)]'
            : `border-[#C6B8FF] ${baseWrapperBg} text-[#1D0B3B]`
        }`}
      >
        <button
          type="button"
          onClick={onDecrease}
          aria-label={decreaseLabel}
          className={`${buttonSize} rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            limitHit ? 'hover:bg-[#FECACA]' : 'hover:bg-white'
          }`}
        >
          <Minus className={iconSize} />
        </button>
        <span data-testid={testId} className={valueClass}>
          {quantity}
        </span>
        <button
          type="button"
          onClick={handleIncreaseClick}
          aria-label={increaseLabel}
          aria-disabled={atLimit}
          title={
            atLimit
              ? safeMax === 0
                ? 'Out of stock'
                : `Maximum ${safeMax} available`
              : undefined
          }
          className={`${buttonSize} rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            limitHit
              ? 'text-[#DC2626] hover:bg-[#FECACA]'
              : atLimit
                ? 'text-[#DC2626]/70 hover:bg-[#FEE2E2]'
                : 'hover:bg-white'
          }`}
        >
          <Plus className={iconSize} />
        </button>
      </div>
      {limitHit && (
        <span
          role="status"
          aria-live="polite"
          className="text-[10px] font-bold text-[#DC2626] leading-none"
        >
          {safeMax === 0 ? 'Out of stock' : `Max ${safeMax} available`}
        </span>
      )}
    </div>
  );
}
