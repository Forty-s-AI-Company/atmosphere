import {
  ClipboardList,
  LayoutGrid,
  LogIn,
  Plus,
  Settings,
  SlidersHorizontal,
  X
} from 'lucide-react';
import type { CaseReporter, PartnerProfile } from '../types/auth';

function LineBrandIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
    </svg>
  );
}

interface HeaderMenuPopoverProps {
  activeLineContact: CaseReporter | null;
  currentPartner: PartnerProfile | null;
  isAdmin?: boolean;
  isCompactDevice: boolean;
  activeFilterCount: number;
  myReportCount: number;
  onOpenFilter: () => void;
  onOpenMyReports: () => void;
  onAddReport: () => void;
  onOpenAuth: () => void;
  onOpenSettings: () => void;
  onBackToPortal?: () => void;
  onClose: () => void;
}

/**
 * 頁首漢堡條展開選單：收納 LINE 聯絡、條件篩選、我的上傳、新增實測回報與顯示／系統設定
 */
export function HeaderMenuPopover({
  activeLineContact,
  currentPartner,
  isAdmin = false,
  isCompactDevice,
  activeFilterCount,
  myReportCount,
  onOpenFilter,
  onOpenMyReports,
  onAddReport,
  onOpenAuth,
  onOpenSettings,
  onBackToPortal,
  onClose
}: HeaderMenuPopoverProps) {
  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px] z-30"
      />
      <div
        role="menu"
        aria-label="功能選單"
        className="absolute top-14 right-3 w-64 max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-4.5rem)] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-slate-200 p-2.5 z-40 space-y-2"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-1 pb-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-xs font-black text-slate-900 truncate">
              {currentPartner
                ? `${currentPartner.name}（${currentPartner.partnerId}）`
                : '訪客瀏覽模式'}
            </span>
            {isAdmin && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black shrink-0">
                管理員
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉功能選單"
            className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          {activeLineContact?.lineUrl && (
            <a
              href={activeLineContact.lineUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              aria-label={`加入 ${activeLineContact.name} 的 LINE 好友`}
              title={`加入 ${activeLineContact.name} LINE 好友`}
              className="w-full px-2.5 py-2 rounded-xl bg-[#06C755]/10 hover:bg-[#06C755]/20 active:scale-[0.99] border border-[#06C755]/30 flex items-center gap-2.5 transition"
            >
              <span className="w-9 h-9 rounded-full bg-[#06C755] text-white flex items-center justify-center shrink-0 shadow-xs">
                <LineBrandIcon className="w-5 h-5" />
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block text-xs font-black text-slate-900 truncate">
                  加入 {activeLineContact.name} LINE 好友
                </span>
                <span className="block text-[11px] font-bold text-[#059640]">
                  點擊開啟 LINE 聯絡
                </span>
              </span>
            </a>
          )}

          {isCompactDevice && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFilter();
              }}
              aria-label="條件篩選與排序"
              className="w-full px-2.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 active:scale-[0.99] border border-slate-200 flex items-center gap-2.5 transition"
            >
              <span className="w-9 h-9 rounded-full bg-slate-800 text-white flex items-center justify-center shrink-0 shadow-xs">
                <SlidersHorizontal className="w-4 h-4" />
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="flex items-center gap-1.5 text-xs font-black text-slate-900">
                  <span>條件篩選與排序</span>
                  {activeFilterCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black leading-none">
                      {activeFilterCount}
                    </span>
                  )}
                </span>
                <span className="block text-[11px] font-bold text-slate-500">
                  地區・實測情境・排序
                </span>
              </span>
            </button>
          )}

          {currentPartner && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMyReports();
              }}
              aria-label={isAdmin ? '全站實測紀錄管理' : '我的實測上傳紀錄'}
              className={`w-full px-2.5 py-2 rounded-xl active:scale-[0.99] border flex items-center gap-2.5 transition ${
                isAdmin
                  ? 'bg-amber-50 hover:bg-amber-100 border-amber-200'
                  : 'bg-sky-50 hover:bg-sky-100 border-sky-200'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-full text-white flex items-center justify-center shrink-0 shadow-xs ${
                  isAdmin ? 'bg-amber-600' : 'bg-sky-600'
                }`}
              >
                <ClipboardList className="w-4 h-4" />
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="flex items-center gap-1.5 text-xs font-black text-slate-900">
                  <span>{isAdmin ? '全站管理' : '我的上傳'}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-white text-[10px] font-black leading-none ${
                      isAdmin ? 'bg-amber-600' : 'bg-sky-600'
                    }`}
                  >
                    {myReportCount}
                  </span>
                </span>
                <span
                  className={`block text-[11px] font-bold ${
                    isAdmin ? 'text-amber-800' : 'text-sky-700'
                  }`}
                >
                  {isAdmin
                    ? '檢視、編輯或刪除全站紀錄'
                    : '觀看、編輯或刪除我的紀錄'}
                </span>
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onAddReport();
            }}
            aria-label="新增實測回報"
            title="新增實測回報"
            className="w-full px-2.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 active:scale-[0.99] border border-emerald-200 flex items-center gap-2.5 transition"
          >
            <span className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Plus className="w-5 h-5 stroke-[2.75]" />
            </span>
            <span className="min-w-0 flex-1 text-left">
              <span className="flex items-center gap-1.5 text-xs font-black text-slate-900">
                <span>新增實測回報</span>
                {!currentPartner && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-black">
                    需登入
                  </span>
                )}
              </span>
              <span className="block text-[11px] font-bold text-emerald-700">
                上傳儀器照與實測數據
              </span>
            </span>
          </button>

          {!currentPartner && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              aria-label="夥伴登入或註冊"
              className="w-full px-2.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 active:scale-[0.99] border border-sky-200 flex items-center gap-2.5 transition"
            >
              <span className="w-9 h-9 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <LogIn className="w-4 h-4" />
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block text-xs font-black text-slate-900">
                  夥伴登入 / 註冊
                </span>
                <span className="block text-[11px] font-bold text-sky-700">
                  解鎖備註檢視、回報與管理
                </span>
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            aria-label="開啟設定"
            title="顯示與系統設定"
            className="w-full px-2.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 active:scale-[0.99] border border-slate-200 flex items-center gap-2.5 transition"
          >
            <span className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Settings className="w-4 h-4" />
            </span>
            <span className="min-w-0 flex-1 text-left">
              <span className="block text-xs font-black text-slate-900">
                顯示與系統設定
              </span>
              <span className="block text-[11px] font-bold text-slate-500">
                {isAdmin ? '帳號・LINE 連結・裝置畫面' : '帳號・LINE 連結'}
              </span>
            </span>
          </button>

          {onBackToPortal && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onBackToPortal();
              }}
              aria-label="切換其他資料庫（回首頁）"
              className="w-full px-2.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 active:scale-[0.99] border border-slate-200 flex items-center gap-2.5 transition"
            >
              <span className="w-9 h-9 rounded-full bg-slate-700 text-white flex items-center justify-center shrink-0 shadow-xs">
                <LayoutGrid className="w-4 h-4" />
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block text-xs font-black text-slate-900">
                  切換其他資料庫
                </span>
                <span className="block text-[11px] font-bold text-slate-500">
                  {isAdmin
                    ? '回入口選擇空氣／高血壓／體重'
                    : '返回資料庫入口首頁'}
                </span>
              </span>
            </button>
          )}
        </div>
      </div>
    </>
  );
}
