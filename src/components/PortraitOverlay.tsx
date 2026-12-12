import { RotateCw, Smartphone } from 'lucide-react';

interface PortraitOverlayProps {
  onActivateLandscape: () => void;
  onBypassPortrait: () => void;
}

export function PortraitOverlay({
  onActivateLandscape,
  onBypassPortrait
}: PortraitOverlayProps) {
  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 px-6 text-center text-white backdrop-blur-md">
      <div className="mb-4 relative flex items-center justify-center w-20 h-20 rounded-3xl bg-sky-500/15 border border-sky-400/30">
        <Smartphone className="w-10 h-10 text-sky-400 animate-pulse" />
        <RotateCw
          className="w-5 h-5 text-amber-400 absolute -right-1.5 -bottom-1.5 bg-slate-900 rounded-full p-1 border border-slate-700 animate-spin"
          style={{ animationDuration: '4s' }}
        />
      </div>

      <span className="px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 text-[11px] font-bold tracking-wider mb-2">
        橫向簡報展示模式
      </span>
      <h2 className="text-xl sm:text-2xl font-black tracking-tight mb-2">
        請將手機打橫檢視
      </h2>
      <p className="text-xs sm:text-sm text-slate-300 max-w-xs leading-relaxed mb-6">
        橫向寬螢幕可完整並排「儀器實拍大圖」與「紅綠燈數據對比」，在客戶面前展示最清晰！
      </p>

      <button
        type="button"
        onClick={onActivateLandscape}
        className="w-full max-w-xs min-h-[48px] rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 px-5 py-3 text-sm font-extrabold text-white shadow-xl shadow-sky-500/25 active:scale-95 transition flex items-center justify-center gap-2"
      >
        <RotateCw className="w-5 h-5 shrink-0" />
        <span>🔄 一鍵強制切換為橫向畫面</span>
      </button>

      <button
        type="button"
        onClick={onBypassPortrait}
        className="mt-4 text-xs text-slate-400 underline underline-offset-4 hover:text-slate-200 py-2"
      >
        先維持直式瀏覽
      </button>
    </div>
  );
}
