import {
  ClipboardList,
  Laptop,
  LogIn,
  LogOut,
  Maximize2,
  Monitor,
  RotateCcw,
  RotateCw,
  Settings,
  Smartphone,
  Tablet,
  UserCheck,
  UserPlus,
  X
} from 'lucide-react';
import { VIEWPORT_PRESETS } from '../constants/airQuality';
import type { PartnerProfile } from '../types/auth';
import type { MobileOrientation, ViewportMode } from '../types/case';
import type { AuthTab } from './AuthModal';

interface SettingsModalProps {
  viewportMode: ViewportMode;
  mobileOrientation: MobileOrientation;
  isContainedInFrame: boolean;
  cloudReady: boolean;
  currentPartner: PartnerProfile | null;
  myReportCount: number;
  onOpenMyReports: () => void;
  onOpenAuth: (tab: AuthTab) => void;
  onLogout: () => void;
  onSelectViewport: (mode: ViewportMode) => void;
  onToggleMobileOrientation: () => void;
  onResetDefaultCases: () => void;
  onClose: () => void;
}

const VIEWPORT_ICONS: Record<ViewportMode, typeof Maximize2> = {
  auto: Maximize2,
  mobile: Smartphone,
  tablet: Tablet,
  laptop: Laptop,
  desktop: Monitor
};

export function SettingsModal({
  viewportMode,
  mobileOrientation,
  isContainedInFrame,
  cloudReady,
  currentPartner,
  myReportCount,
  onOpenMyReports,
  onOpenAuth,
  onLogout,
  onSelectViewport,
  onToggleMobileOrientation,
  onResetDefaultCases,
  onClose
}: SettingsModalProps) {
  const activePreset = VIEWPORT_PRESETS.find((p) => p.id === viewportMode);
  const orientationText =
    viewportMode === 'mobile'
      ? mobileOrientation === 'portrait'
        ? '390×780 (手機直式)'
        : '844×390 (手機橫式)'
      : activePreset?.desc ?? '';

  return (
    <div
      onClick={onClose}
      className={`${
        isContainedInFrame ? 'absolute inset-0' : 'fixed inset-0'
      } z-[85] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-2.5 sm:p-4`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
      >
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="text-sm font-black">顯示與系統設定</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉設定"
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs overflow-y-auto">
          {/* 夥伴帳號狀態 */}
          <div className="space-y-2">
            <div className="font-black text-slate-800">夥伴帳號</div>
            {currentPartner ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-black text-emerald-900">
                      <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="truncate">{currentPartner.name}</span>
                      <span className="px-1.5 py-0.5 rounded bg-white text-emerald-700 border border-emerald-200 text-[10px] font-mono">
                        {currentPartner.partnerId}
                      </span>
                    </div>
                    <div className="text-[11px] text-emerald-700 mt-0.5 truncate">
                      {currentPartner.lineUrl
                        ? '已綁定個人 LINE 加好友連結'
                        : '未填寫 LINE 加好友連結'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-red-50 text-slate-700 hover:text-red-600 border border-slate-200 font-bold flex items-center gap-1 shrink-0 transition"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>登出</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMyReports();
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 text-sky-800 border border-emerald-200 font-black flex items-center justify-center gap-1.5 transition"
                >
                  <ClipboardList className="w-3.5 h-3.5 text-sky-600" />
                  <span>管理我的實測紀錄（{myReportCount} 筆）</span>
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                <div className="text-slate-600 font-bold">
                  尚未登入夥伴帳號（註冊或登入後即可發布實測紀錄）
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('register');
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black flex items-center justify-center gap-1.5 transition"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>夥伴註冊</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('login');
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black flex items-center justify-center gap-1.5 transition"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>夥伴登入</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 裝置顯示模擬切換 */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-black text-slate-800">裝置預覽模式</span>
              <span className="text-[11px] font-mono text-slate-500">
                {orientationText}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {VIEWPORT_PRESETS.map((preset) => {
                const Icon = VIEWPORT_ICONS[preset.id];
                const isActive = viewportMode === preset.id;

                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectViewport(preset.id)}
                    className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${
                      isActive
                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>

            {viewportMode === 'mobile' && (
              <button
                type="button"
                onClick={onToggleMobileOrientation}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 transition"
              >
                <RotateCw className="w-4 h-4" />
                <span>
                  {mobileOrientation === 'portrait'
                    ? '直拿 ↔ 切換為手機橫放'
                    : '橫放 ↔ 切換為手機直拿'}
                </span>
              </button>
            )}
          </div>

          {/* 資料維護 */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-black text-slate-800">資料庫管理</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                  cloudReady
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {cloudReady ? 'Supabase 雲端同步中' : '本機暫存模式'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onResetDefaultCases();
                onClose();
              }}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center justify-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>還原預設示範資料庫</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
