import { ChevronDown, HeartPulse, Scale, Wind } from 'lucide-react';
import {
  DATABASE_MODULES,
  type DatabaseModuleId
} from '../constants/modules';

interface ModuleSwitcherButtonProps {
  currentModuleId: DatabaseModuleId;
  canSwitchModules: boolean;
  onOpenSwitcher: () => void;
}

const MODULE_ICONS: Record<DatabaseModuleId, typeof Wind> = {
  air: Wind,
  bp: HeartPulse,
  weight: Scale
};

const MODULE_BADGE_COLORS: Record<DatabaseModuleId, string> = {
  air: 'bg-sky-600 text-white',
  bp: 'bg-rose-600 text-white',
  weight: 'bg-indigo-600 text-white'
};

/**
 * 頁首左上角資料庫入口按鈕：已登入會員顯示為可點擊按鈕與向下箭頭，點擊後彈出入口列表視窗
 */
export function ModuleSwitcherButton({
  currentModuleId,
  canSwitchModules,
  onOpenSwitcher
}: ModuleSwitcherButtonProps) {
  const currentMeta = DATABASE_MODULES[currentModuleId];
  const CurrentIcon = MODULE_ICONS[currentModuleId];

  if (!canSwitchModules) {
    return (
      <div className="flex items-center gap-2 min-w-0">
        {currentModuleId !== 'air' && (
          <span
            className={`w-7 h-7 rounded-lg ${MODULE_BADGE_COLORS[currentModuleId]} flex items-center justify-center shrink-0`}
          >
            <CurrentIcon className="w-4 h-4" />
          </span>
        )}
        <h1 className="text-sm sm:text-base font-black text-slate-900 truncate">
          {currentMeta.shortTitle}
        </h1>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpenSwitcher}
      aria-haspopup="dialog"
      title="點擊切換其他資料庫入口"
      className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-[0.98] border border-slate-200 text-slate-900 flex items-center gap-1.5 min-w-0 shadow-xs transition"
    >
      {currentModuleId !== 'air' && (
        <span
          className={`w-5 h-5 rounded-md ${MODULE_BADGE_COLORS[currentModuleId]} flex items-center justify-center shrink-0`}
        >
          <CurrentIcon className="w-3.5 h-3.5" />
        </span>
      )}
      <span className="text-sm sm:text-base font-black truncate">
        {currentMeta.shortTitle}
      </span>
      <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" />
    </button>
  );
}
