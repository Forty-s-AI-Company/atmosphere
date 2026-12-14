import { useMemo, useState } from 'react';
import Lightbox from 'yet-another-react-lightbox';
import {
  Captions,
  Counter,
  Thumbnails,
  Zoom
} from 'yet-another-react-lightbox/plugins';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/captions.css';
import 'yet-another-react-lightbox/plugins/thumbnails.css';
import 'yet-another-react-lightbox/plugins/counter.css';
import type { GalleryCategory, GallerySlide } from '../types/case';

interface ImagePreviewModalProps {
  slides: GallerySlide[];
  initialUrl: string;
  initialCategory?: GalleryCategory;
  title?: string;
  onClose: () => void;
}

const CATEGORY_LABELS: Array<{ id: GalleryCategory; label: string }> = [
  { id: 'all', label: '全部照片' },
  { id: 'pm03', label: 'PM0.3 粒子' },
  { id: 'pm25_hcho', label: 'PM2.5 & 甲醛' },
  { id: 'filter', label: '濾網對比' },
  { id: 'environment', label: '空間環境' }
];

/**
 * 類 Fancybox 全圖縮放相簿（採用 MIT 開源 yet-another-react-lightbox）：
 * 支援手勢／滾輪／按鈕放大縮小、左右滑動或按鈕切換過濾前後上下張，以及依實測類型分類切換
 */
export function ImagePreviewModal({
  slides,
  initialUrl,
  initialCategory = 'all',
  title,
  onClose
}: ImagePreviewModalProps) {
  const safeSlides = useMemo<GallerySlide[]>(
    () =>
      slides.length > 0
        ? slides
        : [
            {
              src: initialUrl,
              title: title || '實測照片檢視',
              category: 'pm03',
              stageLabel: '實拍'
            }
          ],
    [slides, initialUrl, title]
  );

  const availableCategories = useMemo(() => {
    const counts: Record<GalleryCategory, number> = {
      all: safeSlides.length,
      pm03: 0,
      pm25_hcho: 0,
      filter: 0,
      environment: 0
    };
    for (const slide of safeSlides) {
      counts[slide.category] += 1;
    }
    return CATEGORY_LABELS.filter(
      (cat) => cat.id === 'all' || counts[cat.id] > 0
    ).map((cat) => ({
      ...cat,
      count: counts[cat.id]
    }));
  }, [safeSlides]);

  const resolvedInitialCategory: GalleryCategory =
    initialCategory !== 'all' &&
    safeSlides.some((s) => s.category === initialCategory)
      ? initialCategory
      : 'all';

  const [activeCategory, setActiveCategory] = useState<GalleryCategory>(
    resolvedInitialCategory
  );

  const filteredSlides = useMemo(() => {
    const list =
      activeCategory === 'all'
        ? safeSlides
        : safeSlides.filter((s) => s.category === activeCategory);
    return list.length > 0 ? list : safeSlides;
  }, [safeSlides, activeCategory]);

  const initialSlideIdx = useMemo(() => {
    const idx = filteredSlides.findIndex((s) => s.src === initialUrl);
    return idx >= 0 ? idx : 0;
  }, [filteredSlides, initialUrl]);

  const [currentIndex, setCurrentIndex] = useState(initialSlideIdx);

  const activeSlide = filteredSlides[currentIndex] ?? filteredSlides[0];
  const hasMultipleCategories = availableCategories.length > 2;

  return (
    <Lightbox
      open
      close={onClose}
      index={Math.min(currentIndex, Math.max(0, filteredSlides.length - 1))}
      slides={filteredSlides}
      plugins={[Zoom, Captions, Thumbnails, Counter]}
      on={{
        view: ({ index }) => setCurrentIndex(index)
      }}
      carousel={{
        finite: false
      }}
      zoom={{
        maxZoomPixelRatio: 4,
        zoomInMultiplier: 2,
        doubleTapDelay: 300,
        doubleClickDelay: 300,
        scrollToZoom: true
      }}
      captions={{
        descriptionTextAlign: 'center',
        descriptionMaxLines: 2
      }}
      thumbnails={{
        position: 'bottom',
        width: 64,
        height: 46,
        borderRadius: 8,
        gap: 8,
        padding: 2,
        showToggle: true
      }}
      counter={{
        container: {
          style: {
            top: 'calc(0.5rem + env(safe-area-inset-top))',
            left: '0.75rem'
          }
        }
      }}
      controller={{
        closeOnBackdropClick: true
      }}
      labels={{
        Close: '關閉全圖檢視',
        Previous: '上一張',
        Next: '下一張',
        'Zoom in': '放大圖片',
        'Zoom out': '縮小圖片'
      }}
      styles={{
        container: {
          backgroundColor: 'rgba(2, 6, 23, 0.96)'
        },
        toolbar: {
          paddingTop: 'env(safe-area-inset-top)'
        }
      }}
      render={{
        controls: () => (
          <div className="pointer-events-none fixed inset-x-0 top-[calc(3.25rem+env(safe-area-inset-top))] z-[1] flex flex-col items-center gap-1.5 px-3">
            {hasMultipleCategories && (
              <div
                role="tablist"
                aria-label="照片分類切換"
                className="pointer-events-auto inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-slate-900/90 border border-white/15 p-1 shadow-xl backdrop-blur-xs"
              >
                {availableCategories.map((cat) => {
                  const selected = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveCategory(cat.id);
                        setCurrentIndex(0);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-black whitespace-nowrap transition ${
                        selected
                          ? 'bg-emerald-500 text-white shadow-xs'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {cat.label} ({cat.count})
                    </button>
                  );
                })}
              </div>
            )}

            {activeSlide && (
              <div className="pointer-events-none inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-950/80 border border-white/15 text-[11px] font-black text-white shadow">
                <span
                  className={`w-2 h-2 rounded-full ${
                    activeSlide.stageLabel.includes('後')
                      ? 'bg-emerald-400'
                      : 'bg-rose-400'
                  }`}
                />
                <span>{activeSlide.stageLabel}</span>
                {title && (
                  <span className="text-slate-400 font-bold max-w-[140px] truncate">
                    ・{title}
                  </span>
                )}
              </div>
            )}
          </div>
        )
      }}
    />
  );
}
