import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';

interface AddToCartButtonProps {
  onClick: () => void;
  disabled?: boolean;
  className: string;
  addedClassName?: string;
  addedLabel?: string;
  children: ReactNode;
  ariaLabel?: string;
}

const STAR_PARTICLES: Array<{
  left: string;
  top: string;
  sx: string;
  sy: string;
  sr: string;
  size: number;
  color: string;
  delay: string;
}> = [
  { left: '16%', top: '20%', sx: '-22px', sy: '-32px', sr: '-70deg', size: 12, color: '#F59E0B', delay: '0ms' },
  { left: '34%', top: '12%', sx: '-10px', sy: '-40px', sr: '55deg', size: 10, color: '#7B5CFA', delay: '40ms' },
  { left: '52%', top: '8%', sx: '6px', sy: '-44px', sr: '-45deg', size: 14, color: '#FBBF24', delay: '20ms' },
  { left: '70%', top: '14%', sx: '16px', sy: '-38px', sr: '80deg', size: 11, color: '#A78BFA', delay: '60ms' },
  { left: '84%', top: '24%', sx: '24px', sy: '-28px', sr: '65deg', size: 12, color: '#F59E0B', delay: '30ms' },
  { left: '12%', top: '76%', sx: '-24px', sy: '18px', sr: '-60deg', size: 9, color: '#C4B5FD', delay: '50ms' },
  { left: '88%', top: '72%', sx: '22px', sy: '18px', sr: '75deg', size: 9, color: '#FCD34D', delay: '70ms' },
  { left: '50%', top: '82%', sx: '0px', sy: '-36px', sr: '95deg', size: 10, color: '#34D399', delay: '90ms' },
];

export function AddToCartButton({
  onClick,
  disabled = false,
  className,
  addedClassName = '!bg-[#166534] !text-white hover:!bg-[#15803D]',
  addedLabel = 'Added',
  children,
  ariaLabel,
}: AddToCartButtonProps) {
  const [added, setAdded] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleClick = () => {
    if (disabled) return;
    onClick();
    setAdded(true);
    setBurstKey((prev) => prev + 1);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setAdded(false);
      timerRef.current = null;
    }, 1550);
  };

  return (
    <button
      key={burstKey > 0 ? `atc-${burstKey}` : 'atc-idle'}
      type="button"
      disabled={disabled}
      onClick={handleClick}
      aria-label={ariaLabel}
      className={`relative overflow-visible transition-colors duration-300 ${className} ${
        added ? addedClassName : ''
      } ${burstKey > 0 ? 'animate-cart-btn-pop' : ''}`}
    >
      {burstKey > 0 && !disabled && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-visible z-20"
        >
          {STAR_PARTICLES.map((p, idx) => {
            const style = {
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              color: p.color,
              animationDelay: p.delay,
              '--sx': p.sx,
              '--sy': p.sy,
              '--sr': p.sr,
            } as CSSProperties;
            return (
              <svg
                key={`${burstKey}-${idx}`}
                viewBox="0 0 24 24"
                fill="currentColor"
                className="absolute animate-cart-star drop-shadow-[0_1px_3px_rgba(29,11,59,0.2)]"
                style={style}
              >
                <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2z" />
              </svg>
            );
          })}
        </span>
      )}

      {added && !disabled ? (
        <span className="inline-flex items-center justify-center gap-1.5 animate-cart-tick-in">
          <Check className="w-3.5 h-3.5 shrink-0 stroke-[3]" />
          <span>{addedLabel}</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}
