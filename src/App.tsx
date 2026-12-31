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
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#060911] text-white">
      {/* Real 3DVista Main Showroom Ambient Background */}
      <img
        src={import.meta.env.BASE_URL + '3dvista/media/album_9F9BF033_A677_BA21_41D5_C9DE058909D1_0.webp'}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none opacity-80 scale-[1.02]"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 78% 66% at 50% 48%, rgba(8, 16, 30, 0.18) 0%, rgba(4, 8, 15, 0.78) 100%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(4, 8, 16, 0.62) 0%, rgba(4, 8, 16, 0.05) 20%, rgba(4, 8, 16, 0.08) 78%, rgba(4, 8, 16, 0.72) 100%)',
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
        className="relative z-10 w-full h-[100dvh] pt-[84px] pb-[60px] md:pt-[100px] md:pb-[70px] flex items-center justify-center"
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
