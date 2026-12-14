import {
  FaceDetector,
  FilesetResolver,
  ImageSegmenter
} from '@mediapipe/tasks-vision';

export type PrivacyBlurStyle = 'blur' | 'mosaic';

const MAX_WORKING_DIMENSION_PX = 1280;
const EXPORT_JPEG_QUALITY = 0.85;
const PERSON_MASK_THRESHOLD = 0.45;

const getPublicAssetUrl = (relativePath: string): string => {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${relativePath.replace(/^\/+/, '')}`;
};

type WasmFileset = Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>;

let wasmFilesetPromise: Promise<WasmFileset> | null = null;
let faceDetectorPromise: Promise<FaceDetector> | null = null;
let personSegmenterPromise: Promise<ImageSegmenter> | null = null;

const getWasmFileset = (): Promise<WasmFileset> => {
  if (!wasmFilesetPromise) {
    wasmFilesetPromise = FilesetResolver.forVisionTasks(
      getPublicAssetUrl('mediapipe/wasm')
    ).catch((err) => {
      wasmFilesetPromise = null;
      throw err;
    });
  }
  return wasmFilesetPromise;
};

const createWithDelegateFallback = async <T>(
  factory: (vision: WasmFileset, delegate: 'GPU' | 'CPU') => Promise<T>
): Promise<T> => {
  const vision = await getWasmFileset();
  try {
    return await factory(vision, 'GPU');
  } catch {
    return await factory(vision, 'CPU');
  }
};

const getFaceDetector = (): Promise<FaceDetector> => {
  if (!faceDetectorPromise) {
    const modelAssetPath = getPublicAssetUrl(
      'mediapipe/models/blaze_face_short_range.tflite'
    );
    faceDetectorPromise = createWithDelegateFallback((vision, delegate) =>
      FaceDetector.createFromOptions(vision, {
        baseOptions: { modelAssetPath, delegate },
        runningMode: 'IMAGE',
        minDetectionConfidence: 0.45
      })
    ).catch((err) => {
      faceDetectorPromise = null;
      throw err;
    });
  }
  return faceDetectorPromise;
};

const getPersonSegmenter = (): Promise<ImageSegmenter> => {
  if (!personSegmenterPromise) {
    const modelAssetPath = getPublicAssetUrl(
      'mediapipe/models/selfie_segmenter.tflite'
    );
    personSegmenterPromise = createWithDelegateFallback((vision, delegate) =>
      ImageSegmenter.createFromOptions(vision, {
        baseOptions: { modelAssetPath, delegate },
        runningMode: 'IMAGE',
        outputConfidenceMasks: true,
        outputCategoryMask: false
      })
    ).catch((err) => {
      personSegmenterPromise = null;
      throw err;
    });
  }
  return personSegmenterPromise;
};

const loadImageElement = (src: string, crossOrigin?: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) {
      img.crossOrigin = crossOrigin;
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('無法載入圖片進行編輯'));
    img.src = src;
  });

/**
 * 載入圖片並繪製至可安全匯出（無 CORS 汙染）的工作 Canvas
 */
export const loadSourceCanvas = async (
  sourceUrl: string
): Promise<HTMLCanvasElement> => {
  let objectUrl: string | null = null;
  try {
    let img: HTMLImageElement;
    if (sourceUrl.startsWith('data:') || sourceUrl.startsWith('blob:')) {
      img = await loadImageElement(sourceUrl);
    } else {
      try {
        const response = await fetch(sourceUrl, { mode: 'cors' });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        img = await loadImageElement(objectUrl);
      } catch {
        img = await loadImageElement(sourceUrl, 'anonymous');
      }
    }

    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;
    const scale = Math.min(
      1,
      MAX_WORKING_DIMENSION_PX / Math.max(naturalW, naturalH)
    );
    const width = Math.max(1, Math.round(naturalW * scale));
    const height = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('無法建立畫布環境');
    }
    ctx.drawImage(img, 0, 0, width, height);
    return canvas;
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
};

/**
 * 產生模糊或馬賽克底圖（採用降採樣再放大，完全相容 iOS Safari）
 */
export const buildBlurredSourceCanvas = (
  sourceCanvas: HTMLCanvasElement,
  style: PrivacyBlurStyle,
  intensity: number
): HTMLCanvasElement => {
  const { width, height } = sourceCanvas;
  const clampedIntensity = Math.min(10, Math.max(1, intensity));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return outCanvas;

  if (style === 'mosaic') {
    const blockPx = 6 + clampedIntensity * 3;
    const smallW = Math.max(4, Math.round(width / blockPx));
    const smallH = Math.max(4, Math.round(height / blockPx));

    const smallCanvas = document.createElement('canvas');
    smallCanvas.width = smallW;
    smallCanvas.height = smallH;
    const smallCtx = smallCanvas.getContext('2d');
    if (!smallCtx) return outCanvas;

    smallCtx.imageSmoothingEnabled = true;
    smallCtx.drawImage(sourceCanvas, 0, 0, smallW, smallH);

    outCtx.imageSmoothingEnabled = false;
    outCtx.drawImage(smallCanvas, 0, 0, width, height);
    return outCanvas;
  }

  // 兩段降採樣柔焦模糊：不依賴 ctx.filter，在手機 Safari 與桌面端皆可穩定生效且不可逆
  const downFactor = 5 + clampedIntensity * 2.5;
  const tinyW = Math.max(6, Math.round(width / downFactor));
  const tinyH = Math.max(6, Math.round(height / downFactor));

  const pass1 = document.createElement('canvas');
  pass1.width = Math.max(12, Math.round(width / (downFactor * 0.5)));
  pass1.height = Math.max(12, Math.round(height / (downFactor * 0.5)));
  const p1Ctx = pass1.getContext('2d');

  const pass2 = document.createElement('canvas');
  pass2.width = tinyW;
  pass2.height = tinyH;
  const p2Ctx = pass2.getContext('2d');

  if (!p1Ctx || !p2Ctx) return outCanvas;

  p1Ctx.imageSmoothingEnabled = true;
  p1Ctx.imageSmoothingQuality = 'high';
  p1Ctx.drawImage(sourceCanvas, 0, 0, pass1.width, pass1.height);

  p2Ctx.imageSmoothingEnabled = true;
  p2Ctx.imageSmoothingQuality = 'high';
  p2Ctx.drawImage(pass1, 0, 0, tinyW, tinyH);

  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(pass2, 0, 0, width, height);
  return outCanvas;
};

/**
 * 依據遮罩畫布將模糊圖層合成至目標畫布
 */
export const compositePrivacyBlur = (
  targetCanvas: HTMLCanvasElement,
  sourceCanvas: HTMLCanvasElement,
  blurredSourceCanvas: HTMLCanvasElement,
  maskCanvas: HTMLCanvasElement,
  scratchCanvas?: HTMLCanvasElement
): void => {
  const { width, height } = sourceCanvas;
  if (targetCanvas.width !== width || targetCanvas.height !== height) {
    targetCanvas.width = width;
    targetCanvas.height = height;
  }
  const targetCtx = targetCanvas.getContext('2d');
  if (!targetCtx) return;

  const maskedCanvas = scratchCanvas ?? document.createElement('canvas');
  if (maskedCanvas.width !== width || maskedCanvas.height !== height) {
    maskedCanvas.width = width;
    maskedCanvas.height = height;
  }
  const maskedCtx = maskedCanvas.getContext('2d');
  if (!maskedCtx) return;

  maskedCtx.clearRect(0, 0, width, height);
  maskedCtx.globalCompositeOperation = 'source-over';
  maskedCtx.drawImage(maskCanvas, 0, 0, width, height);
  maskedCtx.globalCompositeOperation = 'source-in';
  maskedCtx.drawImage(blurredSourceCanvas, 0, 0, width, height);
  maskedCtx.globalCompositeOperation = 'source-over';

  targetCtx.clearRect(0, 0, width, height);
  targetCtx.drawImage(sourceCanvas, 0, 0, width, height);
  targetCtx.drawImage(maskedCanvas, 0, 0, width, height);
};

/**
 * 在遮罩畫布繪製筆刷軌跡（支援塗抹模糊與橡皮擦復原）
 */
export const drawMaskBrushStroke = (
  maskCanvas: HTMLCanvasElement,
  from: { x: number; y: number },
  to: { x: number; y: number },
  radiusPx: number,
  mode: 'blur' | 'erase'
): void => {
  const ctx = maskCanvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.globalCompositeOperation =
    mode === 'erase' ? 'destination-out' : 'source-over';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = radiusPx * 2;
  ctx.strokeStyle = 'rgba(0, 0, 0, 1)';
  ctx.fillStyle = 'rgba(0, 0, 0, 1)';

  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();

  if (from.x === to.x && from.y === to.y) {
    ctx.beginPath();
    ctx.arc(to.x, to.y, radiusPx, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
};

/**
 * 使用 MediaPipe FaceDetector 偵測人臉並畫入遮罩畫布
 */
export const paintAutoFaceMask = async (
  sourceCanvas: HTMLCanvasElement,
  maskCanvas: HTMLCanvasElement
): Promise<number> => {
  const detector = await getFaceDetector();
  const result = detector.detect(sourceCanvas);
  const detections = result.detections ?? [];
  if (detections.length === 0) return 0;

  const ctx = maskCanvas.getContext('2d');
  if (!ctx) return 0;

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(0, 0, 0, 1)';

  let paintedCount = 0;
  for (const detection of detections) {
    const box = detection.boundingBox;
    if (!box || box.width <= 0 || box.height <= 0) continue;

    // 適度外擴覆蓋額頭、下巴與頭髮邊緣
    const padX = box.width * 0.18;
    const padTop = box.height * 0.24;
    const padBottom = box.height * 0.14;

    const cx = box.originX + box.width / 2;
    const cy = box.originY + (box.height - padTop + padBottom) / 2;
    const rx = (box.width + padX * 2) / 2;
    const ry = (box.height + padTop + padBottom) / 2;

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    paintedCount += 1;
  }

  ctx.restore();
  return paintedCount;
};

/**
 * 使用 MediaPipe ImageSegmenter 偵測人體輪廓並畫入遮罩畫布
 * 回傳偵測到的人體像素比例（0~1）
 */
export const paintAutoPersonMask = async (
  sourceCanvas: HTMLCanvasElement,
  maskCanvas: HTMLCanvasElement
): Promise<number> => {
  const segmenter = await getPersonSegmenter();
  const result = segmenter.segment(sourceCanvas);

  try {
    const masks = result.confidenceMasks ?? [];
    if (masks.length === 0) return 0;

    const labels = segmenter.getLabels().map((l) => l.toLowerCase());
    let maskIdx = masks.length >= 2 ? 1 : 0;
    let invertMask = false;

    if (labels.length === masks.length) {
      const personIdx = labels.findIndex(
        (l) => l.includes('person') || l.includes('selfie') || l.includes('foreground')
      );
      if (personIdx >= 0) {
        maskIdx = personIdx;
      } else if (masks.length === 1 && labels[0].includes('background')) {
        maskIdx = 0;
        invertMask = true;
      }
    }

    const mpMask = masks[maskIdx];
    const maskW = mpMask.width;
    const maskH = mpMask.height;
    const floats = mpMask.getAsFloat32Array();
    const totalPixels = maskW * maskH;

    const rawMaskCanvas = document.createElement('canvas');
    rawMaskCanvas.width = maskW;
    rawMaskCanvas.height = maskH;
    const rawCtx = rawMaskCanvas.getContext('2d');
    if (!rawCtx) return 0;

    const imageData = rawCtx.createImageData(maskW, maskH);
    let personPixels = 0;

    for (let i = 0; i < totalPixels; i += 1) {
      const confidence = invertMask ? 1 - floats[i] : floats[i];
      if (confidence >= PERSON_MASK_THRESHOLD) {
        personPixels += 1;
        // 讓邊緣平滑漸層，避免人像邊緣出現鋸齒
        const alpha = Math.min(
          255,
          Math.round(((confidence - PERSON_MASK_THRESHOLD) / (1 - PERSON_MASK_THRESHOLD)) * 255)
        );
        const offset = i * 4;
        imageData.data[offset] = 0;
        imageData.data[offset + 1] = 0;
        imageData.data[offset + 2] = 0;
        imageData.data[offset + 3] = Math.max(200, alpha);
      }
    }

    if (personPixels === 0) return 0;

    rawCtx.putImageData(imageData, 0, 0);

    const targetCtx = maskCanvas.getContext('2d');
    if (!targetCtx) return 0;

    targetCtx.save();
    targetCtx.globalCompositeOperation = 'source-over';
    targetCtx.imageSmoothingEnabled = true;
    targetCtx.imageSmoothingQuality = 'high';
    // 稍微向四周擴張 2px 覆蓋髮絲與衣物邊緣
    const expandPx = Math.max(2, Math.round(Math.max(maskCanvas.width, maskCanvas.height) * 0.004));
    for (const [dx, dy] of [
      [0, 0],
      [-expandPx, 0],
      [expandPx, 0],
      [0, -expandPx],
      [0, expandPx]
    ]) {
      targetCtx.drawImage(
        rawMaskCanvas,
        dx,
        dy,
        maskCanvas.width,
        maskCanvas.height
      );
    }
    targetCtx.restore();

    return personPixels / totalPixels;
  } finally {
    result.close();
  }
};

/**
 * 將合成後的畫布匯出為 JPEG Data URL（自動清除 EXIF）
 */
export const exportCanvasAsJpegDataUrl = (canvas: HTMLCanvasElement): string =>
  canvas.toDataURL('image/jpeg', EXPORT_JPEG_QUALITY);

/**
 * 上傳前快速自動偵測人臉並套用隱私模糊（若未偵測到人臉則回傳 null）
 */
export const autoBlurFacesOnImageDataUrl = async (
  dataUrl: string,
  style: PrivacyBlurStyle = 'blur',
  intensity = 6
): Promise<{ dataUrl: string; faceCount: number } | null> => {
  const sourceCanvas = await loadSourceCanvas(dataUrl);
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = sourceCanvas.width;
  maskCanvas.height = sourceCanvas.height;

  const faceCount = await paintAutoFaceMask(sourceCanvas, maskCanvas);
  if (faceCount === 0) {
    return null;
  }

  const blurredSourceCanvas = buildBlurredSourceCanvas(
    sourceCanvas,
    style,
    intensity
  );
  const outCanvas = document.createElement('canvas');
  compositePrivacyBlur(outCanvas, sourceCanvas, blurredSourceCanvas, maskCanvas);

  return {
    dataUrl: exportCanvasAsJpegDataUrl(outCanvas),
    faceCount
  };
};
