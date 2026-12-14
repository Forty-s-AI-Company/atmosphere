import { useState } from 'react';
import { Move, RotateCcw, X } from 'lucide-react';

interface ImageCropModalProps {
  imageUrl: string;
  initialPosition: string;
  onApply: (position: string) => void;
  onClose: () => void;
}

const parsePosition = (raw: string): { x: number; y: number } => {
  const parts = raw.trim().split(/\s+/);
  const x = Number.parseInt(parts[0] ?? '50', 10);
  const y = Number.parseInt(parts[1] ?? '50', 10);
  return {
    x: Number.isNaN(x) ? 50 : Math.min(100, Math.max(0, x)),
    y: Number.isNaN(y) ? 50 : Math.min(100, Math.max(0, y))
  };
};

const QUICK_PRESETS = [
  { label: '偏上', x: 50, y: 15 },
  { label: '靠最左', x: 0, y: 50 },
  { label: '偏左', x: 20, y: 50 },
  { label: '正中央', x: 50, y: 50 },
  { label: '偏右', x: 80, y: 50 },
  { label: '偏下', x: 50, y: 85 }
];

type PreviewAspect = 'square' | 'portrait' | 'landscape';

export function ImageCropModal({
  imageUrl,
  initialPosition,
  onApply,
  onClose
}: ImageCropModalProps) {
  const initial = parsePosition(initialPosition);
  const [posX, setPosX] = useState(initial.x);
  const [posY, setPosY] = useState(initial.y);
  const [previewAspect, setPreviewAspect] = useState<PreviewAspect>('square');

  const cssPosition = `${posX}% ${posY}%`;
  const previewFrameClass =
    previewAspect === 'square'
      ? 'w-44 h-44 sm:w-48 sm:h-48'
      : previewAspect === 'portrait'
        ? 'w-32 h-44 sm:w-36 sm:h-48'
        : 'w-60 h-40 sm:w-64 sm:h-44';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[96] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] pb-[max(0.625rem,env(safe-area-inset-bottom))]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[92dvh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
      >
        <div className="px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Move className="w-4 h-4 text-sky-400" />
            <span className="text-sm font-black">調整圖片裁切對齊位置</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉裁切調整"
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 space-y-3 text-xs">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold text-slate-500">
              <span>實際顯示範圍預覽</span>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                {(
                  [
                    { id: 'square', label: '手機卡片 1:1' },
                    { id: 'portrait', label: '直式對比 3:4' },
                    { id: 'landscape', label: '橫式 4:3' }
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setPreviewAspect(mode.id)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition ${
                      previewAspect === mode.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              <span className="font-mono">{cssPosition}</span>
            </div>
            <div className="w-full rounded-2xl bg-slate-100 border border-slate-200 py-2 flex items-center justify-center">
              <div
                style={{
                  backgroundImage: `url("${imageUrl}")`,
                  backgroundPosition: cssPosition
                }}
                className={`${previewFrameClass} rounded-xl border-2 border-slate-300 bg-slate-900 bg-cover transition-[width,height] duration-200`}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setPosX(preset.x);
                  setPosY(preset.y);
                }}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${
                  posX === preset.x && posY === preset.y
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <div>
              <div className="flex justify-between font-bold text-slate-600 mb-1">
                <span>上下對齊（Y 軸）</span>
                <span className="font-mono">{posY}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={posY}
                onChange={(e) => setPosY(Number(e.target.value))}
                className="w-full accent-slate-900"
              />
            </div>

            <div>
              <div className="flex justify-between font-bold text-slate-600 mb-1">
                <span>左右對齊（X 軸）</span>
                <span className="font-mono">{posX}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={posX}
                onChange={(e) => setPosX(Number(e.target.value))}
                className="w-full accent-slate-900"
              />
            </div>
          </div>
        </div>

        <div className="shrink-0 px-3.5 sm:px-4 py-2.5 border-t border-slate-100 bg-white flex gap-2">
          <button
            type="button"
            onClick={() => {
              setPosX(50);
              setPosY(50);
            }}
            className="min-h-[38px] px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>置中</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(cssPosition);
              onClose();
            }}
            className="flex-1 min-h-[38px] py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black"
          >
            套用裁切位置
          </button>
        </div>
      </div>
    </div>
  );
}
