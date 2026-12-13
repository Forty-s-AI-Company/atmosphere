import { useState } from 'react';
import { FileText, X } from 'lucide-react';

interface NoteEditorModalProps {
  initialValue: string;
  isAmwayOnly: boolean;
  onSave: (nextValue: string) => void;
  onClose: () => void;
}

const COMPETITOR_NOTE_PRESETS = [
  '出風口有潮濕霉味',
  '新裝潢木作刺鼻味',
  '剛換新濾網仍超標',
  '客廳實測對比'
];

const AMWAY_NOTE_PRESETS = [
  '養貓家庭異味淨化',
  '密閉臥室實測',
  '剛開機與運轉後對比',
  '客廳空氣淨化前後'
];

/**
 * 獨立備註編輯彈窗：避免多行現場筆記佔滿表單主頁面
 */
export function NoteEditorModal({
  initialValue,
  isAmwayOnly,
  onSave,
  onClose
}: NoteEditorModalProps) {
  const [draft, setDraft] = useState(initialValue);
  const presets = isAmwayOnly ? AMWAY_NOTE_PRESETS : COMPETITOR_NOTE_PRESETS;

  const handleAppendPreset = (preset: string) => {
    setDraft((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return preset;
      if (trimmed.includes(preset)) return prev;
      return `${trimmed}、${preset}`;
    });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[96] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-md w-full max-h-[88dvh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col"
      >
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-sm font-black">現場異味與實測備註</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉備註編輯"
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 text-xs">
          <div>
            <div className="text-[11px] font-bold text-slate-500 mb-1.5">
              常用快速帶入（可多選累加）：
            </div>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleAppendPreset(preset)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-50 hover:text-amber-800 border border-slate-200 hover:border-amber-300 text-[11px] font-bold text-slate-700 transition"
                >
                  ＋ {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              詳細環境狀況 / 現場備註（將收錄於案例筆記中）
            </label>
            <textarea
              rows={5}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={
                isAmwayOnly
                  ? '例：養貓家庭異味淨化、密閉臥室開最強風速 20 分鐘後數據'
                  : '例：出風口有明顯潮濕霉味、客戶現場反應過敏打噴嚏'
              }
              className="w-full border border-slate-300 bg-white rounded-2xl p-3 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div className="shrink-0 px-4 py-3 border-t border-slate-100 bg-white flex gap-2">
          <button
            type="button"
            onClick={() => onSave(draft.trim())}
            className="flex-1 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition"
          >
            儲存備註
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
          >
            取消
          </button>
        </div>
      </div>
    </div>
  );
}
