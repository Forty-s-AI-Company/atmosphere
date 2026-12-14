import { ArrowLeft, Menu, X } from 'lucide-react';
import type { ReactNode } from 'react';

interface AppHeaderProps {
  menuOpen: boolean;
  hasLineContact: boolean;
  activeFilterCount: number;
  forceLandscape: boolean;
  titleSlot?: ReactNode;
  onBackToPortal?: () => void;
  onToggleMenu: () => void;
  onExitLandscape: () => void;
  filterPopoverSlot?: ReactNode;
  menuPopoverSlot?: ReactNode;
}

export function AppHeader({
  menuOpen,
  hasLineContact,
  activeFilterCount,
  forceLandscape,
  titleSlot,
  onBackToPortal,
  onToggleMenu,
  onExitLandscape,
  filterPopoverSlot,
  menuPopoverSlot
}: AppHeaderProps) {
  return (
    <header className="relative min-h-13 shrink-0 bg-white border-b border-slate-200 px-3 sm:px-4 pt-[calc(0.375rem+env(safe-area-inset-top))] pb-1.5 flex items-center justify-between gap-2 z-30">
      <div className="flex items-center gap-2 min-w-0">
        {onBackToPortal && (
          <button
            type="button"
            onClick={onBackToPortal}
            aria-label="返回資料庫入口首頁"
            title="返回資料庫入口首頁"
            className="min-h-[32px] px-2 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-black flex items-center gap-1 shrink-0 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>首頁</span>
          </button>
        )}
        {titleSlot ?? (
          <h1 className="text-sm sm:text-base font-black text-slate-900 truncate">
            空氣品質檢測+
          </h1>
        )}
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {forceLandscape && (
          <button
            type="button"
            onClick={onExitLandscape}
            className="min-h-[36px] px-2.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs font-extrabold flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>退出橫向</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMenu}
          aria-label="開啟功能選單"
          aria-expanded={menuOpen}
          title="功能選單"
          className={`relative min-h-[36px] min-w-[36px] px-2 py-1.5 rounded-xl flex items-center justify-center transition shadow-xs ${
            menuOpen
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
          }`}
        >
          {menuOpen ? (
            <X className="w-4 h-4" />
          ) : (
            <Menu className="w-4 h-4" />
          )}
          {!menuOpen && activeFilterCount > 0 ? (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black leading-none flex items-center justify-center ring-2 ring-white"
            >
              {activeFilterCount}
            </span>
          ) : (
            hasLineContact &&
            !menuOpen && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#06C755] ring-2 ring-white"
              />
            )
          )}
        </button>
      </div>

      {filterPopoverSlot}
      {menuPopoverSlot}
    </header>
  );
}
