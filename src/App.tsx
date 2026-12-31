/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback } from 'react';
import { CategoryId } from './data/showroomData';
import { CoverFlowBanner } from './components/CoverFlowBanner';
import { TopOverlay } from './components/TopOverlay';
import { BottomMenuDock } from './components/BottomMenuDock';
import { ThreeShowroomModal } from './components/ThreeShowroomModal';

export default function App() {
  const [activeSlideCategory, setActiveSlideCategory] =
    useState<CategoryId>('THE_STORY');
  const [modalCategory, setModalCategory] = useState<CategoryId | null>(null);

  const handleEnterCategory = useCallback((id: CategoryId) => {
    setActiveSlideCategory(id);
    setModalCategory(id);
  }, []);

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#0a1019] text-slate-100">
      {/* Deep Obsidian-Slate Architectural Studio Cyclorama */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, #0b121d 0%, #101927 42%, #131e2e 73%, #090e16 74%, #070b11 100%)',
        }}
      />

      {/* Overhead studio dome key-light separating center & flanking cards cleanly */}
      <div
        aria-hidden="true"
        className="animate-studio-breathe absolute inset-0 pointer-events-none will-change-transform"
        style={{
          background:
            'radial-gradient(ellipse 74% 58% at 50% 38%, rgba(22, 114, 210, 0.34) 0%, rgba(16, 52, 98, 0.2) 48%, rgba(7, 11, 17, 0) 78%)',
        }}
      />

      {/* Subtle flanking rim uplights so left/right cards stay legible & dimensional */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 32% 48% at 10% 52%, rgba(56, 160, 255, 0.14) 0%, transparent 72%), radial-gradient(ellipse 32% 48% at 90% 52%, rgba(56, 160, 255, 0.14) 0%, transparent 72%)',
        }}
      />

      {/* Precision engineering crosshair blueprint matrix fading cleanly into darkness */}
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-[74%] pointer-events-none opacity-65"
        style={{
          maskImage:
            'radial-gradient(ellipse 84% 82% at 50% 46%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.35) 60%, transparent 96%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 84% 82% at 50% 46%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.35) 60%, transparent 96%)',
        }}
      >
        <defs>
          <pattern
            id="paiho-tech-grid"
            width="80"
            height="80"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 40 0 V 80 M 0 40 H 80"
              fill="none"
              stroke="rgba(127, 196, 255, 0.065)"
              strokeWidth="1"
            />
            <path
              d="M 40 35 V 45 M 35 40 H 45"
              fill="none"
              stroke="rgba(127, 196, 255, 0.24)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#paiho-tech-grid)" />
      </svg>

      {/* Ultra-fine micro-dot texture along upper studio wall for tactile machined depth */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[73%] pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(rgba(226, 232, 240, 0.08) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
          maskImage:
            'linear-gradient(180deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.55) 65%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(180deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.55) 65%, transparent 100%)',
        }}
      />

      {/* Quiet vertical architectural light pilasters framing the stage */}
      <div
        aria-hidden="true"
        className="hidden md:block absolute top-[14%] bottom-[27%] left-[3%] w-px bg-gradient-to-b from-transparent via-[#7fc4ff]/16 to-transparent pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="hidden md:block absolute top-[14%] bottom-[27%] right-[3%] w-px bg-gradient-to-b from-transparent via-[#7fc4ff]/16 to-transparent pointer-events-none"
      />

      {/* Brushed architectural horizon glow separating back wall & receding floor */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-[73.2%] h-px pointer-events-none overflow-hidden bg-gradient-to-r from-transparent via-[#38a0ff]/42 to-transparent"
      >
        <div className="animate-horizon-glint h-full w-1/3 bg-gradient-to-r from-transparent via-[#7fc4ff]/75 to-transparent" />
      </div>
      <div
        aria-hidden="true"
        className="absolute left-1/2 -translate-x-1/2 top-[72.6%] w-[64%] h-3 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(56, 160, 255, 0.22) 0%, transparent 72%)',
        }}
      />

      {/* Receding dark studio perspective floor grid */}
      <div
        aria-hidden="true"
        className="absolute inset-x-[-15%] top-[73.2%] bottom-[-12%] overflow-hidden pointer-events-none"
      >
        <div className="studio-floor-plane w-full h-[220%]" />
      </div>

      {/* Subtle corner architectural hairlines anchoring viewport edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10"
      >
        <div className="hidden lg:block absolute top-6 left-[3%] w-5 h-px bg-[#7fc4ff]/25" />
        <div className="hidden lg:block absolute top-6 right-[3%] w-5 h-px bg-[#7fc4ff]/25" />
      </div>

      {/* Soft perimeter vignette keeping visual focus locked on the showcase */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 92% 86% at 50% 48%, transparent 52%, rgba(4, 7, 12, 0.62) 100%)',
        }}
      />

      {/* Top Left Static Sticker & Top Right Unified Menu */}
      <TopOverlay
        activeCategory={activeSlideCategory}
        activeModalCategory={modalCategory}
        onSelectCategory={handleEnterCategory}
      />

      {/* Center Hero 3D Perspective Carousel Banner */}
      <section
        aria-label="Showroom category carousel"
        className="animate-exec-stage relative z-10 w-full h-[100dvh] pt-[86px] pb-[18px] md:pt-[92px] lg:pb-[66px] flex items-center justify-center"
      >
        <CoverFlowBanner
          activeCategory={activeSlideCategory}
          onSlideChange={setActiveSlideCategory}
          onEnterCategory={handleEnterCategory}
          paused={modalCategory !== null}
        />
      </section>

      {/* Bottom 3DVista-style Menu Dock (Minimal on mobile/tablet, full 3-zone on desktop) */}
      <BottomMenuDock
        activeCategory={activeSlideCategory}
        activeModalCategory={modalCategory}
        onSelectCategory={handleEnterCategory}
      />

      {/* 3D Interactive Showroom / Orbit Exhibit Modal */}
      {modalCategory && (
        <ThreeShowroomModal
          categoryId={modalCategory}
          onClose={() => setModalCategory(null)}
        />
      )}
    </main>
  );
}
