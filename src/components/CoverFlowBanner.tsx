import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { BANNER_SLIDES, CategoryId } from '../data/showroomData';

interface CoverFlowBannerProps {
  activeCategory: CategoryId;
  onSlideChange?: (id: CategoryId) => void;
  onEnterCategory: (id: CategoryId) => void;
  paused?: boolean;
}

function ConsumerProductVisual() {
  return (
    <div className="absolute inset-0 bg-[#101722] overflow-hidden pointer-events-none">
      <div
        className="absolute inset-0 opacity-95"
        style={{
          background:
            'radial-gradient(circle at 65% 35%, rgba(20, 120, 220,0.34) 0%, rgba(16,25,38,0.88) 56%, #0c1118 100%)',
        }}
      />
      <svg
        viewBox="0 0 1200 675"
        className="absolute inset-0 w-full h-full object-cover opacity-85"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id="weaveGrid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(226,232,240,0.05)" strokeWidth="1" />
            <rect x="3" y="3" width="10" height="4" rx="1" fill="rgba(56, 160, 255,0.1)" />
            <rect x="15" y="15" width="10" height="4" rx="1" fill="rgba(226,232,240,0.04)" />
          </pattern>
          <linearGradient id="strapGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="50%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        <rect width="1200" height="675" fill="url(#weaveGrid)" />
        <g transform="translate(600, 340) rotate(-14)">
          <rect x="-460" y="-52" width="920" height="104" rx="8" fill="url(#strapGrad)" stroke="rgba(226,232,240,0.16)" strokeWidth="2" />
          <line x1="-450" y1="-34" x2="450" y2="-34" stroke="rgba(56, 160, 255,0.55)" strokeWidth="2" strokeDasharray="10 6" />
          <line x1="-450" y1="34" x2="450" y2="34" stroke="rgba(56, 160, 255,0.55)" strokeWidth="2" strokeDasharray="10 6" />
          <rect x="-85" y="-76" width="170" height="152" rx="14" fill="#101826" stroke="#38a0ff" strokeWidth="2.5" />
          <rect x="-56" y="-50" width="42" height="100" rx="6" fill="#1e293b" stroke="rgba(226,232,240,0.22)" strokeWidth="1.5" />
          <rect x="14" y="-50" width="42" height="100" rx="6" fill="#1e293b" stroke="rgba(226,232,240,0.22)" strokeWidth="1.5" />
        </g>
      </svg>
    </div>
  );
}

export const CoverFlowBanner: React.FC<CoverFlowBannerProps> = ({
  activeCategory,
  onSlideChange,
  onEnterCategory,
  paused = false,
}) => {
  const initialIdx = Math.max(
    0,
    BANNER_SLIDES.findIndex((s) => s.id === activeCategory)
  );
  const [currentIndex, setCurrentIndex] = useState(initialIdx);
  const [isHoveringActive, setIsHoveringActive] = useState(false);

  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;

  const dragStartX = useRef(0);
  const dragCurrentX = useRef(0);
  const isDragging = useRef(false);
  const isSwiping = useRef(false);

  useEffect(() => {
    const idx = BANNER_SLIDES.findIndex((s) => s.id === activeCategory);
    if (idx !== -1 && idx !== currentIndex) {
      setCurrentIndex(idx);
    }
  }, [activeCategory]);

  const goToSlide = useCallback(
    (index: number) => {
      const wrapped = (index + BANNER_SLIDES.length) % BANNER_SLIDES.length;
      setCurrentIndex(wrapped);
      onSlideChange?.(BANNER_SLIDES[wrapped].id);
    },
    [onSlideChange]
  );

  // Auto-play matching 3dvista-banner (3000ms) and keeping bottom dock in sync
  useEffect(() => {
    if (paused || isHoveringActive) return;
    const timer = window.setInterval(() => {
      goToSlide(currentIndexRef.current + 1);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [paused, isHoveringActive, goToSlide]);

  useEffect(() => {
    if (paused) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        goToSlide(currentIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        goToSlide(currentIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paused, currentIndex, goToSlide]);

  const handleDragStart = (clientX: number) => {
    dragStartX.current = clientX;
    dragCurrentX.current = clientX;
    isDragging.current = true;
    isSwiping.current = false;
  };

  const handleDragMove = (clientX: number) => {
    if (!isDragging.current) return;
    dragCurrentX.current = clientX;
    if (Math.abs(dragStartX.current - dragCurrentX.current) > 10) {
      isSwiping.current = true;
    }
  };

  const handleDragEnd = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    if (isSwiping.current) {
      const diff = dragStartX.current - dragCurrentX.current;
      if (Math.abs(diff) > 50) {
        goToSlide(diff > 0 ? currentIndex + 1 : currentIndex - 1);
      }
    }
    window.setTimeout(() => {
      isSwiping.current = false;
    }, 15);
  };

  const total = BANNER_SLIDES.length;

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden"
      onMouseDown={(e) => handleDragStart(e.clientX)}
      onMouseMove={(e) => handleDragMove(e.clientX)}
      onMouseUp={handleDragEnd}
      onMouseLeave={handleDragEnd}
      onTouchStart={(e) => handleDragStart(e.touches[0].clientX)}
      onTouchMove={(e) => handleDragMove(e.touches[0].clientX)}
      onTouchEnd={handleDragEnd}
    >
      {/* 3D Perspective Stage */}
      <div
        className="relative w-full flex-1 flex items-center justify-center min-h-0"
        style={{ perspective: '1500px' }}
      >
        {/* Left Arrow overlapping directly on top of the left flanking banner */}
        <button
          type="button"
          aria-label="Previous category"
          onClick={(e) => {
            e.stopPropagation();
            goToSlide(currentIndex - 1);
          }}
          className="btn-showroom-icon backdrop-blur-md absolute left-2 sm:left-[4.5%] md:left-[5.5%] lg:left-[6.5%] top-1/2 -translate-y-1/2 z-[150] w-9 h-9 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full"
        >
          <ChevronLeft className="w-[18px] h-[18px] sm:w-5 sm:h-5 md:w-6 md:h-6" />
        </button>

        {/* Grounded architectural floor shadow beneath the active floating card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[2%] w-[min(72vw,1060px)] h-12 md:h-16 rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0.34) 45%, transparent 74%)',
          }}
        />

        <div
          className="relative coverflow-stage-card"
          style={{
            transformStyle: 'preserve-3d',
          }}
        >
          {BANNER_SLIDES.map((slide, i) => {
            let offset = i - currentIndex;
            if (offset < -Math.floor(total / 2)) offset += total;
            if (offset > Math.floor(total / 2)) offset -= total;

            const absOffset = Math.abs(offset);
            const isActive = offset === 0;
            const sign = Math.sign(offset);

            const translateX = isActive ? 0 : sign * (55 + (absOffset - 1) * 14);
            const translateZ = isActive ? 0 : -280 * absOffset;
            const rotateY = isActive ? 0 : -sign * 21;
            const opacity = absOffset > 2 ? 0 : isActive ? 1 : absOffset === 1 ? 0.96 : 0.72;
            const zIndex = 100 - absOffset;
            const depthFilter = isActive
              ? 'brightness(1) saturate(1.03)'
              : absOffset === 1
              ? 'brightness(0.88) saturate(0.92)'
              : 'brightness(0.68) saturate(0.78)';
            const cardShadow = isActive
              ? '-34px 10px 68px -10px rgba(2, 6, 14, 0.92), 34px 10px 68px -10px rgba(2, 6, 14, 0.92), 0 46px 96px -18px rgba(0, 0, 0, 0.9), 0 0 42px -18px rgba(20, 120, 220, 0.28), inset 0 1px 0 rgba(190, 228, 255, 0.28), inset 0 -1px 0 rgba(0, 0, 0, 0.5)'
              : absOffset === 1
              ? '0 32px 72px -16px rgba(0, 0, 0, 0.78), 0 0 28px -18px rgba(20, 120, 220, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.12)'
              : '0 22px 46px -16px rgba(0, 0, 0, 0.65)';

            return (
              <div
                key={slide.id}
                onClick={() => {
                  if (isSwiping.current) return;
                  if (!isActive) goToSlide(i);
                }}
                onMouseEnter={() => {
                  if (isActive) setIsHoveringActive(true);
                }}
                onMouseLeave={() => {
                  if (isActive) setIsHoveringActive(false);
                }}
                style={{
                  transform: `translateX(${translateX}%) translateZ(${translateZ}px) rotateY(${rotateY}deg)`,
                  zIndex,
                  opacity,
                  filter: depthFilter,
                  boxShadow: cardShadow,
                  cursor: isActive ? 'default' : 'pointer',
                  transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                className={`absolute inset-0 w-full h-full rounded-2xl md:rounded-[28px] overflow-hidden transition-all duration-700 ring-1 ring-inset ${
                  isActive
                    ? 'ring-[#7fc4ff]/36'
                    : absOffset === 1
                    ? 'ring-white/15 hover:ring-white/30'
                    : 'ring-white/10'
                } bg-[#0b1220]`}
              >
                {slide.image ? (
                  <img
                    src={slide.image}
                    alt={slide.title}
                    referrerPolicy="no-referrer"
                    style={{
                      transform: isActive ? 'scale(1.04)' : 'scale(1.0)',
                      transition: isActive
                        ? 'transform 4200ms cubic-bezier(0.22, 1, 0.36, 1)'
                        : 'transform 700ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none will-change-transform"
                  />
                ) : (
                  <ConsumerProductVisual />
                )}

                {/* Precision top specular edge highlight on the active floating card */}
                {isActive && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-[6%] top-0 h-px z-20 bg-gradient-to-r from-transparent via-[#7fc4ff]/78 to-transparent"
                  />
                )}

                {/* Subtle side rim micro-shading on active card for physical glass slab thickness */}
                {isActive && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(127, 196, 255, 0.08) 0%, transparent 4%, transparent 96%, rgba(127, 196, 255, 0.08) 100%)',
                    }}
                  />
                )}

                {/* Sculpted surface vignette on center card / soft top-down atmospheric depth on flanking cards */}
                <div
                  className="absolute inset-0 pointer-events-none transition-all duration-700"
                  style={{
                    background: isActive
                      ? 'radial-gradient(ellipse 84% 72% at 50% 50%, rgba(4, 10, 20, 0.12) 0%, rgba(4, 9, 18, 0.42) 100%)'
                      : absOffset === 1
                      ? 'linear-gradient(180deg, rgba(8, 15, 28, 0.14) 0%, rgba(6, 12, 22, 0.04) 42%, rgba(4, 8, 16, 0.3) 100%)'
                      : 'linear-gradient(180deg, rgba(6, 10, 18, 0.38) 0%, rgba(4, 8, 16, 0.56) 100%)',
                  }}
                />

                {/* Seam-calibrated natural cast shadow + ambient occlusion thrown by the center card onto the visible face of flanking cards */}
                {!isActive && (
                  <>
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 pointer-events-none transition-opacity duration-700"
                      style={{
                        background:
                          sign < 0
                            ? 'linear-gradient(270deg, rgba(2, 6, 14, 0.88) 0%, rgba(2, 6, 14, 0.78) 28%, rgba(3, 8, 18, 0.58) 46%, rgba(5, 11, 22, 0.3) 64%, rgba(7, 14, 26, 0.1) 80%, rgba(7, 14, 26, 0) 94%)'
                            : 'linear-gradient(90deg, rgba(2, 6, 14, 0.88) 0%, rgba(2, 6, 14, 0.78) 28%, rgba(3, 8, 18, 0.58) 46%, rgba(5, 11, 22, 0.3) 64%, rgba(7, 14, 26, 0.1) 80%, rgba(7, 14, 26, 0) 94%)',
                      }}
                    />
                    {/* Soft overhead directional penumbra darkening the inner-bottom quadrant near the center card */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 pointer-events-none transition-opacity duration-700"
                      style={{
                        background:
                          sign < 0
                            ? 'radial-gradient(ellipse 68% 92% at 64% 62%, rgba(2, 5, 12, 0.42) 0%, rgba(2, 5, 12, 0.14) 55%, transparent 82%)'
                            : 'radial-gradient(ellipse 68% 92% at 36% 62%, rgba(2, 5, 12, 0.42) 0%, rgba(2, 5, 12, 0.14) 55%, transparent 82%)',
                      }}
                    />
                  </>
                )}

                {/* Content Area: Container-Query Auto-Scaling Headline + Refined ENTER CTA */}
                <div
                  className={`coverflow-card-frame absolute inset-0 flex flex-col items-center justify-center z-10 px-6 sm:px-10 py-5 ${
                    isActive ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  <h1
                    style={{
                      transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
                      opacity: isActive ? 1 : 0,
                      transform: isActive
                        ? 'translate3d(0,0,0) scale(1)'
                        : 'translate3d(0,26px,0) scale(0.94)',
                    }}
                    className={`text-white font-extrabold uppercase text-center mb-5 sm:mb-7 md:mb-8 drop-shadow-[0_10px_28px_rgba(8,14,26,0.78)] transition-all duration-800 delay-100 ${
                      slide.title.includes(' ')
                        ? 'coverflow-title-multi max-w-[90%]'
                        : 'coverflow-title-single whitespace-nowrap max-w-full'
                    }`}
                  >
                    {slide.title}
                  </h1>
                  <div
                    style={{
                      transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
                      opacity: isActive ? 1 : 0,
                      transform: isActive
                        ? 'translate3d(0,0,0) scale(1)'
                        : 'translate3d(0,24px,0) scale(0.94)',
                    }}
                    className="transition-all duration-800 delay-200"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isSwiping.current) return;
                        onEnterCategory(slide.id);
                      }}
                      className="group btn-showroom-hero font-ui inline-flex items-center gap-2.5 px-8 md:px-11 py-2.5 md:py-3.5 text-xs md:text-sm font-semibold tracking-[0.24em] uppercase rounded-xl whitespace-nowrap shrink-0"
                    >
                      <span>ENTER</span>
                      <ArrowRight className="relative z-10 w-3.5 h-3.5 md:w-4 md:h-4 transition-transform duration-300 ease-out group-hover:translate-x-1" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Arrow overlapping directly on top of the right flanking banner */}
        <button
          type="button"
          aria-label="Next category"
          onClick={(e) => {
            e.stopPropagation();
            goToSlide(currentIndex + 1);
          }}
          className="btn-showroom-icon backdrop-blur-md absolute right-2 sm:right-[4.5%] md:right-[5.5%] lg:right-[6.5%] top-1/2 -translate-y-1/2 z-[150] w-9 h-9 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full"
        >
          <ChevronRight className="w-[18px] h-[18px] sm:w-5 sm:h-5 md:w-6 md:h-6" />
        </button>
      </div>

      {/* Minimal Architectural Slide Progress Ticks */}
      <div
        aria-label="Slide progress"
        className="relative z-20 flex items-center justify-center gap-2 pb-2 sm:pb-1 pt-2 sm:pt-2.5 shrink-0"
      >
        {BANNER_SLIDES.map((slide, idx) => {
          const isCurrent = idx === currentIndex;
          return (
            <button
              key={slide.id}
              type="button"
              aria-label={`Go to ${slide.title}`}
              aria-current={isCurrent ? 'true' : undefined}
              onClick={(e) => {
                e.stopPropagation();
                goToSlide(idx);
              }}
              className="group py-2 px-0.5 cursor-pointer focus-visible:outline-none"
            >
              <span
                className={`relative block h-[3px] rounded-full overflow-hidden transition-all duration-300 ${
                  isCurrent
                    ? 'w-10 bg-white/18'
                    : 'w-2.5 bg-white/22 group-hover:w-5 group-hover:bg-white/48'
                }`}
              >
                {isCurrent && (
                  <span
                    key={`fill-${currentIndex}`}
                    className={`coverflow-tick-fill block h-full w-full rounded-full bg-gradient-to-r from-[#1478dc] via-[#38a0ff] to-[#7fc4ff] ${
                      paused || isHoveringActive ? 'is-paused' : ''
                    }`}
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
