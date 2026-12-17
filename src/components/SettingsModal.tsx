import { useEffect, useState, type FormEvent } from 'react';
import {
  ClipboardList,
  Copy,
  HelpCircle,
  KeyRound,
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
import {
  fetchAdminInviteCodes,
  upsertAdminInviteCode
} from '../services/authService';
import type { InviteCodeRecord, PartnerProfile } from '../types/auth';
import type { MobileOrientation, ViewportMode } from '../types/case';
import type { AuthTab } from './AuthModal';
import { blurActiveElement } from '../utils/domHelpers';
import { LineGuideModal } from './LineGuideModal';

interface SettingsModalProps {
  viewportMode: ViewportMode;
  mobileOrientation: MobileOrientation;
  tabletOrientation: MobileOrientation;
  isContainedInFrame: boolean;
  cloudReady: boolean;
  currentPartner: PartnerProfile | null;
  isAdmin?: boolean;
  myReportCount: number;
  onOpenMyReports: () => void;
  onOpenAuth: (tab: AuthTab) => void;
  onUpdateLineUrl: (rawLineUrl: string) => Promise<void>;
  onCopyShareLink: (partnerId: string) => void;
  onLogout: () => void;
  onSelectViewport: (mode: ViewportMode) => void;
  onToggleMobileOrientation: () => void;
  onToggleTabletOrientation: () => void;
  showResetSampleButton?: boolean;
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
  tabletOrientation,
  isContainedInFrame,
  cloudReady,
  currentPartner,
  isAdmin = false,
  myReportCount,
  onOpenMyReports,
  onOpenAuth,
  onUpdateLineUrl,
  onCopyShareLink,
  onLogout,
  onSelectViewport,
  onToggleMobileOrientation,
  onToggleTabletOrientation,
  showResetSampleButton = false,
  onResetDefaultCases,
  onClose
}: SettingsModalProps) {
  const [lineInput, setLineInput] = useState(currentPartner?.lineUrl ?? '');
  const [isSavingLine, setIsSavingLine] = useState(false);
  const [lineError, setLineError] = useState('');
  const [showLineGuide, setShowLineGuide] = useState(false);

  const [inviteCodes, setInviteCodes] = useState<InviteCodeRecord[]>([]);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState('');
  const [newInviteCode, setNewInviteCode] = useState('');
  const [newInviteLabel, setNewInviteLabel] = useState('');
  const [isSavingInvite, setIsSavingInvite] = useState(false);

  useEffect(() => {
    if (!isAdmin || !cloudReady) return;
    let active = true;
    setInviteLoading(true);
    setInviteError('');
    fetchAdminInviteCodes()
      .then((rows) => {
        if (active) setInviteCodes(rows);
      })
      .catch((err) => {
        if (active) {
          setInviteError(
            err instanceof Error ? err.message : '尚未啟用雲端邀請碼管理'
          );
        }
      })
      .finally(() => {
        if (active) setInviteLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, cloudReady]);

  const handleCreateInviteCode = async (e: FormEvent) => {
    e.preventDefault();
    blurActiveElement();
    if (isSavingInvite || !newInviteCode.trim()) return;
    setInviteError('');
    setIsSavingInvite(true);
    try {
      const saved = await upsertAdminInviteCode(
        newInviteCode,
        true,
        newInviteLabel
      );
      setInviteCodes((prev) => [
        saved,
        ...prev.filter((item) => item.code !== saved.code)
      ]);
      setNewInviteCode('');
      setNewInviteLabel('');
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : '新增邀請碼失敗');
    } finally {
      setIsSavingInvite(false);
    }
  };

  const handleToggleInviteCode = async (item: InviteCodeRecord) => {
    setInviteError('');
    try {
      const updated = await upsertAdminInviteCode(
        item.code,
        !item.isActive,
        item.label
      );
      setInviteCodes((prev) =>
        prev.map((row) => (row.code === updated.code ? updated : row))
      );
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : '更新邀請碼失敗');
    }
  };

  useEffect(() => {
    return () => {
      blurActiveElement();
    };
  }, []);

  const activePreset = VIEWPORT_PRESETS.find((p) => p.id === viewportMode);
  const orientationText =
    viewportMode === 'mobile'
      ? mobileOrientation === 'portrait'
        ? '390×780 (手機直式)'
        : '844×390 (手機橫式)'
      : viewportMode === 'tablet'
      ? tabletOrientation === 'portrait'
        ? '768×1024 (平板直式)'
        : '1024×720 (平板橫式)'
      : activePreset?.desc ?? '';

  const handleSaveLine = async (e: FormEvent) => {
    e.preventDefault();
    blurActiveElement();
    if (isSavingLine) return;
    setLineError('');
    setIsSavingLine(true);
    try {
      await onUpdateLineUrl(lineInput);
    } catch (error) {
      setLineError(
        error instanceof Error ? error.message : '更新 LINE 連結失敗'
      );
    } finally {
      setIsSavingLine(false);
    }
  };

  return (
    <>
      <div
        onClick={onClose}
        className={`${
          isContainedInFrame ? 'absolute inset-0' : 'fixed inset-0'
        } z-[85] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-2.5 sm:p-4`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md max-h-[90dvh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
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

          <div className="flex-1 min-h-0 p-4 space-y-4 text-xs overflow-y-auto">
            {/* 會員帳號狀態與專屬分享連結 */}
            <div className="space-y-2">
              <div className="font-black text-slate-800">會員帳號</div>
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
                        {isAdmin && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black shrink-0">
                            管理員
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-emerald-700 mt-0.5 truncate">
                        {currentPartner.lineUrl
                          ? '已設定 LINE 加好友按鈕'
                          : '尚未設定 LINE 加好友連結（右下角不顯示 LINE）'}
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onCopyShareLink(currentPartner.partnerId)}
                      className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black flex items-center justify-center gap-1.5 transition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>複製專屬分享連結</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenMyReports();
                      }}
                      className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-white hover:bg-sky-50 text-sky-800 border border-emerald-200 font-black flex items-center justify-center gap-1.5 transition"
                    >
                      <ClipboardList className="w-3.5 h-3.5 text-sky-600" />
                      <span>
                        {isAdmin
                          ? `全站紀錄管理（${myReportCount} 筆）`
                          : `我的紀錄（${myReportCount} 筆）`}
                      </span>
                    </button>
                  </div>

                  {/* 快速更新 LINE 連結 */}
                  <form
                    autoComplete="off"
                    onSubmit={handleSaveLine}
                    className="pt-2 border-t border-emerald-200/80 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="font-bold text-emerald-900">
                        個人 LINE 加好友連結
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowLineGuide(true)}
                        className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 hover:underline"
                      >
                        <HelpCircle className="w-3 h-3" />
                        <span>取得教學</span>
                      </button>
                    </div>
                    {lineError && (
                      <div className="text-[11px] font-bold text-red-600">
                        {lineError}
                      </div>
                    )}
                    <div className="flex gap-1.5">
                      <input
                        type="url"
                        name="partnerLineUrl"
                        autoComplete="off"
                        value={lineInput}
                        onChange={(e) => setLineInput(e.target.value)}
                        placeholder="https://line.me/ti/p/...（留空則隱藏）"
                        className="flex-1 min-w-0 h-[34px] px-2.5 rounded-xl border border-emerald-200 bg-white font-bold text-slate-800"
                      />
                      <button
                        type="submit"
                        disabled={isSavingLine}
                        className="h-[34px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-black shrink-0"
                      >
                        {isSavingLine ? '儲存中' : '儲存'}
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                  <div className="text-slate-600 font-bold">
                    目前為訪客瀏覽模式（僅可查看基本對比數據；登入後可查看實測備註、新增回報與取得專屬分享連結）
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
                      <span>註冊</span>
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
                      <span>登入</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 裝置顯示模擬切換（僅系統管理員可見） */}
            {isAdmin && (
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

                {viewportMode === 'tablet' && (
                  <button
                    type="button"
                    onClick={onToggleTabletOrientation}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 transition"
                  >
                    <RotateCw className="w-4 h-4" />
                    <span>
                      {tabletOrientation === 'portrait'
                        ? '直拿 ↔ 切換為平板橫放'
                        : '橫放 ↔ 切換為平板直拿'}
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* 團隊註冊邀請碼管理（僅 ADMIN 且雲端連線時可見） */}
            {isAdmin && cloudReady && (
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-black text-slate-800 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                    <span>團隊註冊邀請碼管理</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">
                    僅管理員可見
                  </span>
                </div>

                {inviteError && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] font-bold text-amber-900">
                    {inviteError}
                  </div>
                )}

                <form
                  autoComplete="off"
                  onSubmit={handleCreateInviteCode}
                  className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-1.5"
                >
                  <input
                    type="text"
                    value={newInviteCode}
                    onChange={(e) => setNewInviteCode(e.target.value)}
                    placeholder="新邀請碼（例：TW2026）"
                    className="h-[34px] px-2.5 rounded-xl border border-slate-300 bg-white font-bold uppercase text-slate-800"
                  />
                  <input
                    type="text"
                    value={newInviteLabel}
                    onChange={(e) => setNewInviteLabel(e.target.value)}
                    placeholder="備註（選填，如 12月專用）"
                    className="h-[34px] px-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-800"
                  />
                  <button
                    type="submit"
                    disabled={isSavingInvite || !newInviteCode.trim()}
                    className="h-[34px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-black shrink-0"
                  >
                    {isSavingInvite ? '新增中' : '新增/啟用'}
                  </button>
                </form>

                {inviteLoading ? (
                  <div className="text-[11px] text-slate-500 font-bold">
                    載入邀請碼中...
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {inviteCodes.map((item) => (
                      <div
                        key={item.code}
                        className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 ${
                          item.isActive
                            ? 'bg-emerald-50/70 border-emerald-200'
                            : 'bg-slate-50 border-slate-200 opacity-75'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black text-slate-900">
                              {item.code}
                            </span>
                            {item.label && (
                              <span className="text-[11px] font-bold text-slate-600 truncate">
                                {item.label}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-bold text-slate-500">
                            已註冊使用 {item.usedCount} 次
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleToggleInviteCode(item)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black border shrink-0 transition ${
                            item.isActive
                              ? 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                              : 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                          }`}
                        >
                          {item.isActive ? '停用' : '重新啟用'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 資料維護（僅系統管理員可見） */}
            {isAdmin && (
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
                {showResetSampleButton && (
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
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showLineGuide && (
        <LineGuideModal
          isContainedInFrame={isContainedInFrame}
          onClose={() => setShowLineGuide(false)}
        />
      )}
    </>
  );
}
