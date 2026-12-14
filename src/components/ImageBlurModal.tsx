import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Eraser,
  Loader2,
  Paintbrush,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  X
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

  const [isLoadingImage, setIsLoadingImage] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [detectingMode, setDetectingMode] = useState<'face' | 'person' | null>(
    null
  );
  const [statusMessage, setStatusMessage] = useState(
    '可點選上方自動偵測，或用手指直接塗抹要模糊的區域'
  );

  const [brushMode, setBrushMode] = useState<'blur' | 'erase'>('blur');
  const [blurStyle, setBlurStyle] = useState<PrivacyBlurStyle>('blur');
  const [intensity, setIntensity] = useState(6);
  const [brushRatio, setBrushRatio] = useState(42); // 相對於 1000px 短邊的筆刷大小
  const [undoCount, setUndoCount] = useState(0);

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

  // 載入原始圖片並初始化遮罩畫布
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
    // 僅在開啟圖片變更時重新載入；樣式與強度由下方 effect 重算
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageUrl]);

  // 切換模糊樣式或強度時，即時重建模糊底圖並重繪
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
    const baseSize = source
      ? Math.min(source.width, source.height)
      : 800;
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
      setStatusMessage('已復原上一步操作');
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
    setStatusMessage('已清除所有模糊遮罩');
  };

  const handleAutoDetectFaces = async () => {
    const source = sourceCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!source || !mask || detectingMode) return;

    setDetectingMode('face');
    setStatusMessage('正在本機 AI 偵測人臉區域...');
    try {
      pushUndoSnapshot();
      const count = await paintAutoFaceMask(source, mask);
      if (count > 0) {
        redrawComposite();
        setStatusMessage(
          `✅ 已偵測並模糊 ${count} 張人臉（可用筆刷或橡皮擦微調）`
        );
      } else {
        undoStackRef.current.pop();
        setUndoCount(undoStackRef.current.length);
        setStatusMessage('未偵測到正面人臉，可嘗試「自動模糊人體」或手動塗抹');
      }
    } catch {
      undoStackRef.current.pop();
      setUndoCount(undoStackRef.current.length);
      setStatusMessage('⚠️ AI 人臉模型載入失敗，請直接用手指塗抹要模糊的區域');
    } finally {
      setDetectingMode(null);
    }
  };

  const handleAutoDetectPerson = async () => {
    const source = sourceCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!source || !mask || detectingMode) return;

    setDetectingMode('person');
    setStatusMessage('正在本機 AI 分割人體輪廓...');
    try {
      pushUndoSnapshot();
      const ratio = await paintAutoPersonMask(source, mask);
      if (ratio > 0.002) {
        redrawComposite();
        setStatusMessage(
          '✅ 已自動遮蔽人體輪廓！若誤遮儀器可用「橡皮擦」擦除還原'
        );
      } else {
        undoStackRef.current.pop();
        setUndoCount(undoStackRef.current.length);
        setStatusMessage('未偵測到明顯人體輪廓，請直接用筆刷手動塗抹');
      }
    } catch {
      undoStackRef.current.pop();
      setUndoCount(undoStackRef.current.length);
      setStatusMessage('⚠️ AI 人體分割模型載入失敗，請直接用手指塗抹要模糊的區域');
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

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[96] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[94dvh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
      >
        <div className="px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-black">圖片隱私模糊編輯</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉模糊編輯"
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2.5 text-xs">
          {/* 自動 AI 偵測列 */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isLoadingImage || Boolean(loadError) || Boolean(detectingMode)}
              onClick={() => void handleAutoDetectFaces()}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 disabled:opacity-50 border border-sky-200 text-sky-900 font-black flex items-center justify-center gap-1.5 transition"
            >
              {detectingMode === 'face' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-sky-600" />
              )}
              <span>自動模糊人臉</span>
            </button>

            <button
              type="button"
              disabled={isLoadingImage || Boolean(loadError) || Boolean(detectingMode)}
              onClick={() => void handleAutoDetectPerson()}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 border border-emerald-200 text-emerald-900 font-black flex items-center justify-center gap-1.5 transition"
            >
              {detectingMode === 'person' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
              ) : (
                <UserRound className="w-3.5 h-3.5 text-emerald-600" />
              )}
              <span>自動模糊人體</span>
            </button>
          </div>

          <div className="px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 leading-snug">
            {statusMessage}
          </div>

          {/* 預覽與觸控塗抹畫布 */}
          <div className="relative w-full min-h-[200px] rounded-2xl bg-slate-900 border border-slate-300 flex items-center justify-center overflow-hidden p-1.5">
            {isLoadingImage ? (
              <div className="py-12 flex flex-col items-center gap-2 text-slate-300 font-bold">
                <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
                <span>載入圖片畫布中...</span>
              </div>
            ) : loadError ? (
              <div className="py-10 px-4 text-center text-rose-300 font-bold">
                {loadError}
              </div>
            ) : (
              <canvas
                ref={displayCanvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={endStroke}
                onPointerCancel={endStroke}
                className="max-w-full max-h-[40dvh] w-auto h-auto rounded-xl touch-none select-none cursor-crosshair shadow-md"
              />
            )}

            {detectingMode && (
              <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-white font-black">
                <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                <span>
                  {detectingMode === 'face'
                    ? 'AI 偵測人臉中...'
                    : 'AI 分割人體輪廓中...'}
                </span>
              </div>
            )}
          </div>

          {/* 筆刷工具與復原列 */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setBrushMode('blur')}
                className={`px-2.5 py-1 rounded-lg font-black flex items-center gap-1 transition ${
                  brushMode === 'blur'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Paintbrush className="w-3.5 h-3.5" />
                <span>塗抹模糊</span>
              </button>
              <button
                type="button"
                onClick={() => setBrushMode('erase')}
                className={`px-2.5 py-1 rounded-lg font-black flex items-center gap-1 transition ${
                  brushMode === 'erase'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>橡皮擦</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={undoCount === 0}
                onClick={handleUndo}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 font-black flex items-center gap-1 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>復原</span>
              </button>
              <button
                type="button"
                disabled={isLoadingImage || Boolean(loadError)}
                onClick={handleClearMask}
                className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-40 text-rose-700 border border-rose-200 font-black flex items-center gap-1 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>全部清除</span>
              </button>
            </div>
          </div>

          {/* 樣式與滑桿 */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-600">遮蔽效果</span>
              <div className="inline-flex rounded-lg bg-white p-0.5 border border-slate-200">
                {(
                  [
                    { id: 'blur', label: '柔焦模糊' },
                    { id: 'mosaic', label: '馬賽克' }
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setBlurStyle(item.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-black transition ${
                      blurStyle === item.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-0.5">
                  <span>筆刷大小</span>
                  <span className="font-mono">{brushRatio}</span>
                </div>
                <input
                  type="range"
                  min={16}
                  max={100}
                  value={brushRatio}
                  onChange={(e) => setBrushRatio(Number(e.target.value))}
                  className="w-full accent-slate-900"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-0.5">
                  <span>模糊強度</span>
                  <span className="font-mono">{intensity}</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={10}
                  value={intensity}
                  onChange={(e) => setIntensity(Number(e.target.value))}
                  className="w-full accent-slate-900"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 font-bold text-slate-700 text-xs"
          >
            取消
          </button>
          <button
            type="button"
            disabled={isLoadingImage || Boolean(loadError) || Boolean(detectingMode)}
            onClick={handleConfirmApply}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs flex items-center gap-1.5 shadow-sm"
          >
            <Check className="w-4 h-4" />
            <span>套用模糊並覆蓋圖片</span>
          </button>
        </div>
      </div>
    </div>
  );
}
