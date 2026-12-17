import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  Eraser,
  Grid2x2,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  UserRound
} from 'lucide-react';
import {
  buildBlurredSourceCanvas,
  compositePrivacyBlur,
  drawMaskBrushStroke,
  exportCanvasAsJpegDataUrl,
  loadSourceCanvas,
  paintAutoFaceMask,
  paintAutoPersonMask,
  type PrivacyBlurStyle
} from '../utils/imagePrivacyBlur';

interface ImageBlurModalProps {
  imageUrl: string;
  onApply: (blurredDataUrl: string) => void;
  onClose: () => void;
}

const MAX_UNDO_STEPS = 15;

export function ImageBlurModal({
  imageUrl,
  onApply,
  onClose
}: ImageBlurModalProps) {
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const blurredCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const undoStackRef = useRef<ImageData[]>([]);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const [isLoadingImage, setIsLoadingImage] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [detectingMode, setDetectingMode] = useState<'face' | 'person' | null>(
    null
  );
  const [floatingNotice, setFloatingNotice] = useState<string | null>(null);

  const [brushMode, setBrushMode] = useState<'blur' | 'erase'>('blur');
  const [showBrushSettings, setShowBrushSettings] = useState(false);
  const [blurStyle, setBlurStyle] = useState<PrivacyBlurStyle>('mosaic');
  const [intensity, setIntensity] = useState(6);
  const [brushRatio, setBrushRatio] = useState(44);
  const [undoCount, setUndoCount] = useState(0);

  const showNotice = useCallback((text: string) => {
    setFloatingNotice(text);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setFloatingNotice(null);
      noticeTimerRef.current = null;
    }, 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const redrawComposite = useCallback(() => {
    const display = displayCanvasRef.current;
    const source = sourceCanvasRef.current;
    const blurred = blurredCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!display || !source || !blurred || !mask) return;

    if (!scratchCanvasRef.current) {
      scratchCanvasRef.current = document.createElement('canvas');
    }
    compositePrivacyBlur(
      display,
      source,
      blurred,
      mask,
      scratchCanvasRef.current
    );
  }, []);

  const pushUndoSnapshot = useCallback(() => {
    const mask = maskCanvasRef.current;
    if (!mask) return;
    const ctx = mask.getContext('2d');
    if (!ctx) return;
    const snapshot = ctx.getImageData(0, 0, mask.width, mask.height);
    const nextStack = [...undoStackRef.current, snapshot];
    if (nextStack.length > MAX_UNDO_STEPS) {
      nextStack.shift();
    }
    undoStackRef.current = nextStack;
    setUndoCount(nextStack.length);
  }, []);

  // 載入圖片並初始化遮罩畫布
  useEffect(() => {
    let active = true;
    setIsLoadingImage(true);
    setLoadError('');
    undoStackRef.current = [];
    setUndoCount(0);

    loadSourceCanvas(imageUrl)
      .then((sourceCanvas) => {
        if (!active) return;
        sourceCanvasRef.current = sourceCanvas;

        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = sourceCanvas.width;
        maskCanvas.height = sourceCanvas.height;
        maskCanvasRef.current = maskCanvas;

        blurredCanvasRef.current = buildBlurredSourceCanvas(
          sourceCanvas,
          blurStyle,
          intensity
        );

        setIsLoadingImage(false);
        requestAnimationFrame(() => {
          if (active) redrawComposite();
        });
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : '圖片載入失敗，無法進行模糊編輯'
        );
        setIsLoadingImage(false);
      });

    return () => {
      active = false;
    };
    // 僅在圖片切換時重載畫布
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageUrl]);

  // 樣式或強度調整時即時重繪
  useEffect(() => {
    const source = sourceCanvasRef.current;
    if (!source || isLoadingImage) return;
    blurredCanvasRef.current = buildBlurredSourceCanvas(
      source,
      blurStyle,
      intensity
    );
    redrawComposite();
  }, [blurStyle, intensity, isLoadingImage, redrawComposite]);

  const getCanvasPoint = (
    clientX: number,
    clientY: number
  ): { x: number; y: number } | null => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const getActualBrushRadius = (): number => {
    const source = sourceCanvasRef.current;
    const baseSize = source ? Math.min(source.width, source.height) : 800;
    return Math.max(8, Math.round((brushRatio / 1000) * baseSize));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isLoadingImage || Boolean(loadError) || Boolean(detectingMode)) return;
    if (activePointerIdRef.current !== null) return;

    const pt = getCanvasPoint(e.clientX, e.clientY);
    const mask = maskCanvasRef.current;
    if (!pt || !mask) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;
    isDrawingRef.current = true;
    lastPointRef.current = pt;

    pushUndoSnapshot();
    drawMaskBrushStroke(mask, pt, pt, getActualBrushRadius(), brushMode);
    redrawComposite();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || activePointerIdRef.current !== e.pointerId) {
      return;
    }
    const pt = getCanvasPoint(e.clientX, e.clientY);
    const prev = lastPointRef.current;
    const mask = maskCanvasRef.current;
    if (!pt || !prev || !mask) return;

    drawMaskBrushStroke(mask, prev, pt, getActualBrushRadius(), brushMode);
    lastPointRef.current = pt;
    redrawComposite();
  };

  const endStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    activePointerIdRef.current = null;
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleUndo = () => {
    const mask = maskCanvasRef.current;
    if (!mask || undoStackRef.current.length === 0) return;
    const ctx = mask.getContext('2d');
    if (!ctx) return;

    const prevSnapshot = undoStackRef.current.pop();
    setUndoCount(undoStackRef.current.length);
    if (prevSnapshot) {
      ctx.putImageData(prevSnapshot, 0, 0);
      redrawComposite();
      showNotice('已復原上一步');
    }
  };

  const handleClearMask = () => {
    const mask = maskCanvasRef.current;
    if (!mask) return;
    const ctx = mask.getContext('2d');
    if (!ctx) return;

    pushUndoSnapshot();
    ctx.clearRect(0, 0, mask.width, mask.height);
    redrawComposite();
    showNotice('已清除全部遮蔽');
  };

  const handleAutoDetectFaces = async () => {
    const source = sourceCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!source || !mask || detectingMode) return;

    setDetectingMode('face');
    try {
      pushUndoSnapshot();
      const count = await paintAutoFaceMask(source, mask);
      if (count > 0) {
        redrawComposite();
        showNotice(`已自動遮蔽 ${count} 張人臉`);
      } else {
        undoStackRef.current.pop();
        setUndoCount(undoStackRef.current.length);
        showNotice('未偵測到人臉，可改用自動人體或手指塗抹');
      }
    } catch {
      undoStackRef.current.pop();
      setUndoCount(undoStackRef.current.length);
      showNotice('人臉偵測載入失敗，請直接手指塗抹');
    } finally {
      setDetectingMode(null);
    }
  };

  const handleAutoDetectPerson = async () => {
    const source = sourceCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!source || !mask || detectingMode) return;

    setDetectingMode('person');
    try {
      pushUndoSnapshot();
      const ratio = await paintAutoPersonMask(source, mask);
      if (ratio > 0.002) {
        redrawComposite();
        showNotice('已自動遮蔽人體（誤遮處可用橡皮擦復原）');
      } else {
        undoStackRef.current.pop();
        setUndoCount(undoStackRef.current.length);
        showNotice('未偵測到人體，請直接手指塗抹');
      }
    } catch {
      undoStackRef.current.pop();
      setUndoCount(undoStackRef.current.length);
      showNotice('人體偵測載入失敗，請直接手指塗抹');
    } finally {
      setDetectingMode(null);
    }
  };

  const handleConfirmApply = () => {
    const display = displayCanvasRef.current;
    if (!display) return;
    const outDataUrl = exportCanvasAsJpegDataUrl(display);
    onApply(outDataUrl);
    onClose();
  };

  const toolDisabled = isLoadingImage || Boolean(loadError) || Boolean(detectingMode);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="圖片隱私模糊編輯"
      className="fixed inset-0 z-[96] bg-black flex flex-col overflow-hidden select-none"
    >
      {/* 左上角返回取消 */}
      <button
        type="button"
        onClick={onClose}
        aria-label="取消並返回"
        className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 border border-white/15 text-white flex items-center justify-center backdrop-blur-xs transition"
      >
        <ChevronLeft className="w-6 h-6 -ml-0.5" />
      </button>

      {/* 頂部浮動狀態提示 */}
      {(floatingNotice || detectingMode) && (
        <div className="absolute top-[max(0.85rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-full bg-slate-900/85 border border-white/15 text-white text-xs font-bold flex items-center gap-1.5 backdrop-blur-xs shadow-lg whitespace-nowrap pointer-events-none">
          {detectingMode && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
          )}
          <span>
            {detectingMode === 'face'
              ? '偵測人臉中...'
              : detectingMode === 'person'
              ? '偵測人體中...'
              : floatingNotice}
          </span>
        </div>
      )}

      {/* 滿版圖片與手繪遮罩畫布 */}
      <div className="flex-1 min-h-0 flex items-center justify-center p-2 sm:p-6">
        {isLoadingImage ? (
          <div className="flex flex-col items-center gap-2 text-slate-300 text-xs font-bold">
            <Loader2 className="w-7 h-7 animate-spin text-sky-400" />
            <span>載入圖片中...</span>
          </div>
        ) : loadError ? (
          <div className="px-6 text-center text-rose-300 text-sm font-bold">
            {loadError}
          </div>
        ) : (
          <canvas
            ref={displayCanvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endStroke}
            onPointerCancel={endStroke}
            className="max-w-full max-h-full w-auto h-auto touch-none select-none cursor-crosshair rounded-lg"
          />
        )}
      </div>

      {/* 右側垂直懸浮工具列（LINE 風格） */}
      <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex flex-col items-end gap-2.5">
        <button
          type="button"
          disabled={toolDisabled}
          onClick={() => void handleAutoDetectFaces()}
          className="flex items-center gap-2 disabled:opacity-45 group"
        >
          <span className="text-[11px] font-bold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
            自動人臉
          </span>
          <span className="w-11 h-11 rounded-full bg-slate-900/75 group-hover:bg-sky-600 border border-white/25 text-white flex items-center justify-center backdrop-blur-xs shadow-lg transition">
            {detectingMode === 'face' ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Sparkles className="w-5 h-5 text-sky-300 group-hover:text-white" />
            )}
          </span>
        </button>

        <button
          type="button"
          disabled={toolDisabled}
          onClick={() => void handleAutoDetectPerson()}
          className="flex items-center gap-2 disabled:opacity-45 group"
        >
          <span className="text-[11px] font-bold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
            自動人體
          </span>
          <span className="w-11 h-11 rounded-full bg-slate-900/75 group-hover:bg-emerald-600 border border-white/25 text-white flex items-center justify-center backdrop-blur-xs shadow-lg transition">
            {detectingMode === 'person' ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <UserRound className="w-5 h-5 text-emerald-300 group-hover:text-white" />
            )}
          </span>
        </button>

        <button
          type="button"
          disabled={toolDisabled}
          onClick={() => {
            if (brushMode === 'blur') {
              setShowBrushSettings((prev) => !prev);
            } else {
              setBrushMode('blur');
              setShowBrushSettings(true);
            }
          }}
          className="flex items-center gap-2 disabled:opacity-45 group"
        >
          <span className="text-[11px] font-bold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
            {blurStyle === 'mosaic' ? '馬賽克 / 模糊' : '柔焦 / 模糊'}
          </span>
          <span
            className={`w-11 h-11 rounded-full border flex items-center justify-center backdrop-blur-xs shadow-lg transition ${
              brushMode === 'blur'
                ? 'bg-sky-500 border-white text-white'
                : 'bg-slate-900/75 border-white/25 text-white group-hover:bg-slate-800'
            }`}
          >
            <Grid2x2 className="w-5 h-5" />
          </span>
        </button>

        <button
          type="button"
          disabled={toolDisabled}
          onClick={() => {
            setBrushMode('erase');
            setShowBrushSettings(true);
          }}
          className="flex items-center gap-2 disabled:opacity-45 group"
        >
          <span className="text-[11px] font-bold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
            橡皮擦
          </span>
          <span
            className={`w-11 h-11 rounded-full border flex items-center justify-center backdrop-blur-xs shadow-lg transition ${
              brushMode === 'erase'
                ? 'bg-amber-500 border-white text-white'
                : 'bg-slate-900/75 border-white/25 text-white group-hover:bg-slate-800'
            }`}
          >
            <Eraser className="w-5 h-5" />
          </span>
        </button>

        <button
          type="button"
          disabled={toolDisabled || undoCount === 0}
          onClick={handleUndo}
          className="flex items-center gap-2 disabled:opacity-35 group"
        >
          <span className="text-[11px] font-bold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
            復原
          </span>
          <span className="w-11 h-11 rounded-full bg-slate-900/75 group-hover:bg-slate-800 border border-white/25 text-white flex items-center justify-center backdrop-blur-xs shadow-lg transition">
            <RotateCcw className="w-5 h-5" />
          </span>
        </button>

        <button
          type="button"
          disabled={toolDisabled}
          onClick={handleClearMask}
          className="flex items-center gap-2 disabled:opacity-45 group"
        >
          <span className="text-[11px] font-bold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
            清除
          </span>
          <span className="w-11 h-11 rounded-full bg-slate-900/75 group-hover:bg-rose-600 border border-white/25 text-white flex items-center justify-center backdrop-blur-xs shadow-lg transition">
            <Trash2 className="w-5 h-5" />
          </span>
        </button>
      </div>

      {/* 底部筆刷／效果調整條（點馬賽克或橡皮擦時展開） */}
      {showBrushSettings && !isLoadingImage && !loadError && (
        <div className="absolute left-3 right-20 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 max-w-sm rounded-2xl bg-slate-900/85 border border-white/15 backdrop-blur-md p-2.5 text-white text-[11px] space-y-2 shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex rounded-lg bg-black/50 p-0.5 border border-white/10">
              {(
                [
                  { id: 'mosaic', label: '馬賽克' },
                  { id: 'blur', label: '柔焦模糊' }
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setBlurStyle(item.id)}
                  className={`px-2.5 py-1 rounded-md font-black transition ${
                    blurStyle === item.id
                      ? 'bg-sky-500 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowBrushSettings(false)}
              className="px-2 py-0.5 rounded text-slate-300 hover:text-white font-bold"
            >
              收合
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <div className="flex justify-between font-bold text-slate-300 mb-0.5">
                <span>筆刷</span>
                <span className="font-mono">{brushRatio}</span>
              </div>
              <input
                type="range"
                min={16}
                max={100}
                value={brushRatio}
                onChange={(e) => setBrushRatio(Number(e.target.value))}
                className="w-full accent-sky-400"
              />
            </div>
            <div>
              <div className="flex justify-between font-bold text-slate-300 mb-0.5">
                <span>強度</span>
                <span className="font-mono">{intensity}</span>
              </div>
              <input
                type="range"
                min={2}
                max={10}
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value))}
                className="w-full accent-sky-400"
              />
            </div>
          </div>
        </div>
      )}

      {/* 右下角送出 / 套用大按鈕（LINE 風格） */}
      <button
        type="button"
        disabled={toolDisabled}
        onClick={handleConfirmApply}
        aria-label="套用並送出圖片"
        title="套用並送出圖片"
        className="absolute right-3.5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 w-14 h-14 rounded-full bg-sky-500 hover:bg-sky-400 active:scale-95 disabled:opacity-45 text-white flex items-center justify-center shadow-2xl border-2 border-white/30 transition"
      >
        <Send className="w-6 h-6 -ml-0.5" />
      </button>
    </div>
  );
}
