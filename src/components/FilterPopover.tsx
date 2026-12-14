import { ChevronDown, X } from 'lucide-react';
import { SCENARIO_OPTIONS } from '../constants/airQuality';
import type { FilterPillId, SortOption, TestScenario } from '../types/case';

interface FilterPopoverProps {
  selectedLocation: string;
  locationOptions: string[];
  selectedScenario: 'all' | TestScenario;
  sortBy: SortOption;
  activePill: FilterPillId;
  activeFilterCount: number;
  filterPills: Array<{ id: FilterPillId; label: string; count: number }>;
  onSelectLocation: (loc: string) => void;
  onSelectScenario: (scenario: 'all' | TestScenario) => void;
  onChangeSortBy: (sort: SortOption) => void;
  onSelectPill: (pill: FilterPillId) => void;
  onResetFilters: () => void;
  onClose: () => void;
}

export function FilterPopover({
  selectedLocation,
  locationOptions,
  selectedScenario,
  sortBy,
  activePill,
  activeFilterCount,
  filterPills,
  onSelectLocation,
  onSelectScenario,
  onChangeSortBy,
  onSelectPill,
  onResetFilters,
  onClose
}: FilterPopoverProps) {
  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px] z-30"
      />
      <div className="absolute top-14 right-3 left-3 sm:left-auto sm:w-[440px] max-h-[calc(100dvh-4.5rem)] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-40 space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-xs font-black text-slate-900">
            條件篩選與排序（選擇後自動縮回）
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-extrabold text-slate-500 mb-1">
              📍 實測地區
            </label>
            <div className="relative flex items-center">
              <select
                value={selectedLocation}
                onChange={(e) => {
                  onSelectLocation(e.target.value);
                  onClose();
                }}
                className="w-full min-h-[38px] appearance-none bg-slate-50 border border-slate-200 rounded-xl pl-2.5 pr-7 py-1.5 text-xs font-bold text-slate-800"
              >
                {locationOptions.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-500 mb-1">
              🔥 震撼排序
            </label>
            <div className="relative flex items-center">
              <select
                value={sortBy}
                onChange={(e) => {
                  onChangeSortBy(e.target.value as SortOption);
                  onClose();
                }}
                className="w-full min-h-[38px] appearance-none bg-slate-50 border border-slate-200 rounded-xl pl-2.5 pr-7 py-1.5 text-xs font-bold text-slate-800"
              >
                <option value="pm_desc">PM0.3 由高到低</option>
                <option value="form_desc">甲醛 由高到低</option>
                <option value="date_desc">最新實測日期</option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2 pointer-events-none" />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-extrabold text-slate-500 mb-1">
            🔬 實測情境
          </label>
          <div className="relative flex items-center">
            <select
              aria-label="實測情境篩選"
              value={selectedScenario}
              onChange={(e) => {
                onSelectScenario(e.target.value as 'all' | TestScenario);
                onClose();
              }}
              className="w-full min-h-[38px] appearance-none bg-slate-50 border border-slate-200 rounded-xl pl-2.5 pr-7 py-1.5 text-xs font-bold text-slate-800"
            >
              <option value="all">全部實測情境</option>
              {SCENARIO_OPTIONS.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.title}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2 pointer-events-none" />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-extrabold text-slate-500">
              🎯 客戶痛點快篩
            </span>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onResetFilters();
                  onClose();
                }}
                className="text-[11px] font-bold text-rose-600 hover:underline"
              >
                清除條件
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {filterPills.map((pill) => {
              const isSelected = activePill === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => {
                    onSelectPill(pill.id);
                    onClose();
                  }}
                  className={`min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{pill.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold leading-none ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-slate-500'
                    }`}
                  >
                    {pill.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
