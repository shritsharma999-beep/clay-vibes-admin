import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';

interface LikeButtonProps {
  isLiked: boolean;
  onToggle: () => void;
  ariaLabel: string;
  sizeClass?: string;
  iconClass?: string;
  idleClass?: string;
}

export function LikeButton({
  isLiked,
  onToggle,
  ariaLabel,
  sizeClass = 'w-9 h-9',
  iconClass = 'w-4 h-4',
  idleClass = 'bg-white/95 text-[#1D0B3B] border-[#E0D7FE] hover:text-[#DC2626] hover:border-[#FCA5A5]',
}: LikeButtonProps) {
  const [popKey, setPopKey] = useState(0);

  useEffect(() => {
    if (popKey === 0) return;
    const timer = window.setTimeout(() => setPopKey(0), 820);
    return () => window.clearTimeout(timer);
  }, [popKey]);

  const handleClick = () => {
    if (!isLiked) {
      setPopKey((k) => k + 1);
    }
    onToggle();
  };

  return (
    <span className="relative inline-flex items-center justify-center">
      {popKey > 0 && (
        <span
          key={popKey}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
        >
          <span className="absolute inset-0 rounded-full border-2 border-[#EF4444] animate-like-ring" />
          <Heart className="absolute top-0 left-1/2 w-5 h-5 fill-[#EF4444] text-[#EF4444] drop-shadow-[0_4px_10px_rgba(239,68,68,0.45)] animate-like-float-up" />
          <Heart className="absolute top-0.5 left-1/2 w-3 h-3 fill-[#F43F5E] text-[#F43F5E] animate-like-burst-left" />
          <Heart className="absolute top-0.5 left-1/2 w-2.5 h-2.5 fill-[#DC2626] text-[#DC2626] animate-like-burst-right" />
        </span>
      )}

      <button
        type="button"
        onClick={handleClick}
        aria-label={ariaLabel}
        aria-pressed={isLiked}
        className={`${sizeClass} relative z-10 rounded-full backdrop-blur-sm border flex items-center justify-center transition-all duration-200 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#EF4444] ${
          isLiked
            ? 'bg-[#FEE2E2] text-[#DC2626] border-[#F87171] shadow-[0_6px_16px_-6px_rgba(220,38,38,0.45)]'
            : idleClass
        } ${popKey > 0 ? 'animate-like-pop' : ''}`}
      >
        <Heart
          className={`${iconClass} transition-transform duration-200 ${
            isLiked ? 'fill-[#EF4444] text-[#EF4444] scale-110' : ''
          }`}
        />
      </button>
    </span>
  );
}
