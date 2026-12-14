import {
  ChevronRight,
  Crown,
  HeartPulse,
  Scale,
  User,
  Wind
} from 'lucide-react';
import {
  DATABASE_MODULES,
  type DatabaseModuleId
} from '../constants/modules';
import type { CaseReporter, PartnerProfile } from '../types/auth';

interface PortalHomePageProps {
  currentPartner: PartnerProfile | null;
  isAdmin: boolean;
  activeLineContact: CaseReporter | null;
  airCaseCount?: number;
  isSyncingAirCases?: boolean;
  onSelectModule: (moduleId: DatabaseModuleId) => void;
  onOpenAuth: () => void;
  onOpenSettings: () => void;
}

export function PortalHomePage({
  currentPartner,
  isAdmin,
  activeLineContact,
  airCaseCount = 0,
  isSyncingAirCases = false,
  onSelectModule,
  onOpenAuth,
  onOpenSettings
}: PortalHomePageProps) {
  const isAuthenticated = Boolean(currentPartner);
  const airMeta = DATABASE_MODULES.air;
  const bpMeta = DATABASE_MODULES.bp;
  const weightMeta = DATABASE_MODULES.weight;

  const handleAccountClick = () => {
    if (isAuthenticated) {
      onOpenSettings();
      return;
    }
    onOpenAuth();
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-slate-100 overflow-hidden">
      {/* 精簡頂部列 */}
      <header className="shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 pt-[calc(0.625rem+env(safe-area-inset-top))] pb-3 flex items-center justify-between gap-3">
        <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight truncate">
          樂活團隊檢測+
        </h1>

        <button
          type="button"
          onClick={handleAccountClick}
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
          className={`relative w-10 h-10 rounded-full flex items-center justify-center border transition shrink-0 ${
            isAuthenticated
              ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800'
              : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
          }`}
        >
          <User className="w-5 h-5" />
          {isAdmin && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-400 border-2 border-white text-slate-950 flex items-center justify-center shadow-xs"
            >
              <Crown className="w-3 h-3 fill-slate-950" />
            </span>
          )}
        </button>
      </header>

      {/* 滿版主入口按鈕區 */}
      <main className="flex-1 min-h-0 flex flex-col p-3.5 sm:p-6">
        <div className="w-full max-w-2xl mx-auto flex-1 min-h-0 flex flex-col gap-3 sm:gap-4">
          {activeLineContact && !currentPartner && (
            <div className="shrink-0 rounded-2xl bg-white border border-slate-200 px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-700 truncate">
                推薦夥伴：{activeLineContact.name}
              </span>
              {activeLineContact.lineUrl && (
                <a
                  href={activeLineContact.lineUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-[#06C755] text-white font-black text-[11px] shrink-0"
                >
                  LINE 聯絡
                </a>
              )}
            </div>
          )}

          {/* 空氣品質 */}
          <button
            type="button"
            onClick={() => onSelectModule('air')}
            className={`w-full ${
              isAdmin ? 'flex-1' : 'flex-1 max-h-64'
            } min-h-[112px] rounded-3xl bg-white hover:bg-sky-50/40 active:scale-[0.99] border-2 border-slate-200 hover:border-sky-400 px-5 sm:px-7 py-4 shadow-xs hover:shadow-md flex items-center justify-between gap-4 text-left transition group`}
          >
            <div className="flex items-center gap-4 min-w-0">
              <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Wind className="w-7 h-7 sm:w-8 sm:h-8" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {airMeta.title}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-black shrink-0 ${
                      airCaseCount > 0
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {isSyncingAirCases && airCaseCount === 0
                      ? '同步中...'
                      : airCaseCount > 0
                      ? `${airCaseCount} 筆紀錄`
                      : '目前無記錄'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-500 mt-1 line-clamp-2">
                  {airMeta.subtitle}
                </p>
              </div>
            </div>
            <ChevronRight className="w-6 h-6 text-slate-400 group-hover:text-sky-600 group-hover:translate-x-0.5 shrink-0 transition" />
          </button>

          {/* 高血壓 & 體態管理（目前僅系統管理員可見） */}
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => onSelectModule('bp')}
                className="w-full flex-1 min-h-[112px] rounded-3xl bg-white hover:bg-rose-50/40 active:scale-[0.99] border-2 border-slate-200 hover:border-rose-400 px-5 sm:px-7 py-4 shadow-xs hover:shadow-md flex items-center justify-between gap-4 text-left transition group"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <HeartPulse className="w-7 h-7 sm:w-8 sm:h-8" />
                  </span>
                  <div className="min-w-0">
                    <span className="block text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      {bpMeta.title}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-slate-500 mt-1 line-clamp-2">
                      {bpMeta.subtitle}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-6 h-6 text-slate-400 group-hover:text-rose-600 group-hover:translate-x-0.5 shrink-0 transition" />
              </button>

              <button
                type="button"
                onClick={() => onSelectModule('weight')}
                className="w-full flex-1 min-h-[112px] rounded-3xl bg-white hover:bg-indigo-50/40 active:scale-[0.99] border-2 border-slate-200 hover:border-indigo-400 px-5 sm:px-7 py-4 shadow-xs hover:shadow-md flex items-center justify-between gap-4 text-left transition group"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Scale className="w-7 h-7 sm:w-8 sm:h-8" />
                  </span>
                  <div className="min-w-0">
                    <span className="block text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      {weightMeta.title}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-slate-500 mt-1 line-clamp-2">
                      {weightMeta.subtitle}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-6 h-6 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 shrink-0 transition" />
              </button>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
