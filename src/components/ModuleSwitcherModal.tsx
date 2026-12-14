import { useEffect } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  HeartPulse,
  LayoutGrid,
  Scale,
  Wind,
  X
} from 'lucide-react';
import { MODULE_LIST, type DatabaseModuleId } from '../constants/modules';
import { blurActiveElement } from '../utils/domHelpers';

interface ModuleSwitcherModalProps {
  currentModuleId: DatabaseModuleId;
  isAdmin: boolean;
  isContainedInFrame: boolean;
  onSelectModule: (moduleId: DatabaseModuleId) => void;
  onBackToPortal: () => void;
  onClose: () => void;
}

const MODULE_ICONS: Record<DatabaseModuleId, typeof Wind> = {
  air: Wind,
  bp: HeartPulse,
  weight: Scale
};

const MODULE_COLORS: Record<
  DatabaseModuleId,
  { iconBg: string; activeCard: string; hoverCard: string }
> = {
  air: {
    iconBg: 'bg-sky-600 text-white',
    activeCard: 'bg-sky-50/80 border-sky-400',
    hoverCard: 'hover:bg-sky-50/40 hover:border-sky-300'
  },
  bp: {
    iconBg: 'bg-rose-600 text-white',
    activeCard: 'bg-rose-50/80 border-rose-400',
    hoverCard: 'hover:bg-rose-50/40 hover:border-rose-300'
  },
  weight: {
    iconBg: 'bg-indigo-600 text-white',
    activeCard: 'bg-indigo-50/80 border-indigo-400',
    hoverCard: 'hover:bg-indigo-50/40 hover:border-indigo-300'
  }
};

/**
 * 會員點擊 Header 左上角入口按鈕後彈出的切換視窗
 */
export function ModuleSwitcherModal({
  currentModuleId,
  isAdmin,
  isContainedInFrame,
  onSelectModule,
  onBackToPortal,
  onClose
}: ModuleSwitcherModalProps) {
  useEffect(() => {
    return () => {
      blurActiveElement();
    };
  }, []);

  const visibleModules = MODULE_LIST.filter(
    (mod) => mod.id === 'air' || isAdmin
  );

  return (
    <div
      onClick={onClose}
      className={`${
        isContainedInFrame ? 'absolute inset-0' : 'fixed inset-0'
      } z-[87] bg-slate-950/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-2.5 sm:p-4`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="選擇入口"
        className="w-full max-w-md max-h-[88dvh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
      >
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <span className="text-sm font-black">樂活團隊檢測+</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉切換視窗"
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 space-y-2.5">
          {visibleModules.map((mod) => {
            const Icon = MODULE_ICONS[mod.id];
            const palette = MODULE_COLORS[mod.id];
            const isCurrent = mod.id === currentModuleId;

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  onClose();
                  if (!isCurrent) {
                    onSelectModule(mod.id);
                  }
                }}
                className={`w-full min-h-[72px] px-4 py-3 rounded-2xl border-2 text-left flex items-center gap-3.5 transition ${
                  isCurrent
                    ? `${palette.activeCard} shadow-xs`
                    : `bg-white border-slate-200 ${palette.hoverCard}`
                }`}
              >
                <span
                  className={`w-12 h-12 rounded-2xl ${palette.iconBg} flex items-center justify-center shrink-0 shadow-sm`}
                >
                  <Icon className="w-6 h-6" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-base font-black text-slate-900">
                    {mod.title}
                  </span>
                  <span className="block text-[11px] font-bold text-slate-500 mt-0.5 truncate">
                    {mod.subtitle}
                  </span>
                </span>

                {isCurrent ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        <div className="px-3.5 sm:px-4 py-3 bg-slate-50 border-t border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onBackToPortal();
            }}
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black flex items-center justify-center gap-2 shadow-xs transition"
          >
            <LayoutGrid className="w-4 h-4 text-emerald-400" />
            <span>回到首頁</span>
          </button>
        </div>
      </div>
    </div>
  );
}
