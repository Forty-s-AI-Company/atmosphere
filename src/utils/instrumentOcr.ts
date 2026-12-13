export interface OcrWordToken {
  text: string;
  confidence: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  height: number;
  width: number;
}

export interface InstrumentOcrResult {
  pm25?: string;
  formaldehyde?: string;
  pm03?: string;
}

export type OcrScanTarget = 'pm25_hcho' | 'pm03';

interface OcrWorkerLike {
  setParameters: (params: Record<string, unknown>) => Promise<unknown>;
  recognize: (
    image: HTMLCanvasElement,
    options?: Record<string, unknown>,
    output?: Record<string, boolean>
  ) => Promise<{
    data: {
      blocks?: Array<{
        paragraphs?: Array<{
          lines?: Array<{
            words?: Array<{
              text: string;
              confidence: number;
              bbox: { x0: number; y0: number; x1: number; y1: number };
            }>;
          }>;
        }>;
      }> | null;
    };
  }>;
}

let cachedWorkerPromise: Promise<OcrWorkerLike> | null = null;
let recognizeQueue: Promise<void> = Promise.resolve();

const getOcrWorker = (): Promise<OcrWorkerLike> => {
  if (!cachedWorkerPromise) {
    cachedWorkerPromise = (async () => {
      const { createWorker, PSM } = await import('tesseract.js');
      const worker = await createWorker('eng', undefined, {
        errorHandler: () => {}
      });
      await worker.setParameters({
        tessedit_pageseg_mode: PSM.SPARSE_TEXT,
        user_defined_dpi: '300'
      });
      return worker as unknown as OcrWorkerLike;
    })().catch((err) => {
      cachedWorkerPromise = null;
      throw err;
    });
  }
  return cachedWorkerPromise;
};

const enqueueOcr = <T>(task: () => Promise<T>): Promise<T> => {
  const run = recognizeQueue.then(task, task);
  recognizeQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
};

const loadImageElement = (source: File | string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const isFile = source instanceof File;
    const url = isFile ? URL.createObjectURL(source) : source;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (isFile) URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      if (isFile) URL.revokeObjectURL(url);
      reject(new Error('無法載入圖片進行 OCR 辨識'));
    };
    img.src = url;
  });

const buildPreprocessedCanvas = (
  img: HTMLImageElement,
  mode: 'smoothInvertedLum' | 'smoothInvertedMaxChannel' | 'darkOnLight'
): HTMLCanvasElement => {
  const longestSide = Math.max(img.width, img.height, 1);
  // 同時將手機高畫質原圖（4032px）收斂至 2200px 加速運算，並將較小或裁切圖放大至足夠字高
  const scale = Math.min(4, Math.max(0.55, 2200 / longestSide));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, 0, 0, width, height);

  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    let v: number;
    if (mode === 'smoothInvertedLum') {
      // 緊縮亮度反相視窗（135~215）：洗白藍底格背景，讓白字 4920/1540 清晰浮現
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const norm = Math.max(0, Math.min(1, (215 - lum) / 80));
      v = Math.round(norm * 255);
    } else if (mode === 'smoothInvertedMaxChannel') {
      // 最大通道反相：黑底螢幕上的純綠／純紅／橘色發光數字也能清楚顯示
      const maxCh = Math.max(d[i], d[i + 1], d[i + 2]);
      const norm = Math.max(0, Math.min(1, (225 - maxCh) / 125));
      v = Math.round(norm * 255);
    } else {
      // 淺色灰底螢幕：拉伸暗字對比度
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const norm = Math.max(0, Math.min(1, (lum - 65) / 135));
      v = Math.round(norm * 255);
    }
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
};

const extractWordTokens = (
  blocks: NonNullable<Awaited<ReturnType<OcrWorkerLike['recognize']>>['data']['blocks']> | null | undefined
): OcrWordToken[] => {
  const tokens: OcrWordToken[] = [];
  for (const block of blocks ?? []) {
    for (const para of block.paragraphs ?? []) {
      for (const line of para.lines ?? []) {
        for (const w of line.words ?? []) {
          const text = (w.text || '').trim();
          if (!text) continue;
          tokens.push({
            text,
            confidence: w.confidence ?? 0,
            x0: w.bbox.x0,
            y0: w.bbox.y0,
            x1: w.bbox.x1,
            y1: w.bbox.y1,
            width: Math.max(1, w.bbox.x1 - w.bbox.x0),
            height: Math.max(1, w.bbox.y1 - w.bbox.y0)
          });
        }
      }
    }
  }
  return tokens;
};

const cleanNumericToken = (raw: string): string | null => {
  const stripped = raw
    .trim()
    .replace(/^[,，.。]+|[,，]+$/g, '')
    .replace(/[,，\s]/g, '')
    .replace(/[。]/g, '.');
  if (!/^\d+(\.\d+)?$/.test(stripped)) return null;
  return stripped;
};

/** 拆解因版面緊鄰而被 OCR 黏在一起的「甲醛 + CO2」字串（例：0.043257 -> 0.04） */
const splitGluedHchoDecimal = (
  cleaned: string
): { hchoStr: string; wasGlued: boolean } => {
  const gluedMatch = cleaned.match(/^([0-4]\.\d{2})\d{3,4}$/);
  if (gluedMatch) {
    return { hchoStr: gluedMatch[1], wasGlued: true };
  }
  return { hchoStr: cleaned, wasGlued: false };
};

/**
 * 解析 PM2.5 + 甲醛儀器畫面中的數字位置與大小特徵：
 * - 甲醛 (mg/m³)：常見為 0.00 ~ 5.00 之間的小數，若靠近 HCHO 標籤優先採用
 * - PM2.5 (µg/m³)：常見為主顯示區字高最大的整數（0 ~ 999），位於甲醛列上方時權重更高
 */
export const parsePm25AndHchoFromOcrWords = (
  tokens: OcrWordToken[]
): Pick<InstrumentOcrResult, 'pm25' | 'formaldehyde'> => {
  const parsedNumbers = tokens
    .map((token) => {
      const cleaned = cleanNumericToken(token.text);
      if (!cleaned) return null;
      const { hchoStr, wasGlued } = splitGluedHchoDecimal(cleaned);
      const effectiveStr = wasGlued ? hchoStr : cleaned;
      const value = Number.parseFloat(effectiveStr);
      if (!Number.isFinite(value)) return null;
      return {
        ...token,
        cleaned: effectiveStr,
        value,
        wasGlued,
        isDecimal: effectiveStr.includes('.')
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (parsedNumbers.length === 0) return {};

  // 1. 尋找甲醛 (HCHO)：優先找主顯示區大字高的小數（排除下方色彩刻度條 0.10 / 0.15 / 0.20 等極小字）
  const hchoLabels = tokens.filter((t) =>
    /HCHO|CH2O|mg/i.test(t.text)
  );
  const rawDecimalCandidates = parsedNumbers.filter((n) => {
    if (!n.isDecimal || n.value < 0 || n.value > 5) return false;
    const isStrictTwoDecimal = /^\d\.\d{2}$/.test(n.cleaned);
    return n.wasGlued
      ? n.confidence >= 10
      : isStrictTwoDecimal
        ? n.confidence >= 15
        : n.confidence >= 40;
  });
  const maxDecimalHeight = Math.max(
    0,
    ...rawDecimalCandidates.map((n) => n.height)
  );
  // 若存在主顯示大字（高度較高），過濾掉高度不到一半的刻度尺微字
  const decimalCandidates = rawDecimalCandidates.filter(
    (n) => maxDecimalHeight <= 24 || n.height >= maxDecimalHeight * 0.52
  );

  // 偵測是否為底部「0.10 / 0.15 / 0.20」同列刻度尺數字（僅當字高明顯小於主字或同列成對出現時降權）
  const isScaleTickValue = (cand: (typeof decimalCandidates)[number]) => {
    const isCommonTick =
      cand.cleaned === '0.10' ||
      cand.cleaned === '0.15' ||
      cand.cleaned === '0.20';
    if (!isCommonTick) return false;
    const sameRowTicks = rawDecimalCandidates.filter(
      (other) =>
        other !== cand &&
        Math.abs(other.y0 - cand.y0) <= Math.max(cand.height, other.height) * 1.4 &&
        (other.cleaned === '0.10' ||
          other.cleaned === '0.15' ||
          other.cleaned === '0.20')
    );
    return sameRowTicks.length > 0;
  };

  let bestHcho: (typeof decimalCandidates)[number] | undefined;
  if (decimalCandidates.length > 0) {
    bestHcho = [...decimalCandidates].sort((a, b) => {
      const scoreToken = (cand: typeof a) => {
        // 字高為主（主讀數字高通常是刻度文字 2.5~4 倍），信心度為輔
        let score = cand.height * 3.0 + cand.confidence * 0.35;
        if (isScaleTickValue(cand)) score -= 180;
        for (const lbl of hchoLabels) {
          const dist = Math.hypot(cand.x0 - lbl.x0, cand.y0 - lbl.y0);
          if (dist < 220) score += 60;
        }
        return score;
      };
      return scoreToken(b) - scoreToken(a);
    })[0];
  }

  // 2. 尋找 PM2.5：整數 0~999，排除已被選為甲醛或過高的 CO2 (>1000) 與螢幕邊角電池極小雜訊
  const pm25Labels = tokens.filter((t) => /PM2\.?5|ug\/m/i.test(t.text));
  const maxIntegerHeight = Math.max(
    0,
    ...parsedNumbers
      .filter((n) => !n.isDecimal && n.value >= 0 && n.value <= 999)
      .map((n) => n.height)
  );

  const pm25Candidates = parsedNumbers.filter((n) => {
    if (n === bestHcho) return false;
    if (n.isDecimal) return false;
    if (n.value < 0 || n.value > 999) return false;
    // 若存在明確的 HCHO/CO2 橫列，排除與該列同高（±25px）且體積明顯較小的右側 CO2/雜訊數字
    if (bestHcho && Math.abs(n.y0 - bestHcho.y0) < 35 && n.height < maxIntegerHeight * 0.75) {
      return false;
    }
    // 單一位數有時信心度較低，只要字高夠大仍保留
    return n.confidence >= 30 || n.height >= maxIntegerHeight * 0.85;
  });

  let bestPm25: (typeof pm25Candidates)[number] | undefined;
  if (pm25Candidates.length > 0) {
    bestPm25 = [...pm25Candidates].sort((a, b) => {
      const scorePm = (cand: typeof a) => {
        let score = cand.height * 2.5 + cand.confidence * 0.6;
        if (bestHcho && cand.y0 < bestHcho.y0) score += 60;
        for (const lbl of pm25Labels) {
          const dist = Math.hypot(cand.x0 - lbl.x0, cand.y0 - lbl.y0);
          if (dist < 240) score += 80;
        }
        return score;
      };
      return scorePm(b) - scorePm(a);
    })[0];
  }

  return {
    ...(bestPm25 ? { pm25: String(Math.round(bestPm25.value)) } : {}),
    ...(bestHcho ? { formaldehyde: bestHcho.value.toFixed(2) } : {})
  };
};

/**
 * 解析 PM0.3 粒子計數器畫面：
 * - 多格粒子表（如博朗通藍底畫面：左上 0.3µm = 4920、右上 0.5µm = 1540）：取左上角較大的整數
 * - 單一大型數字計數器（如 19,234）：取信心度與字高最大的合理整數
 */
export const parsePm03FromOcrWords = (
  tokens: OcrWordToken[],
  imageHeight: number
): Pick<InstrumentOcrResult, 'pm03'> => {
  const intCandidates = tokens
    .map((token) => {
      const cleaned = cleanNumericToken(token.text);
      if (!cleaned || cleaned.includes('.')) return null;
      const value = Number.parseInt(cleaned, 10);
      if (!Number.isFinite(value) || value < 0 || value > 999999) return null;
      // 忽略畫面極頂端（手機狀態列時間/電量等 <12%）且字高很小的數字
      if (imageHeight > 0 && token.y0 < imageHeight * 0.12 && token.height < 42) {
        return null;
      }
      if (token.confidence < 45) return null;
      return { ...token, value };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (intCandidates.length === 0) return {};

  // 檢查是否存在成對並列兩欄（同列 y 差距小於字高 * 1.5 且左值 >= 右值）
  const sortedByY = [...intCandidates].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  for (let i = 0; i < sortedByY.length; i += 1) {
    const first = sortedByY[i];
    const rowPeers = sortedByY.filter(
      (other) =>
        other !== first &&
        Math.abs(other.y0 - first.y0) <= Math.max(first.height, other.height) * 1.8
    );
    if (rowPeers.length > 0) {
      const rowAll = [first, ...rowPeers].sort((a, b) => a.x0 - b.x0);
      if (rowAll[0].value >= rowAll[1].value && rowAll[0].confidence >= 60) {
        return { pm03: String(rowAll[0].value) };
      }
    }
  }

  // 否則依字高與信心度挑選最醒目的主讀數
  const bestSingle = [...intCandidates].sort(
    (a, b) =>
      b.height * 2 + b.confidence - (a.height * 2 + a.confidence)
  )[0];

  return bestSingle ? { pm03: String(bestSingle.value) } : {};
};

const isCompleteResult = (
  result: InstrumentOcrResult,
  target: OcrScanTarget
): boolean =>
  target === 'pm03'
    ? result.pm03 !== undefined
    : result.pm25 !== undefined && result.formaldehyde !== undefined;

const mergeOcrResult = (
  base: InstrumentOcrResult,
  incoming: InstrumentOcrResult,
  target: OcrScanTarget
): InstrumentOcrResult => {
  if (target === 'pm03') {
    return { pm03: base.pm03 ?? incoming.pm03 };
  }
  return {
    pm25: base.pm25 ?? incoming.pm25,
    formaldehyde: base.formaldehyde ?? incoming.formaldehyde
  };
};

/**
 * 於瀏覽器本機執行免費 Tesseract OCR，嘗試解析儀器螢幕數字（免任何外部 AI 金鑰）
 */
export const recognizeInstrumentMetrics = async (
  source: File | string,
  target: OcrScanTarget
): Promise<InstrumentOcrResult> =>
  enqueueOcr(async () => {
    const [worker, img] = await Promise.all([
      getOcrWorker(),
      loadImageElement(source)
    ]);

    const modes: Array<
      'smoothInvertedLum' | 'smoothInvertedMaxChannel' | 'darkOnLight'
    > =
      target === 'pm03'
        ? ['smoothInvertedLum', 'smoothInvertedMaxChannel', 'darkOnLight']
        : ['smoothInvertedMaxChannel', 'smoothInvertedLum', 'darkOnLight'];

    let accumulated: InstrumentOcrResult = {};
    for (const mode of modes) {
      const canvas = buildPreprocessedCanvas(img, mode);
      const pass = await worker.recognize(canvas, {}, { blocks: true });
      const tokens = extractWordTokens(pass.data.blocks);
      const parsed: InstrumentOcrResult =
        target === 'pm03'
          ? parsePm03FromOcrWords(tokens, canvas.height)
          : parsePm25AndHchoFromOcrWords(tokens);

      accumulated = mergeOcrResult(accumulated, parsed, target);
      if (isCompleteResult(accumulated, target)) {
        return accumulated;
      }
    }

    return accumulated;
  });
