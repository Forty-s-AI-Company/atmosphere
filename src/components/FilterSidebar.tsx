import { ArrowUpDown, ChevronDown, Layers, MapPin } from 'lucide-react';
import { AIR_QUALITY_THRESHOLDS, SCENARIO_OPTIONS } from '../constants/airQuality';
import type { FilterPillId, SortOption, TestScenario } from '../types/case';

interface FilterSidebarProps {
  databaseStats: { totalCount: number; exceededRate: number };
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
}

export function FilterSidebar({
  databaseStats,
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
  onResetFilters
}: FilterSidebarProps) {
  return (
    <aside className="w-[280px] shrink-0 bg-white border-r border-slate-200 p-4 flex flex-col justify-between overflow-y-auto">
      <div className="space-y-4">
        {/* 資料庫即時實測統計（由案例動態計算，非寫死常數） */}
        <div className="rounded-2xl bg-slate-900 text-white p-3.5">
          <div className="text-[11px] font-bold text-sky-400">
            實測見證資料庫統計
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <div>
              <span className="text-2xl font-black">
                {databaseStats.totalCount}
              </span>
              <span className="text-xs text-slate-300 ml-1">筆案例</span>
            </div>
            <div className="text-right">
              <span className="text-xl font-black text-rose-400">
                {databaseStats.exceededRate}%
              </span>
              <span className="text-[11px] text-slate-300 ml-1">實測超標</span>
            </div>
          </div>
        </div>

        {/* 地區篩選 */}
        <div>
          <label className="block text-[11px] font-extrabold text-slate-500 mb-1.5">
            📍 實測地區篩選
          </label>
          <div className="relative flex items-center">
            <MapPin className="w-4 h-4 text-red-600 absolute left-3 pointer-events-none" />
            <select
              value={selectedLocation}
              onChange={(e) => onSelectLocation(e.target.value)}
              className="w-full min-h-[38px] appearance-none bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-1.5 text-xs font-bold text-slate-800"
            >
              {locationOptions.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 pointer-events-none" />
          </div>
        </div>

        {/* 實測情境篩選 */}
        <div>
          <label className="block text-[11px] font-extrabold text-slate-500 mb-1.5">
            🔬 實測情境篩選
          </label>
          <div className="relative flex items-center">
            <Layers className="w-4 h-4 text-sky-600 absolute left-3 pointer-events-none" />
            <select
              aria-label="實測情境篩選"
              value={selectedScenario}
              onChange={(e) =>
                onSelectScenario(e.target.value as 'all' | TestScenario)
              }
              className="w-full min-h-[38px] appearance-none bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-1.5 text-xs font-bold text-slate-800"
            >
              <option value="all">全部實測情境</option>
              {SCENARIO_OPTIONS.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.title}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 pointer-events-none" />
          </div>
        </div>

        {/* 排序選擇 */}
        <div>
          <label className="block text-[11px] font-extrabold text-slate-500 mb-1.5">
            🔥 數據震撼排序
          </label>
          <div className="relative flex items-center">
            <ArrowUpDown className="w-4 h-4 text-orange-600 absolute left-3 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => onChangeSortBy(e.target.value as SortOption)}
              className="w-full min-h-[38px] appearance-none bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-1.5 text-xs font-bold text-slate-800"
            >
              <option value="pm_desc">PM0.3 由高到低</option>
              <option value="form_desc">甲醛 由高到低</option>
              <option value="date_desc">最新實測日期</option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 pointer-events-none" />
          </div>
        </div>

        {/* 痛點膠囊 */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-extrabold text-slate-500">
              🎯 客戶痛點情境
            </label>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-[11px] font-bold text-sky-600 hover:underline"
              >
                重設
              </button>
            )}
          </div>
          <div className="space-y-1.5">
            {filterPills.map((pill) => {
              const isSelected = activePill === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => onSelectPill(pill.id)}
                  className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition ${
                    isSelected
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200/70'
                  }`}
                >
                  <span>{pill.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-slate-500 border border-slate-200/80'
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

      {/* 底部品牌安全標準提示 */}
      <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
        <div className="font-extrabold text-slate-700">
          🛡️ 台灣室內空氣品質標準參考
        </div>
        <div>• PM0.3 潔淨出風口：&lt; {AIR_QUALITY_THRESHOLDS.pm03SafeMax} 顆/L</div>
        <div>
          • 甲醛安全濃度上限：&lt; {AIR_QUALITY_THRESHOLDS.formaldehydeSafeMax} mg/m³
        </div>
      </div>
    </aside>
  );
}
