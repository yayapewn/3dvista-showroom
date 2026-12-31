import React from 'react';
import { BANNER_SLIDES, CategoryId } from '../data/showroomData';

interface BottomMenuDockProps {
  activeCategory: CategoryId;
  activeModalCategory: CategoryId | null;
  onSelectCategory: (id: CategoryId) => void;
}

export const BottomMenuDock: React.FC<BottomMenuDockProps> = ({
  activeCategory,
  activeModalCategory,
  onSelectCategory,
}) => {
  const activeIdx = Math.max(
    0,
    BANNER_SLIDES.findIndex((item) => item.id === (activeModalCategory ?? activeCategory))
  );
  const indexLabel = `${String(activeIdx + 1).padStart(2, '0')} / ${String(
    BANNER_SLIDES.length
  ).padStart(2, '0')}`;

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-30 bg-[#050912]/72 backdrop-blur-md shadow-[0_-12px_40px_rgba(0,0,0,0.48)]">
      {/* Subtle architectural divider hairline locked to 3% page grid */}
      <div className="mx-[3%] h-[1px] bg-gradient-to-r from-white/50 via-white/22 to-white/40" />

      <div className="px-[3%] py-3 md:py-3.5 flex items-center justify-center lg:justify-between gap-4 md:gap-6">
        {/* Left symmetric spacer on desktop so the 7 categories sit mathematically dead-center */}
        <div aria-hidden="true" className="hidden lg:block shrink-0 min-w-[60px]" />

        {/* Center: 7 Category Navigation Links (desktop lg+ only; merged into hamburger menu on <lg) */}
        <nav
          aria-label="Showroom categories"
          className="hidden lg:flex flex-1 items-center justify-center gap-2 xl:gap-3 overflow-x-auto no-scrollbar"
        >
          {BANNER_SLIDES.map((item) => {
            const isOpen = activeModalCategory === item.id;
            const isCurrent = activeCategory === item.id && !isOpen;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isOpen || isCurrent ? 'true' : undefined}
                onClick={() => onSelectCategory(item.id)}
                className={`btn-showroom-nav font-ui text-[11px] xl:text-xs font-bold tracking-[0.08em] uppercase whitespace-nowrap shrink-0 ${
                  isOpen ? 'is-open' : isCurrent ? 'is-current' : ''
                }`}
              >
                {item.title}
              </button>
            );
          })}
        </nav>

        {/* Right (centered on mobile/tablet): Quiet Tabular Slide Index */}
        <div
          aria-live="polite"
          className="flex items-center justify-center lg:justify-end shrink-0 min-w-[60px] font-ui text-[11px] font-semibold tracking-[0.14em] text-slate-300/85 tabular-nums select-none"
        >
          {indexLabel}
        </div>
      </div>
    </footer>
  );
};
