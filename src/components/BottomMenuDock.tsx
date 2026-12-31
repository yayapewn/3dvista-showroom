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
  return (
    <footer className="animate-exec-up hidden lg:block fixed bottom-0 left-0 right-0 z-30 bg-[#090e16]/82 backdrop-blur-md shadow-[0_-12px_36px_rgba(0,0,0,0.45)]">
      {/* Subtle architectural divider hairline locked to 3% page grid */}
      <div className="mx-[3%] h-[1px] bg-gradient-to-r from-white/5 via-[#38a0ff]/38 to-white/5" />

      <div className="px-[3%] py-3.5 flex items-center justify-center">
        {/* Center: 7 Category Navigation Links (desktop lg+ only; merged into hamburger menu on <lg) */}
        <nav
          aria-label="Showroom categories"
          className="flex items-center justify-center gap-2 xl:gap-3 overflow-x-auto no-scrollbar"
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
      </div>
    </footer>
  );
};
