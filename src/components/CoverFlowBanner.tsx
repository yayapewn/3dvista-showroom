import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BANNER_SLIDES, CategoryId } from '../data/showroomData';

interface CoverFlowBannerProps {
  activeCategory: CategoryId;
  onSlideChange?: (id: CategoryId) => void;
  onEnterCategory: (id: CategoryId) => void;
  paused?: boolean;
}

function ConsumerProductVisual() {
  return (
    <div className="absolute inset-0 bg-[#0b1220] overflow-hidden pointer-events-none">
      <div
        className="absolute inset-0 opacity-90"
        style={{
          background:
            'radial-gradient(circle at 65% 35%, rgba(4,163,225,0.25) 0%, rgba(12,24,42,0.85) 55%, #05080f 100%)',
        }}
      />
      <svg
        viewBox="0 0 1200 675"
        className="absolute inset-0 w-full h-full object-cover opacity-80"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id="weaveGrid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
            <rect x="3" y="3" width="10" height="4" rx="1" fill="rgba(4,163,225,0.08)" />
            <rect x="15" y="15" width="10" height="4" rx="1" fill="rgba(255,255,255,0.04)" />
          </pattern>
          <linearGradient id="strapGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="50%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        <rect width="1200" height="675" fill="url(#weaveGrid)" />
        <g transform="translate(600, 340) rotate(-14)">
          <rect x="-460" y="-52" width="920" height="104" rx="8" fill="url(#strapGrad)" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
          <line x1="-450" y1="-34" x2="450" y2="-34" stroke="rgba(4,163,225,0.5)" strokeWidth="2" strokeDasharray="10 6" />
          <line x1="-450" y1="34" x2="450" y2="34" stroke="rgba(4,163,225,0.5)" strokeWidth="2" strokeDasharray="10 6" />
          <rect x="-85" y="-76" width="170" height="152" rx="14" fill="#0f172a" stroke="#04a3e1" strokeWidth="3" />
          <rect x="-56" y="-50" width="42" height="100" rx="6" fill="#1e293b" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          <rect x="14" y="-50" width="42" height="100" rx="6" fill="#1e293b" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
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
        style={{ perspective: '1350px' }}
      >
        {/* Left Arrow (aligned to banner centerline & outer margin) */}
        <button
          type="button"
          aria-label="Previous category"
          onClick={(e) => {
            e.stopPropagation();
            goToSlide(currentIndex - 1);
          }}
          className="btn-showroom-icon backdrop-blur-md absolute left-[2%] sm:left-[2.5%] md:left-[3%] top-1/2 -translate-y-1/2 z-[150] w-10 h-10 md:w-12 md:h-12 rounded-full"
        >
          <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
        </button>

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

            const translateX = isActive ? 0 : sign * (52 + (absOffset - 1) * 15);
            const translateZ = isActive ? 0 : -390 * absOffset;
            const rotateY = isActive ? 0 : -sign * 27;
            const opacity = absOffset > 2 ? 0 : isActive ? 1 : absOffset === 1 ? 0.72 : 0.36;
            const zIndex = 100 - absOffset;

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
                  cursor: isActive ? 'default' : 'pointer',
                  transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                className="absolute inset-0 w-full h-full rounded-2xl md:rounded-[28px] overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.68)] transition-all duration-700 ring-1 ring-inset ring-white/18 bg-[#0b1220]"
              >
                {slide.image ? (
                  <img
                    src={slide.image}
                    alt={slide.title}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  />
                ) : (
                  <ConsumerProductVisual />
                )}

                <div className="absolute inset-0 bg-blue-950/12 mix-blend-multiply pointer-events-none" />
                <div
                  className="absolute inset-0 pointer-events-none transition-opacity duration-700"
                  style={{
                    background: isActive
                      ? 'radial-gradient(ellipse 80% 70% at 50% 50%, rgba(4, 10, 20, 0.16) 0%, rgba(4, 9, 18, 0.56) 100%)'
                      : 'rgba(4, 8, 15, 0.68)',
                  }}
                />

                {/* Content Area: Balanced Headline + Harmonious Rounded ENTER CTA */}
                <div
                  className={`absolute inset-0 flex flex-col items-center justify-center z-10 px-6 py-4 ${
                    isActive ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  <h1
                    style={{
                      fontFamily: "'Arial Black', 'Montserrat', Impact, sans-serif",
                      transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
                      opacity: isActive ? 1 : 0,
                      transform: isActive
                        ? 'translate3d(0,0,0) scale(1)'
                        : 'translate3d(0,32px,0) scale(0.92)',
                    }}
                    className="text-white font-black uppercase leading-[1.08] sm:leading-[1.02] tracking-[0.02em] text-center text-balance mb-6 md:mb-8 w-full px-2 drop-shadow-[0_12px_28px_rgba(0,0,0,0.82)] whitespace-normal sm:whitespace-nowrap text-[1.9rem] sm:text-4xl md:text-5xl lg:text-[4.25rem] xl:text-[5rem] transition-all duration-900 delay-100"
                  >
                    {slide.title}
                  </h1>
                  <div
                    style={{
                      transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
                      opacity: isActive ? 1 : 0,
                      transform: isActive
                        ? 'translate3d(0,0,0) scale(1)'
                        : 'translate3d(0,32px,0) scale(0.92)',
                    }}
                    className="transition-all duration-900 delay-200"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isSwiping.current) return;
                        onEnterCategory(slide.id);
                      }}
                      className="btn-showroom-hero font-ui px-9 md:px-12 py-2.5 md:py-3.5 text-xs md:text-sm font-semibold tracking-[0.24em] uppercase rounded-xl whitespace-nowrap shrink-0"
                    >
                      <span>ENTER</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Arrow (aligned to banner centerline & outer margin) */}
        <button
          type="button"
          aria-label="Next category"
          onClick={(e) => {
            e.stopPropagation();
            goToSlide(currentIndex + 1);
          }}
          className="btn-showroom-icon backdrop-blur-md absolute right-[2%] sm:right-[2.5%] md:right-[3%] top-1/2 -translate-y-1/2 z-[150] w-10 h-10 md:w-12 md:h-12 rounded-full"
        >
          <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
        </button>
      </div>

      {/* Minimal Architectural Slide Progress Ticks */}
      <div
        aria-label="Slide progress"
        className="relative z-20 flex items-center justify-center gap-2 pb-1.5 pt-2 shrink-0"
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
                className={`block h-[3px] rounded-full transition-all duration-300 ${
                  isCurrent
                    ? 'w-8 bg-[#38bdf8] shadow-[0_0_10px_rgba(4,163,225,0.8)]'
                    : 'w-2.5 bg-white/28 group-hover:w-5 group-hover:bg-white/65'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
