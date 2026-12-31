import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Menu, X } from 'lucide-react';
import { BANNER_SLIDES, CategoryId } from '../data/showroomData';

interface TopOverlayProps {
  activeCategory: CategoryId;
  activeModalCategory: CategoryId | null;
  onSelectCategory: (id: CategoryId) => void;
}

const SOCIAL_LINKS = [
  {
    href: 'https://www.youtube.com/@taiwanpaiho9039',
    label: 'YouTube',
    icon: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current" aria-hidden="true">
        <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2C0 8.08 0 12 0 12s0 3.92.5 5.8a3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14C24 15.92 24 12 24 12s0-3.92-.5-5.8ZM9.6 15.6V8.4L15.8 12l-6.2 3.6Z" />
      </svg>
    ),
  },
  {
    href: 'https://www.instagram.com/taiwan.paiho/',
    label: 'Instagram',
    icon: (
      <svg viewBox="0 0 24 24" className="w-[17px] h-[17px] fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
      </svg>
    ),
  },
  {
    href: 'https://www.pinterest.com/twnpaiho/',
    label: 'Pinterest',
    icon: (
      <svg viewBox="0 0 24 24" className="w-[17px] h-[17px] fill-current" aria-hidden="true">
        <path d="M12.02 2C6.49 2 2 6.49 2 12.02c0 4.24 2.64 7.86 6.36 9.32-.09-.79-.17-2 .04-2.86.18-.78 1.18-4.99 1.18-4.99s-.3-.6-.3-1.49c0-1.4.81-2.44 1.82-2.44.86 0 1.27.64 1.27 1.42 0 .86-.55 2.15-.83 3.35-.24 1 .5 1.82 1.49 1.82 1.79 0 3.17-1.89 3.17-4.61 0-2.41-1.73-4.1-4.21-4.1-2.87 0-4.55 2.15-4.55 4.38 0 .87.33 1.8.75 2.3.08.1.09.19.07.29l-.28 1.13c-.04.18-.15.22-.34.13-1.25-.58-2.03-2.41-2.03-3.88 0-3.16 2.3-6.06 6.62-6.06 3.47 0 6.17 2.48 6.17 5.79 0 3.45-2.18 6.23-5.2 6.23-1.02 0-1.97-.53-2.3-1.15l-.62 2.38c-.23.87-.84 1.96-1.25 2.63.94.29 1.94.45 2.98.45C17.55 22.04 22.04 17.55 22.04 12.02 22.04 6.49 17.55 2 12.02 2Z" />
      </svg>
    ),
  },
  {
    href: 'https://www.linkedin.com/company/86135779/admin/dashboard/',
    label: 'LinkedIn',
    icon: (
      <svg viewBox="0 0 24 24" className="w-[17px] h-[17px] fill-current" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
      </svg>
    ),
  },
] as const;

const PaihoWaveMark: React.FC<{ idSuffix: string; className?: string }> = ({
  idSuffix,
  className = '',
}) => {
  const clipId = `paiho-clip-${idSuffix}`;
  const maskId = `paiho-mask-${idSuffix}`;
  return (
    <svg viewBox="0 0 68 42" aria-hidden="true" className={className}>
      <defs>
        <clipPath id={clipId}>
          <ellipse cx="34" cy="21" rx="29.5" ry="17" />
        </clipPath>
        <mask id={maskId}>
          <rect x="0" y="0" width="68" height="42" fill="#000000" />
          <g clipPath={`url(#${clipId})`}>
            <path
              d="M0 0 H68 V22.4 C62 20.6 58 21.8 54.5 23.4 C50 18.5 44.5 18.5 40.5 23.4 C35.5 18.5 30 18.5 26 23.4 C21.5 18.5 16 18.5 12 23.4 C8 21.8 4 20.6 0 22.4 Z"
              fill="#ffffff"
            />
            {[11.9, 27.9, 43.9].map((x) => (
              <path
                key={x}
                transform={`translate(${x}, 0)`}
                d="M0 23.2 C1.8 17.5 7.4 16 10.6 18.7 C12.5 20.3 12.2 23.1 10 23.9 C8.5 24.4 7.1 23.4 7.4 22 C7.7 20.9 8.9 20.6 9.5 21.3"
                fill="none"
                stroke="#000000"
                strokeWidth="3.3"
                strokeLinecap="round"
              />
            ))}
            <rect x="0" y="25.8" width="68" height="17" fill="#000000" />
          </g>
        </mask>
      </defs>

      <rect
        x="0"
        y="0"
        width="68"
        height="42"
        fill="currentColor"
        mask={`url(#${maskId})`}
      />

      <g clipPath={`url(#${clipId})`}>
        <path
          d="M0 24.4 Q6.5 21.8 12.2 23.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M54.7 23.2 Q61.2 21.8 68 24.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {[11.9, 27.9, 43.9].map((x) => (
          <path
            key={x}
            transform={`translate(${x}, 0)`}
            d="M0 23.2 C1.8 17.5 7.4 16 10.6 18.7 C12.5 20.3 12.2 23.1 10 23.9 C8.5 24.4 7.1 23.4 7.4 22 C7.7 20.9 8.9 20.6 9.5 21.3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        ))}
      </g>

      <ellipse
        cx="34"
        cy="21"
        rx="30.5"
        ry="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      />
    </svg>
  );
};

export const TopOverlay: React.FC<TopOverlayProps> = ({
  activeCategory,
  activeModalCategory,
  onSelectCategory,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!settingsOpen) return;

    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown, true);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown, true);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [settingsOpen]);

  return (
    <>
      {/* Clean Top Bar: balanced compact scale on mobile, airy approved layout on desktop */}
      <header className="animate-exec-down fixed top-0 left-0 right-0 z-40 pointer-events-none pt-[max(1.1rem,env(safe-area-inset-top))] sm:pt-8 md:pt-10 px-5 sm:px-[3%]">
        <div className="flex items-center justify-between gap-3 md:gap-4">
          {/* Top-Left Minimal Typographic Wordmark (compact balanced ratio on mobile, unchanged on desktop) */}
          <div
            aria-label="PAIHO GROUP VIRTUAL SHOWROOM"
            className="flex items-center gap-2.5 md:gap-3.5 select-none"
          >
            <span
              aria-hidden="true"
              className="w-[2px] md:w-[2.5px] h-[27px] md:h-[38px] rounded-full bg-gradient-to-b from-[#7fc4ff] via-[#38a0ff] to-[#1478dc]/40 shrink-0"
            />
            <div className="flex flex-col justify-center gap-[3.5px] md:gap-[6px]">
              <span className="font-ui text-[13.5px] sm:text-[16px] md:text-[20px] font-bold tracking-[0.17em] md:tracking-[0.2em] text-slate-50 leading-none whitespace-nowrap">
                PAIHO GROUP
              </span>
              <span className="font-ui text-[8.5px] sm:text-[10.5px] md:text-[12.5px] font-medium tracking-[0.22em] md:tracking-[0.26em] text-slate-400/90 leading-none whitespace-nowrap">
                VIRTUAL SHOWROOM
              </span>
            </div>
          </div>

          {/* Top-Right Hamburger Menu: Airy Editorial Drawer on <lg, Frameless Vertical Icon Rail on lg+ */}
          <div
            ref={menuRef}
            className="relative flex items-center pointer-events-auto shrink-0"
          >
            <button
              type="button"
              aria-expanded={settingsOpen}
              aria-label={settingsOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setSettingsOpen((v) => !v)}
              className={`btn-showroom-icon backdrop-blur-md w-9 h-9 md:w-11 md:h-11 rounded-full ${
                settingsOpen ? 'is-active' : ''
              }`}
            >
              {settingsOpen ? (
                <X className="w-[18px] h-[18px] md:w-5 md:h-5" />
              ) : (
                <Menu className="w-[18px] h-[18px] md:w-5 md:h-5" />
              )}
            </button>

            {settingsOpen && (
              <div className="absolute right-0 top-[calc(100%+10px)] lg:right-1/2 lg:translate-x-1/2">
                <div
                  role="menu"
                  aria-label="Main menu and social links"
                  className="animate-menu-pop w-[min(78vw,252px)] lg:w-auto max-h-[calc(100dvh-96px)] overflow-y-auto no-scrollbar rounded-2xl bg-[#090f18]/94 lg:bg-transparent backdrop-blur-2xl lg:backdrop-blur-none shadow-[0_26px_70px_rgba(0,0,0,0.72)] lg:shadow-none ring-1 ring-inset ring-white/10 lg:ring-0 p-4 lg:p-0 flex flex-col lg:items-center"
                >
                  {/* Desktop-only first rail item: Paiho Three-Wave Emblem -> Official Website */}
                  <a
                    role="menuitem"
                    href="https://www.paiho.com/tw/"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="PAIHO Official Website"
                    aria-label="PAIHO Official Website"
                    onClick={() => setSettingsOpen(false)}
                    style={{ animationDelay: '20ms' }}
                    className="animate-menu-item btn-showroom-icon backdrop-blur-md hidden lg:inline-flex w-10 h-10 rounded-full"
                  >
                    <PaihoWaveMark idSuffix="menu-desktop" className="h-[16px] w-auto shrink-0" />
                  </a>

                  <div className="hidden lg:block my-2 w-6 h-px bg-white/12" />

                  {/* Mobile & Tablet: Minimal borderless editorial showroom list */}
                  <div className="lg:hidden">
                    <div className="px-2 pb-2 text-[9.5px] font-ui font-semibold tracking-[0.22em] uppercase text-slate-500">
                      Showrooms
                    </div>
                    <nav className="flex flex-col">
                      {BANNER_SLIDES.map((item, idx) => {
                        const isOpen = activeModalCategory === item.id;
                        const isCurrent = activeCategory === item.id && !isOpen;
                        const isActive = isOpen || isCurrent;
                        return (
                          <button
                            key={item.id}
                            role="menuitem"
                            type="button"
                            aria-current={isActive ? 'true' : undefined}
                            onClick={() => {
                              setSettingsOpen(false);
                              onSelectCategory(item.id);
                            }}
                            style={{ animationDelay: `${20 + idx * 28}ms` }}
                            className={`animate-menu-item group w-full px-2.5 py-2.5 rounded-lg flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                              isOpen
                                ? 'bg-[#1478dc]/20 text-white'
                                : isCurrent
                                ? 'bg-white/[0.05] text-white'
                                : 'text-slate-300/90 hover:bg-white/[0.04] hover:text-white active:bg-white/[0.07]'
                            }`}
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <span
                                className={`font-ui text-[10px] font-semibold tabular-nums shrink-0 transition-colors ${
                                  isActive
                                    ? 'text-[#38a0ff]'
                                    : 'text-slate-500 group-hover:text-slate-400'
                                }`}
                              >
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="font-ui text-[11.5px] font-semibold tracking-[0.09em] uppercase truncate">
                                {item.title}
                              </span>
                            </span>
                            {isActive ? (
                              <span
                                aria-hidden="true"
                                className="w-1.5 h-1.5 rounded-full bg-[#38a0ff] shadow-[0_0_8px_#38a0ff] shrink-0"
                              />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-300 shrink-0 transition-colors" />
                            )}
                          </button>
                        );
                      })}
                    </nav>

                    <div className="my-3 h-px bg-white/10" />

                    {/* Compact single horizontal bar: Official Website + 4 Social icons */}
                    <div className="flex items-center justify-between gap-1 px-0.5">
                      <a
                        role="menuitem"
                        href="https://www.paiho.com/tw/"
                        target="_blank"
                        rel="noopener noreferrer"
                        title="PAIHO Official Website"
                        aria-label="PAIHO Official Website"
                        onClick={() => setSettingsOpen(false)}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-full text-slate-300 hover:text-white hover:bg-[#1478dc]/25 transition-colors"
                      >
                        <PaihoWaveMark idSuffix="menu-mobile" className="h-[14px] w-auto shrink-0" />
                      </a>
                      {SOCIAL_LINKS.map((item) => (
                        <a
                          key={item.label}
                          role="menuitem"
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={item.label}
                          aria-label={item.label}
                          onClick={() => setSettingsOpen(false)}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-full text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
                        >
                          {item.icon}
                        </a>
                      ))}
                    </div>
                  </div>

                  {/* Desktop-only frameless vertical social icon rail */}
                  <div className="hidden lg:flex flex-col items-center gap-2">
                    {SOCIAL_LINKS.map((item, idx) => (
                      <a
                        key={`rail-${item.label}`}
                        role="menuitem"
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={item.label}
                        aria-label={item.label}
                        onClick={() => setSettingsOpen(false)}
                        style={{ animationDelay: `${60 + idx * 45}ms` }}
                        className="animate-menu-item btn-showroom-icon backdrop-blur-md inline-flex w-10 h-10 rounded-full"
                      >
                        {item.icon}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
};
