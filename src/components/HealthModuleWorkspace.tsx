import { useState } from 'react';
import {
  ArrowLeft,
  Crown,
  Lock,
  ShieldCheck,
  Sparkles,
  Upload,
  User
} from 'lucide-react';
import { DATABASE_MODULES } from '../constants/modules';
import type { CaseReporter, PartnerProfile } from '../types/auth';
import { readAndCompressImage } from '../utils/imageUpload';
import {
  buildBlurredSourceCanvas,
  compositePrivacyBlur,
  exportCanvasAsJpegDataUrl,
  loadSourceCanvas,
  paintAutoFaceMask,
  paintAutoPersonMask
} from '../utils/imagePrivacyBlur';
import { ImageBlurModal } from './ImageBlurModal';
import { ModuleSwitcherButton } from './ModuleSwitcherButton';

interface HealthModuleWorkspaceProps {
  moduleId: 'bp' | 'weight';
  currentPartner: PartnerProfile | null;
  isAdmin: boolean;
  activeLineContact: CaseReporter | null;
  onOpenModuleSwitcher: () => void;
  onBackToPortal: () => void;
  onOpenAuth: () => void;
  onOpenSettings: () => void;
  onNotify: (msg: string) => void;
}

const SAMPLE_SUMMARIES = {
  bp: [
    {
      id: 'bp-sample-1',
      title: '居家早晚血壓追蹤範例（去識別化）',
      period: '第 1 週 → 第 8 週',
      beforeValue: '146 / 94 mmHg',
      afterValue: '124 / 79 mmHg',
      privacyNote: '現場量測照已自動進行人臉／人體遮蔽並清除 EXIF'
    },
    {
      id: 'bp-sample-2',
      title: '作息與營養調整對照範例（去識別化）',
      period: '第 1 週 → 第 12 週',
      beforeValue: '152 / 96 mmHg',
      afterValue: '128 / 82 mmHg',
      privacyNote: '僅保留血壓計螢幕讀數與環境參考，人物全遮蔽'
    }
  ],
  weight: [
    {
      id: 'wt-sample-1',
      title: '體重與體脂階段變化範例（去識別化）',
      period: '第 1 週 → 第 8 週',
      beforeValue: '78.4 kg（體脂 31.2%）',
      afterValue: '71.6 kg（體脂 26.8%）',
      privacyNote: '體態照已自動執行全身人體／臉部遮蔽處理'
    },
    {
      id: 'wt-sample-2',
      title: '健康體態管理追蹤範例（去識別化）',
      period: '第 1 週 → 第 12 週',
      beforeValue: '66.2 kg（腰圍 86 cm）',
      afterValue: '59.8 kg（腰圍 77 cm）',
      privacyNote: '訪客僅見公開範例摘要，個人追蹤明細需夥伴登入'
    }
  ]
} as const;

export function HealthModuleWorkspace({
  moduleId,
  currentPartner,
  isAdmin,
  activeLineContact,
  onOpenModuleSwitcher,
  onBackToPortal,
  onOpenAuth,
  onOpenSettings,
  onNotify
}: HealthModuleWorkspaceProps) {
  const meta = DATABASE_MODULES[moduleId];
  const isAuthenticated = Boolean(currentPartner);
  const accentTextClass =
    moduleId === 'bp' ? 'text-rose-700' : 'text-indigo-700';

  const [demoPhotoUrl, setDemoPhotoUrl] = useState<string>('');
  const [isProcessingDemo, setIsProcessingDemo] = useState(false);
  const [autoMode, setAutoMode] = useState<'person' | 'face'>('person');
  const [showBlurModal, setShowBlurModal] = useState(false);

  const handleUploadDemoPhoto = async (file: File) => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    setIsProcessingDemo(true);
    try {
      const compressed = await readAndCompressImage(file);
      const sourceCanvas = await loadSourceCanvas(compressed);
      const maskCanvas = document.createElement('canvas');
      maskCanvas.width = sourceCanvas.width;
      maskCanvas.height = sourceCanvas.height;

      let detected = false;
      if (autoMode === 'person') {
        const ratio = await paintAutoPersonMask(sourceCanvas, maskCanvas);
        detected = ratio > 0.002;
      } else {
        const faces = await paintAutoFaceMask(sourceCanvas, maskCanvas);
        detected = faces > 0;
      }

      if (detected) {
        const blurred = buildBlurredSourceCanvas(sourceCanvas, 'blur', 7);
        const outCanvas = document.createElement('canvas');
        compositePrivacyBlur(outCanvas, sourceCanvas, blurred, maskCanvas);
        setDemoPhotoUrl(exportCanvasAsJpegDataUrl(outCanvas));
        onNotify(
          autoMode === 'person'
            ? '🛡️ 已自動偵測人體並完成模糊遮蔽'
            : '🛡️ 已自動偵測人臉並完成模糊遮蔽'
        );
      } else {
        setDemoPhotoUrl(compressed);
        onNotify('ℹ️ 未自動偵測到明顯人像，可點「進階塗抹微調」手動遮蔽');
      }
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : '圖片處理失敗，請重新選擇'
      );
    } finally {
      setIsProcessingDemo(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-slate-100 overflow-hidden">
      {/* 頂部導覽 */}
      <header className="relative shrink-0 bg-white border-b border-slate-200 px-3 sm:px-4 pt-[calc(0.375rem+env(safe-area-inset-top))] pb-2 flex items-center justify-between gap-2 z-30">
        <div className="flex items-center gap-2 min-w-0">
          {!isAuthenticated && (
            <button
              type="button"
              onClick={onBackToPortal}
              className="min-h-[34px] px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-black flex items-center gap-1 shrink-0 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>首頁</span>
            </button>
          )}
          <ModuleSwitcherButton
            currentModuleId={moduleId}
            isAuthenticated={isAuthenticated}
            onOpenSwitcher={onOpenModuleSwitcher}
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={currentPartner ? onOpenSettings : onOpenAuth}
            aria-label={
              currentPartner
                ? `帳號與設定（${currentPartner.name}）`
                : '夥伴登入 / 註冊'
            }
            title={
              currentPartner
                ? `${currentPartner.name}（點擊開啟帳號設定）`
                : '夥伴登入 / 註冊'
            }
            className={`relative w-9 h-9 rounded-full flex items-center justify-center border transition shrink-0 ${
              isAuthenticated
                ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
            }`}
          >
            <User className="w-4 h-4" />
            {isAdmin && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 border-2 border-white text-slate-950 flex items-center justify-center shadow-xs"
              >
                <Crown className="w-2.5 h-2.5 fill-slate-950" />
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-6">
        <div className="max-w-4xl mx-auto space-y-4 pb-6">
          {/* 權限提示列 */}
          {!isAuthenticated ? (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex items-start gap-2 min-w-0">
                <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-amber-950 font-bold leading-relaxed">
                  目前為<span className="font-black">訪客瀏覽模式</span>
                  ：僅可檢視公開去識別化範例，無法新增客戶紀錄、上傳照片或查看私有健康曲線。
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black shrink-0"
              >
                登入團隊帳號解鎖
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-emerald-950">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  已登入夥伴帳號（{currentPartner?.name}），可使用上傳自動人體模糊與進階編輯功能。
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-[10px] font-black text-emerald-700">
                雲端專用資料表建置中
              </span>
            </div>
          )}

          {/* 夥伴專用：自動人體／人臉模糊體驗與上傳預覽區 */}
          <section className="rounded-3xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-1.5">
                  <Sparkles className={`w-4 h-4 ${accentTextClass}`} />
                  <span>健康照片隱私自動模糊（前端去識別化）</span>
                </h2>
                <p className="text-[11px] font-bold text-slate-500 mt-0.5">
                  上傳圖片時自動偵測人體／人臉進行模糊並移除 EXIF，確認遮蔽後才會儲存。
                </p>
              </div>

              {isAuthenticated && (
                <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-[11px] font-black">
                  <button
                    type="button"
                    onClick={() => setAutoMode('person')}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      autoMode === 'person'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600'
                    }`}
                  >
                    自動全身人體
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoMode('face')}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      autoMode === 'face'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600'
                    }`}
                  >
                    僅模糊人臉
                  </button>
                </div>
              )}
            </div>

            {!isAuthenticated ? (
              <button
                type="button"
                onClick={onOpenAuth}
                className="w-full py-6 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 flex flex-col items-center justify-center gap-2 text-xs font-black text-slate-600 transition"
              >
                <Lock className="w-5 h-5 text-slate-400" />
                <span>此功能僅限已登入夥伴使用（點擊登入／註冊）</span>
              </button>
            ) : !demoPhotoUrl ? (
              <label className="w-full py-7 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50 flex flex-col items-center justify-center gap-2 cursor-pointer transition text-xs">
                <span className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                  <Upload className="w-5 h-5" />
                </span>
                <span className="font-black text-slate-900">
                  {isProcessingDemo
                    ? 'AI 偵測並進行隱私模糊中...'
                    : `選擇一張${meta.shortTitle}照片試用自動模糊`}
                </span>
                <span className="text-[11px] font-bold text-slate-500">
                  全程於您的裝置本機完成，原始未打碼照片不會上傳
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isProcessingDemo}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleUploadDemoPhoto(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="space-y-2.5">
                <div className="rounded-2xl bg-slate-900 overflow-hidden flex items-center justify-center max-h-80">
                  <img
                    src={demoPhotoUrl}
                    alt="隱私模糊預覽"
                    className="max-h-80 w-auto object-contain"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setDemoPhotoUrl('')}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 font-bold text-slate-700"
                  >
                    清除重試
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBlurModal(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>進階塗抹／橡皮擦微調</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* 公開見證範例區（訪客與夥伴皆可看） */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-xs font-black text-slate-700">
                公開去識別化見證範例（訪客可瀏覽）
              </h2>
              {activeLineContact?.lineUrl && (
                <a
                  href={activeLineContact.lineUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-black text-[#059640] hover:underline"
                >
                  加 {activeLineContact.name} LINE 諮詢 →
                </a>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SAMPLE_SUMMARIES[moduleId].map((sample) => (
                <div
                  key={sample.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-slate-900">
                      {sample.title}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold shrink-0">
                      {sample.period}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                      <div className="text-[10px] font-bold text-slate-500">
                        調整前
                      </div>
                      <div className="font-black text-slate-800 mt-0.5">
                        {sample.beforeValue}
                      </div>
                    </div>
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5">
                      <div className="text-[10px] font-bold text-emerald-700">
                        追蹤後
                      </div>
                      <div className="font-black text-emerald-900 mt-0.5">
                        {sample.afterValue}
                      </div>
                    </div>
                  </div>
                  <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{sample.privacyNote}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      {showBlurModal && demoPhotoUrl && (
        <ImageBlurModal
          imageUrl={demoPhotoUrl}
          onApply={(blurredDataUrl) => setDemoPhotoUrl(blurredDataUrl)}
          onClose={() => setShowBlurModal(false)}
        />
      )}
    </div>
  );
}
