import { Calendar, Clock, FileText, MapPin, Tag, X } from 'lucide-react';
import type { AirPurifierCase } from '../types/case';
import {
  formatDateTimeDisplay,
  formatLocation,
  getCaseElapsedLabel
} from '../utils/caseHelpers';

interface CaseNoteModalProps {
  item: AirPurifierCase;
  isContainedInFrame: boolean;
  onClose: () => void;
}

export function CaseNoteModal({
  item,
  isContainedInFrame,
  onClose
}: CaseNoteModalProps) {
  const fullLocation = formatLocation(item.location);
  const elapsedLabel = getCaseElapsedLabel(item);

  return (
    <div
      onClick={onClose}
      className={`${
        isContainedInFrame ? 'absolute inset-0' : 'fixed inset-0'
      } z-[86] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-2.5 sm:p-4`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90dvh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
      >
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-sm font-black truncate">
              實測現場筆記與備註
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉備註"
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 p-4 overflow-y-auto space-y-3.5 text-xs">
          {/* 標題與地點 */}
          <div className="space-y-1 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span>{fullLocation}</span>
              <span>•</span>
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{item.testDate}</span>
            </div>
            <div className="text-sm font-black text-slate-900">
              {item.brandAlias}
            </div>
            {item.filterAge.trim() && (
              <div className="text-[11px] font-bold text-slate-600">
                {item.scenario === 'amway_only'
                  ? `實測坪數：${item.filterAge}`
                  : `濾網使用時間：${item.filterAge}`}
              </div>
            )}
          </div>

          {/* 經過時間 */}
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 font-black text-emerald-900">
              <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>淨化經過時間：{elapsedLabel}</span>
            </div>
            {item.stages.some((s) => Boolean(s.measuredAt)) && (
              <div className="space-y-1 pt-1 border-t border-emerald-200/70 text-[11px] text-emerald-800">
                {item.stages.map((s) =>
                  s.measuredAt ? (
                    <div key={s.id} className="flex justify-between gap-2">
                      <span className="font-bold truncate">{s.badge}</span>
                      <span className="font-mono shrink-0">
                        {formatDateTimeDisplay(s.measuredAt)}
                      </span>
                    </div>
                  ) : null
                )}
              </div>
            )}
          </div>

          {/* 現場異味 / 備註內容 */}
          <div className="space-y-1">
            <div className="font-black text-slate-800">現場異味與環境備註</div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-700 font-bold leading-relaxed">
              {item.odorDescription || '無額外備註'}
            </div>
          </div>

          {/* 痛點標籤 */}
          {item.tags.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 font-black text-slate-800">
                <Tag className="w-3.5 h-3.5 text-sky-600" />
                <span>現場情境標籤</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
