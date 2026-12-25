import { useEffect, useRef } from 'react';
import { Search, UserRound } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildRouteHash, type PageRoute } from '../utils/router';

function ChristmasSeparatorIcon({ variant }: { variant: number }) {
  const colors = ['text-[#FDE047]', 'text-[#FCA5A5]', 'text-[#86EFAC]', 'text-white/90'];
  const cls = `w-3.5 h-3.5 shrink-0 ${colors[variant % colors.length]}`;
  switch (variant % 4) {
    case 0:
      // Tiny Gift Box
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true">
          <rect x="3" y="8" width="18" height="4" rx="1" />
          <path d="M12 8v13" />
          <path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" />
          <path d="M7.5 8a2.5 2.5 0 0 1 0-5c1.8 0 3.5 2 4.5 5 1-3 2.7-5 4.5-5a2.5 2.5 0 0 1 0 5" />
        </svg>
      );
    case 1:
      // Snowflake
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true">
          <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1" />
        </svg>
      );
    case 2:
      // Christmas Tree
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true">
          <path d="M12 3l4.5 6H14l4 6h-3.5l4.5 5H5l4.5-5H6l4-6H7.5L12 3z" />
          <path d="M12 20v2" />
        </svg>
      );
    default:
      // Sparkle Star
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={cls} aria-hidden="true">
          <path d="M12 2l2.3 6.2L20.5 10l-6.2 2.3L12 18.5l-2.3-6.2L3.5 10l6.2-1.8L12 2z" />
        </svg>
      );
  }
}

function SantaSleighGraphic() {
  return (
    <svg
      viewBox="0 0 92 28"
      className="w-[74px] sm:w-[88px] h-[24px] sm:h-[27px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
      aria-hidden="true"
    >
      {/* Sleigh runners */}
      <path d="M4 24h26c4 0 6-2 6-5" fill="none" stroke="#FBBF24" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M10 20v4M26 20v4" stroke="#FBBF24" strokeWidth="1.5" strokeLinecap="round" />
      {/* Sleigh body */}
      <path d="M7 13h22l3 4c1 2 0 4-2.5 4H9.5C7 21 6 19 7 13z" fill="#DC2626" stroke="#FDE047" strokeWidth="0.9" />
      {/* Sack of gifts */}
      <circle cx="11.5" cy="11.5" r="4" fill="#92400E" />
      <rect x="8.5" y="7.5" width="3.5" height="3.5" rx="0.5" fill="#FBBF24" />
      <rect x="12.5" y="7" width="3.5" height="3.5" rx="0.5" fill="#22C55E" />
      {/* Santa */}
      <circle cx="20.5" cy="10" r="3" fill="#FDE68A" />
      <path d="M18 11c1.2 1.8 3.8 1.8 5 0 0 2.5-1.2 4-2.5 4s-2.5-1.5-2.5-4z" fill="#FFFFFF" />
      <path d="M17.5 8.5c0-3 2.5-4.5 5-4 1.5.3 2.5 1.5 2.5 2.5h-7.5z" fill="#DC2626" />
      <circle cx="25.2" cy="7.2" r="1.2" fill="#FFFFFF" />
      {/* Reins */}
      <path d="M29 15c10 2 22 1 32-1" fill="none" stroke="#FDE047" strokeWidth="1" strokeDasharray="2 1" />
      {/* Reindeer 1 */}
      <g transform="translate(50, 7)">
        <ellipse cx="7" cy="11" rx="6" ry="3.2" fill="#B45309" />
        <path d="M11 9.5l3-4M14 5.5l2 0.8" stroke="#92400E" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M14.2 5l0.6-3M14.8 3.2l1.8-1M14.6 3.6l-1.4-1.2" stroke="#FDE68A" strokeWidth="0.9" strokeLinecap="round" />
        <circle cx="16.5" cy="6.2" r="1.1" fill="#EF4444" />
        <path d="M3 13.5l-2 4M6 14l-1 4M10 13.8l1 4M12 13l2 3.5" stroke="#92400E" strokeWidth="1.2" strokeLinecap="round" />
      </g>
      {/* Reindeer 2 (lead) */}
      <g transform="translate(70, 5)">
        <ellipse cx="7" cy="11" rx="6" ry="3.2" fill="#D97706" />
        <path d="M11 9.5l3-4M14 5.5l2 0.8" stroke="#92400E" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M14.2 5l0.6-3M14.8 3.2l1.8-1M14.6 3.6l-1.4-1.2" stroke="#FDE68A" strokeWidth="0.9" strokeLinecap="round" />
        <circle cx="16.6" cy="6.2" r="1.4" fill="#EF4444" />
        <path d="M3 13.5l-2 4M6 14l-1 4M10 13.8l1 4M12 13l2 3.5" stroke="#92400E" strokeWidth="1.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

const GIFT_PALETTES = [
  { color: '#EF4444', ribbon: '#FDE047' },
  { color: '#22C55E', ribbon: '#FFFFFF' },
  { color: '#F59E0B', ribbon: '#DC2626' },
  { color: '#EC4899', ribbon: '#FDE047' },
  { color: '#38BDF8', ribbon: '#FFFFFF' },
  { color: '#A855F7', ribbon: '#FDE047' },
];

interface ActiveGift {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  age: number;
  life: number;
}

function SantaSleighLayer() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const santaRef = useRef<HTMLDivElement | null>(null);
  const giftRefs = useRef<Array<SVGSVGElement | null>>([]);

  useEffect(() => {
    const container = containerRef.current;
    const santaEl = santaRef.current;
    if (!container || !santaEl) return;

    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      santaEl.style.opacity = '1';
      santaEl.style.transform = 'translate3d(16px, 2px, 0)';
      return;
    }

    const pool: ActiveGift[] = GIFT_PALETTES.map(() => ({
      active: false,
      x: -50,
      y: -50,
      vx: 0,
      vy: 0,
      rot: 0,
      vrot: 0,
      age: 0,
      life: 1600,
    }));

    const SLEIGH_WIDTH = 90;
    const PAUSE_MS = 750;
    let rafId = 0;
    let lastTime = performance.now();
    let x = -SLEIGH_WIDTH - 10;
    let elapsed = 0;
    let dropCooldown = 500;
    let pauseLeft = 0;
    let nextGiftIdx = 0;

    const resetGiftsDOM = () => {
      for (let i = 0; i < pool.length; i++) {
        const el = giftRefs.current[i];
        if (el) {
          el.style.opacity = '0';
          el.style.transform = 'translate3d(-40px, -40px, 0)';
        }
      }
    };
    resetGiftsDOM();

    const step = (now: number) => {
      const dt = Math.min(50, Math.max(0, now - lastTime));
      lastTime = now;
      elapsed += dt;

      const width = container.clientWidth || window.innerWidth || 1024;
      const height = container.clientHeight || 36;
      const speed = Math.max(0.085, (width + SLEIGH_WIDTH + 60) / 10500);

      if (pauseLeft > 0) {
        pauseLeft -= dt;
        santaEl.style.opacity = '0';
        if (pauseLeft <= 0) {
          x = -SLEIGH_WIDTH - 10;
          dropCooldown = 450;
        }
      } else {
        x += speed * dt;
        const bobY = 2 + Math.sin(elapsed * 0.0052) * 2.2;

        // Smooth fade-in on left edge and fade-out on right edge
        const fadeIn = Math.min(1, Math.max(0, (x + SLEIGH_WIDTH) / 90));
        const fadeOut = Math.min(1, Math.max(0, (width + 10 - x) / 110));
        const santaOpacity = Math.min(fadeIn, fadeOut);

        santaEl.style.opacity = santaOpacity.toFixed(3);
        santaEl.style.transform = `translate3d(${x.toFixed(1)}px, ${bobY.toFixed(1)}px, 0)`;

        // Drop a gift directly from Santa's sack position as he rides across
        if (x > 10 && x < width - 70) {
          dropCooldown -= dt;
          if (dropCooldown <= 0) {
            const g = pool[nextGiftIdx];
            nextGiftIdx = (nextGiftIdx + 1) % pool.length;
            g.active = true;
            g.x = x + 12; // exact sack offset on Santa's sleigh
            g.y = bobY + 9;
            g.vx = -0.028 - Math.random() * 0.015; // slight trail behind moving sleigh
            g.vy = 0.012;
            g.rot = (Math.random() - 0.5) * 24;
            g.vrot = (Math.random() > 0.5 ? 1 : -1) * (0.06 + Math.random() * 0.06);
            g.age = 0;
            g.life = 1550;
            dropCooldown = 1050 + Math.random() * 450;
          }
        }

        if (x > width + 24) {
          pauseLeft = PAUSE_MS;
          santaEl.style.opacity = '0';
        }
      }

      // Update falling & fading gifts
      for (let i = 0; i < pool.length; i++) {
        const g = pool[i];
        const el = giftRefs.current[i];
        if (!el) continue;

        if (!g.active) {
          el.style.opacity = '0';
          continue;
        }

        g.age += dt;
        g.vy += 0.000048 * dt; // gentle floaty gravity
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.rot += g.vrot * dt;

        const progress = g.age / g.life;
        const fadeIn = Math.min(1, g.age / 120);
        const fadeOut = progress > 0.45 ? Math.max(0, 1 - (progress - 0.45) / 0.55) : 1;
        const giftOpacity = Math.min(fadeIn, fadeOut);
        const scale = Math.max(0.65, 1 - progress * 0.25);

        el.style.opacity = giftOpacity.toFixed(3);
        el.style.transform = `translate3d(${g.x.toFixed(1)}px, ${g.y.toFixed(1)}px, 0) rotate(${g.rot.toFixed(1)}deg) scale(${scale.toFixed(2)})`;

        if (g.age >= g.life || g.y > height + 16) {
          g.active = false;
          el.style.opacity = '0';
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-20"
    >
      {/* Dynamic gifts spawned directly from Santa's sack */}
      {GIFT_PALETTES.map((gift, i) => (
        <svg
          key={i}
          ref={(el) => {
            giftRefs.current[i] = el;
          }}
          viewBox="0 0 18 18"
          className="absolute left-0 top-0 w-3.5 h-3.5 opacity-0 drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]"
          style={{ willChange: 'transform, opacity' }}
        >
          <rect x="2" y="6" width="14" height="10" rx="1.5" fill={gift.color} />
          <rect x="1" y="4" width="16" height="3.2" rx="1" fill={gift.color} />
          <rect x="7.8" y="4" width="2.4" height="12" fill={gift.ribbon} />
          <rect x="1" y="9" width="16" height="2" fill={gift.ribbon} />
          <circle cx="7.5" cy="3.2" r="1.6" fill="none" stroke={gift.ribbon} strokeWidth="1.2" />
          <circle cx="10.5" cy="3.2" r="1.6" fill="none" stroke={gift.ribbon} strokeWidth="1.2" />
        </svg>
      ))}

      {/* Santa & reindeer sleigh riding left -> right, fading out & looping automatically */}
      <div
        ref={santaRef}
        className="absolute left-0 top-0 opacity-0"
        style={{ willChange: 'transform, opacity' }}
      >
        <SantaSleighGraphic />
      </div>
    </div>
  );
}

const SNOWFLAKES = [
  { left: '4%', delay: '0s', duration: '4.1s', size: 11 },
  { left: '10%', delay: '2.1s', duration: '3.6s', size: 8 },
  { left: '17%', delay: '1.0s', duration: '4.5s', size: 10 },
  { left: '24%', delay: '2.8s', duration: '3.9s', size: 7 },
  { left: '31%', delay: '0.5s', duration: '4.3s', size: 12 },
  { left: '38%', delay: '1.7s', duration: '3.8s', size: 9 },
  { left: '45%', delay: '3.0s', duration: '4.4s', size: 8 },
  { left: '52%', delay: '0.9s', duration: '3.7s', size: 11 },
  { left: '59%', delay: '2.4s', duration: '4.6s', size: 9 },
  { left: '66%', delay: '1.3s', duration: '4.0s', size: 12 },
  { left: '73%', delay: '0.2s', duration: '3.9s', size: 8 },
  { left: '80%', delay: '2.6s', duration: '4.2s', size: 10 },
  { left: '86%', delay: '1.5s', duration: '3.6s', size: 7 },
  { left: '92%', delay: '0.7s', duration: '4.5s', size: 11 },
  { left: '97%', delay: '2.0s', duration: '4.1s', size: 9 },
];

function SnowCrystalIcon({ size }: { size: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
      <path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M4.5 9.5L7 12l-2.5 2.5M19.5 9.5L17 12l2.5 2.5" />
    </svg>
  );
}

interface HeaderProps {
  searchQuery: string;
  onNavigate: (route: PageRoute) => void;
  onSearchChange: (value: string) => void;
  onOpenAccount: () => void;
}

const DEFAULT_TOP_PILLS = [
  { lead: 'Trusted by', accent: '12,000+ homes' },
  { lead: '100% Breakage Cover', accent: 'pan-India delivery' },
];

export function Header({
  searchQuery,
  onNavigate,
  onSearchChange,
  onOpenAccount,
}: HeaderProps) {
  const { offers } = useStore();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({ page: 'shop', category: 'All' });
  };

  const activeOfferPills = offers
    .filter((o) => o.active)
    .map((o) => ({
      lead: o.badgeText || o.title,
      accent: o.promoCode ? `Code: ${o.promoCode}` : o.title,
    }));

  const combinedPills =
    activeOfferPills.length > 0
      ? [...activeOfferPills, ...DEFAULT_TOP_PILLS]
      : [
          { lead: 'Trusted by', accent: '12,000+ homes' },
          { lead: 'Free delivery', accent: 'on every order' },
          { lead: 'Free shipping', accent: 'above ₹499' },
          { lead: '10% off up to ₹150', accent: 'on all prepaid orders' },
          { lead: '100% Breakage Cover', accent: 'pan-India delivery' },
        ];

  const tickerItems = [...combinedPills, ...combinedPills];

  return (
    <div className="sticky top-0 z-40">
      {/* Top Christmas Offer Pill Marquee Bar with Santa & Dropping Gifts */}
      <div className="relative bg-gradient-to-r from-[#0F2920] via-[#1C3B2F] to-[#4A121C] text-white py-2 overflow-hidden border-b border-[#FBBF24]/35">
        {/* Falling snow crystals */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[5]">
          {SNOWFLAKES.map((flake, i) => (
            <span
              key={i}
              className="absolute -top-2 text-white/85 drop-shadow-[0_0_3px_rgba(255,255,255,0.65)] animate-xmas-snow"
              style={{
                left: flake.left,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
              }}
            >
              <SnowCrystalIcon size={flake.size} />
            </span>
          ))}
        </div>

        {/* Live physics-driven Santa sleigh dropping fading gifts & auto-returning */}
        <SantaSleighLayer />

        {/* Rotating Offer Pills */}
        <div className="relative z-10 animate-marquee items-center gap-4 text-[11px] sm:text-xs">
          {tickerItems.map((item, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-4 whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full border border-[#FDE047]/35 bg-black/25 backdrop-blur-[1px]">
                <span className="text-[#FDE047] font-semibold">{item.lead}</span>
                <span className="text-white/95">{item.accent}</span>
              </span>
              <ChristmasSeparatorIcon variant={idx} />
            </span>
          ))}
        </div>
      </div>

      {/* Storefront header with brand, search, and account action */}
      <header className="bg-white/95 backdrop-blur-md border-b border-[#EAE3FF] shadow-[0_2px_14px_-8px_rgba(29,11,59,0.12)]">
        <div className="max-w-[1400px] mx-auto px-3.5 sm:px-6 lg:px-8 h-[68px] sm:h-[76px] flex items-center justify-between gap-3">
          <a
            href={buildRouteHash({ page: 'home' })}
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ page: 'home' });
            }}
            aria-label="Clay Vibes by Tavishi home"
            className="inline-flex flex-col items-center justify-center leading-none whitespace-nowrap shrink-0 py-1 pr-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7B5CFA] rounded group"
          >
            <span className="relative inline-flex items-center leading-none">
              <span className="font-script text-[28px] sm:text-[35px] font-bold tracking-normal leading-[0.85] text-[#4E2511] drop-shadow-[0_1px_0_rgba(140,83,30,0.12)] group-hover:text-[#3B1785] transition-colors">
                Clay Vibes
              </span>
              <svg
                viewBox="0 0 34 26"
                fill="none"
                aria-hidden="true"
                className="w-5 h-4 sm:w-6 sm:h-[18px] -ml-1 -mt-1.5 text-[#8C531E] group-hover:text-[#7B5CFA] transition-colors shrink-0"
              >
                <path
                  d="M13.0 5.8C11.9 2.6 7.5 2.8 7.1 6.1C6.7 9.2 10.9 12.1 13.1 13.5C15.4 11.7 19.2 8.4 18.7 5.4C18.2 2.5 14.4 2.7 13.0 5.8Z"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M0.5 21.4C8.5 19.6 20.5 16.8 29.8 19.8C31.2 20.3 31.6 21.5 30.8 22.3"
                  stroke="#4E2511"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="inline-flex items-center gap-1.5 mt-1 ml-5 sm:ml-6">
              <span className="w-3 sm:w-3.5 h-[1px] bg-[#9E642A]/75 shrink-0" aria-hidden="true" />
              <span className="font-crest text-[8.5px] sm:text-[9.5px] font-semibold uppercase tracking-[0.22em] text-[#8C531E]">
                BY TAVISHI
              </span>
              <span className="w-3 sm:w-3.5 h-[1px] bg-[#9E642A]/75 shrink-0" aria-hidden="true" />
            </span>
          </a>

          <form
            onSubmit={handleSearchSubmit}
            className="flex min-w-0 flex-1 items-center max-w-[210px] sm:max-w-xs md:max-w-sm rounded-full bg-[#F7F5FF] border border-[#DDD4FF] px-3.5 py-1.5 focus-within:border-[#7B5CFA] transition-colors"
          >
            <Search className="w-4 h-4 text-[#9277FF] shrink-0 mr-2" />
            <label htmlFor="header-search-input" className="sr-only">
              Search clay jars and mugs
            </label>
            <input
              id="header-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder='Search "Terracotta Barni"'
              className="w-full bg-transparent text-xs text-[#1D0B3B] placeholder:text-[#8E82B8] focus:outline-none"
            />
          </form>
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label="Open saved delivery details"
            title="Saved delivery details"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#C6B8FF] bg-white text-xs font-semibold text-[#1D0B3B] transition-colors hover:bg-[#F6F3FF]"
          >
            <UserRound className="h-4 w-4 text-[#7B5CFA]" aria-hidden="true" />
          </button>
        </div>
      </header>
    </div>
  );
}
