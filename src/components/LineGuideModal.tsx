import { HelpCircle, X } from 'lucide-react';

interface LineGuideModalProps {
  isContainedInFrame: boolean;
  onClose: () => void;
}

export function LineGuideModal({
  isContainedInFrame,
  onClose
}: LineGuideModalProps) {
  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className={`${
        isContainedInFrame ? 'absolute inset-0' : 'fixed inset-0'
      } z-[95] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm max-h-[90dvh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
      >
        <div className="px-4 py-3 bg-emerald-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span className="text-sm font-black">個人 LINE 取得連結方法</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉教學"
            className="p-1 rounded-full hover:bg-emerald-700 text-white/90 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 text-xs text-slate-700">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2.5 leading-relaxed">
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <p className="font-bold text-slate-800">
                開啟 LINE App，點選「主頁」右上角的「加入好友」圖示。
              </p>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <p className="font-bold text-slate-800">
                點選「行動條碼」&gt;「顯示行動條碼」&gt;「複製連結」
              </p>
            </div>
          </div>

          <p className="text-[11px] text-slate-500">
            複製後直接貼回「LINE 加好友連結」欄位即可（此欄位為選填）。
          </p>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[40px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs transition"
          >
            我知道了
          </button>
        </div>
      </div>
    </div>
  );
}
