import {
  Activity,
  ChevronDown,
  ClipboardList,
  LogIn,
  Menu,
  SlidersHorizontal,
  X
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { PartnerProfile } from '../types/auth';

interface AppHeaderProps {
  isCompactDevice: boolean;
  filterPopoverOpen: boolean;
  menuOpen: boolean;
  hasLineContact: boolean;
  activeFilterCount: number;
  forceLandscape: boolean;
  currentPartner: PartnerProfile | null;
  isAdmin?: boolean;
  myReportCount: number;
  onOpenAuth: () => void;
  onOpenMyReports: () => void;
  onToggleFilterPopover: () => void;
  onToggleMenu: () => void;
  onExitLandscape: () => void;
  filterPopoverSlot?: ReactNode;
  menuPopoverSlot?: ReactNode;
}

export function AppHeader({
  isCompactDevice,
  filterPopoverOpen,
  menuOpen,
  hasLineContact,
  activeFilterCount,
  forceLandscape,
  currentPartner,
  isAdmin = false,
  myReportCount,
  onOpenAuth,
  onOpenMyReports,
  onToggleFilterPopover,
  onToggleMenu,
  onExitLandscape,
  filterPopoverSlot,
  menuPopoverSlot
}: AppHeaderProps) {
  return (
    <header className="relative min-h-13 shrink-0 bg-white border-b border-slate-200 px-3 sm:px-4 pt-[calc(0.375rem+env(safe-area-inset-top))] pb-1.5 flex items-center justify-between gap-2 z-30">
      <div className="flex items-center gap-2 min-w-0">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-600 text-white text-[11px] font-black tracking-wide shrink-0">
          <Activity className="w-3.5 h-3.5" />
          實測資料庫
        </span>
        <h1 className="text-sm sm:text-base font-black text-slate-900 truncate">
          空氣清淨機出風口實測見證
        </h1>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {currentPartner ? (
          <button
            type="button"
            onClick={onOpenMyReports}
            title={isAdmin ? '系統管理員：管理全站實測紀錄' : '管理我的實測上傳紀錄'}
            className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-extrabold flex items-center gap-1 shadow-xs transition ${
              isAdmin
                ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200'
            }`}
          >
            <ClipboardList
              className={`w-3.5 h-3.5 shrink-0 ${
                isAdmin ? 'text-amber-700' : 'text-sky-600'
              }`}
            />
            <span className="hidden sm:inline">
              {isAdmin ? '全站管理' : '我的上傳'}
            </span>
            <span className="sm:hidden">{isAdmin ? '管理' : '我的'}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-white text-[10px] font-black leading-none ${
                isAdmin ? 'bg-amber-600' : 'bg-sky-600'
              }`}
            >
              {myReportCount}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            title="登入夥伴帳號或切換身分"
            className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center gap-1 shadow-xs transition"
          >
            <LogIn className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="hidden sm:inline">夥伴登入</span>
            <span className="sm:hidden">登入</span>
          </button>
        )}

        {isCompactDevice && (
          <button
            type="button"
            onClick={onToggleFilterPopover}
            className={`min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition shadow-xs ${
              filterPopoverOpen || activeFilterCount > 0
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">條件篩選與排序</span>
            <span className="sm:hidden">篩選</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black leading-none">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                filterPopoverOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        )}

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
          {hasLineContact && !menuOpen && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#06C755] ring-2 ring-white"
            />
          )}
        </button>
      </div>

      {filterPopoverSlot}
      {menuPopoverSlot}
    </header>
  );
}
