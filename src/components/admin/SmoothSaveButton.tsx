import type { ReactNode } from 'react';

export function SmoothCheckIcon({ className = 'w-4 h-4 shrink-0' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="animate-smooth-check-circle"
      />
      <path
        d="M7.5 12.2L10.6 15.3L16.8 9"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-smooth-check-path"
      />
    </svg>
  );
}

interface SmoothSaveButtonProps {
  saved: boolean;
  label: string;
  savedLabel?: string;
  icon?: ReactNode;
  className?: string;
  disabled?: boolean;
}

export function SmoothSaveButton({
  saved,
  label,
  savedLabel = 'Saved',
  icon,
  className = '',
  disabled = false,
}: SmoothSaveButtonProps) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 text-white text-xs font-semibold transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
        saved
          ? 'bg-[#15803D] shadow-sm shadow-[#15803D]/25'
          : 'bg-[#1D0B3B] hover:bg-[#3B1785]'
      } ${className}`}
    >
      {saved ? (
        <span className="inline-flex items-center gap-1.5 animate-smooth-label-in">
          <SmoothCheckIcon />
          <span>{savedLabel}</span>
        </span>
      ) : (
        <>
          {icon}
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
