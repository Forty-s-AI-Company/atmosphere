import QRCode from 'qrcode';
import { AIR_QUALITY_THRESHOLDS } from '../constants/airQuality';
import type { CaseReporter } from '../types/auth';
import type { AirPurifierCase, StageRole } from '../types/case';
import {
  deriveCaseSummary,
  formatLocation,
  getCaseElapsedLabel,
  stripBrandPrefix
} from './caseHelpers';

export interface SharePosterResult {
  dataUrl: string;
  qrDataUrl: string | null;
  width: number;
  height: number;
}

interface PosterPhotoItem {
  url: string;
  position: string;
  badge: string;
  badgeBg: string;
  caption?: string;
}

interface PosterMetricRow {
  label: string;
  unit: string;
  beforeText: string;
  midText?: string;
  afterText: string;
  dropBadge: string | null;
  footerText: string;
}

const POSTER_WIDTH = 1080;
const MARGIN_X = 56;
const CONTENT_WIDTH = POSTER_WIDTH - MARGIN_X * 2;
const FONT_STACK =
  '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", -apple-system, BlinkMacSystemFont, sans-serif';

/** 依永久 LINE 加好友連結產生離線永久 QR Code Data URL */
export const generateLineQrDataUrl = async (
  lineUrl: string,
  size = 280
): Promise<string> =>
  QRCode.toDataURL(lineUrl, {
    width: size,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0f172a',
      light: '#ffffff'
    }
  });

const parsePositionPercent = (pos?: string): [number, number] => {
  if (!pos) return [0.5, 0.5];
  const parts = pos.trim().split(/\s+/);
  const parsePart = (raw: string | undefined, fallback: number): number => {
    if (!raw) return fallback;
    if (raw === 'left' || raw === 'top') return 0;
    if (raw === 'right' || raw === 'bottom') return 1;
    if (raw === 'center') return 0.5;
    const num = Number.parseFloat(raw.replace('%', ''));
    return Number.isNaN(num) ? fallback : Math.min(1, Math.max(0, num / 100));
  };
  return [parsePart(parts[0], 0.5), parsePart(parts[1], 0.5)];
};

const loadImageElement = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/**
 * 透過 fetch(cors) 轉 Blob 讀取跨域圖片，避免 Safari 共用非 CORS 快取導致 Canvas 受污染
 */
const loadImageForCanvas = async (
  url: string
): Promise<HTMLImageElement | null> => {
  if (!url) return null;
  if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('/')) {
    return loadImageElement(url);
  }

  try {
    const response = await fetch(url, { mode: 'cors', cache: 'no-store' });
    if (response.ok) {
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const img = await loadImageElement(objectUrl);
      URL.revokeObjectURL(objectUrl);
      if (img) return img;
    }
  } catch {
    // 失敗時回退直載
  }
  return loadImageElement(url);
};

const roundedRectPath = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

const fillRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient
) => {
  ctx.save();
  roundedRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
};

const strokeRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  stroke: string,
  lineWidth = 2
) => {
  ctx.save();
  roundedRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
};

const drawImageCover = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  position?: string
) => {
  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;
  if (!imgW || !imgH) return;

  const [posX, posY] = parsePositionPercent(position);
  const imgRatio = imgW / imgH;
  const boxRatio = w / h;

  let drawW = w;
  let drawH = h;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = (w - drawW) * posX;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = (h - drawH) * posY;
  }

  ctx.save();
  roundedRectPath(ctx, x, y, w, h, 22);
  ctx.clip();
  ctx.drawImage(img, x + offsetX, y + offsetY, drawW, drawH);
  ctx.restore();
};

const wrapTextLines = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] => {
  const lines: string[] = [];
  const paragraphs = text.split(/\r?\n/);

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    let current = '';
    for (const ch of trimmed) {
      const next = current + ch;
      if (ctx.measureText(next).width > maxWidth && current) {
        lines.push(current);
        current = ch;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
};

const getStageBadgeName = (
  scenario: AirPurifierCase['scenario'],
  role: StageRole,
  fallback: string
): string => {
  if (scenario === 'amway_only') {
    return role === 'amway_after' ? '逸新過濾後' : '逸新過濾前';
  }
  return stripBrandPrefix(fallback);
};

const collectCasePhotos = (item: AirPurifierCase): PosterPhotoItem[] => {
  const photos: PosterPhotoItem[] = [];

  for (const stage of item.stages) {
    const stageName = getStageBadgeName(item.scenario, stage.role, stage.badge);
    const badgeBg =
      stage.status === 'safe'
        ? '#059669'
        : stage.status === 'danger'
          ? '#dc2626'
          : '#334155';

    if (stage.evidenceImages.pm03) {
      photos.push({
        url: stage.evidenceImages.pm03,
        position: stage.evidenceImages.pm03Position || '50% 50%',
        badge: `${stageName}・PM0.3`,
        badgeBg,
        caption:
          stage.metrics.pm03 !== null
            ? `PM0.3：${stage.metrics.pm03.toLocaleString()} 顆`
            : undefined
      });
    }

    if (stage.evidenceImages.pm25AndHcho) {
      const parts: string[] = [];
      if (stage.metrics.pm25 !== null) {
        parts.push(`PM2.5：${stage.metrics.pm25} µg/m³`);
      }
      if (stage.metrics.formaldehyde !== null) {
        parts.push(`甲醛：${stage.metrics.formaldehyde.toFixed(2)} mg/m³`);
      }
      photos.push({
        url: stage.evidenceImages.pm25AndHcho,
        position: stage.evidenceImages.pm25AndHchoPosition || '50% 50%',
        badge: `${stageName}・PM2.5/甲醛`,
        badgeBg,
        caption: parts.length > 0 ? parts.join(' ｜ ') : undefined
      });
    }
  }

  if (item.filterComparison?.beforeImg) {
    photos.push({
      url: item.filterComparison.beforeImg,
      position: item.filterComparison.beforePosition || '50% 50%',
      badge: '逸新濾網・使用前',
      badgeBg: '#334155',
      caption: '邊角貼衛生紙遮蔽基準'
    });
  }

  if (item.filterComparison?.afterImg) {
    photos.push({
      url: item.filterComparison.afterImg,
      position: item.filterComparison.afterPosition || '50% 50%',
      badge: '逸新濾網・使用後',
      badgeBg: '#059669',
      caption: '撕下衛生紙對比差異'
    });
  }

  for (const [idx, env] of (item.environmentPhotos ?? []).entries()) {
    if (!env.img) continue;
    photos.push({
      url: env.img,
      position: env.position || '50% 50%',
      badge: `空間環境照 #${idx + 1}`,
      badgeBg: '#d97706',
      caption: env.caption?.trim() || '實測現場空間環境'
    });
  }

  return photos;
};

const calcDropBadge = (
  before: number | null,
  after: number | null
): string | null => {
  if (before === null || after === null || before <= 0 || after >= before) {
    return null;
  }
  if (after === 0) return '↓ 100% 歸零';
  const pct = ((before - after) / before) * 100;
  const formatted =
    pct >= 99.95 ? '99.9%' : pct >= 10 ? `${Math.round(pct)}%` : `${pct.toFixed(1)}%`;
  return `↓ 淨化 ${formatted}`;
};

const buildMetricRows = (item: AirPurifierCase): PosterMetricRow[] => {
  const summary = deriveCaseSummary(item);
  const isAmwayOnly = item.scenario === 'amway_only';
  const baselineStage =
    item.scenario === 'three_stage'
      ? item.stages.find((s) => s.role === 'baseline')
      : undefined;

  const rows: PosterMetricRow[] = [];

  if (summary.beforePm03 !== null || summary.afterPm03 !== null) {
    const dropBadge = calcDropBadge(summary.beforePm03, summary.afterPm03);
    rows.push({
      label: isAmwayOnly ? '室內空間 PM0.3 微粒數' : '出風口 PM0.3 微粒數',
      unit: '顆/L',
      beforeText:
        summary.beforePm03 !== null ? summary.beforePm03.toLocaleString() : '--',
      midText:
        baselineStage?.metrics.pm03 !== null &&
        baselineStage?.metrics.pm03 !== undefined
          ? `無空清 ${baselineStage.metrics.pm03.toLocaleString()}`
          : undefined,
      afterText:
        summary.afterPm03 !== null ? summary.afterPm03.toLocaleString() : '--',
      dropBadge,
      footerText: isAmwayOnly
        ? '高山空氣參考 ~5,000 顆/L'
        : `出風口目標 < ${AIR_QUALITY_THRESHOLDS.pm03SafeMax} 顆/L`
    });
  }

  if (summary.beforePm25 !== null || summary.afterPm25 !== null) {
    rows.push({
      label: isAmwayOnly ? '室內 PM2.5 細懸浮微粒' : '出風口 PM2.5',
      unit: 'µg/m³',
      beforeText:
        summary.beforePm25 !== null ? summary.beforePm25.toLocaleString() : '--',
      midText:
        baselineStage?.metrics.pm25 !== null &&
        baselineStage?.metrics.pm25 !== undefined
          ? `無空清 ${baselineStage.metrics.pm25.toLocaleString()}`
          : undefined,
      afterText:
        summary.afterPm25 !== null ? summary.afterPm25.toLocaleString() : '--',
      dropBadge: calcDropBadge(summary.beforePm25, summary.afterPm25),
      footerText: `安全標準 < ${AIR_QUALITY_THRESHOLDS.pm25SafeMax} µg/m³`
    });
  }

  if (
    summary.beforeFormaldehyde !== null ||
    summary.afterFormaldehyde !== null
  ) {
    rows.push({
      label: isAmwayOnly ? '室內／出風 甲醛 HCHO' : '出風口甲醛 HCHO',
      unit: 'mg/m³',
      beforeText:
        summary.beforeFormaldehyde !== null
          ? summary.beforeFormaldehyde.toFixed(2)
          : '--',
      midText:
        baselineStage?.metrics.formaldehyde !== null &&
        baselineStage?.metrics.formaldehyde !== undefined
          ? `無空清 ${baselineStage.metrics.formaldehyde.toFixed(2)}`
          : undefined,
      afterText:
        summary.afterFormaldehyde !== null
          ? summary.afterFormaldehyde.toFixed(2)
          : '--',
      dropBadge: calcDropBadge(
        summary.beforeFormaldehyde,
        summary.afterFormaldehyde
      ),
      footerText: `安全標準 < ${AIR_QUALITY_THRESHOLDS.formaldehydeSafeMax} mg/m³`
    });
  }

  return rows;
};

/**
 * 繪製並輸出精緻高解析分享海報（含全數據、實拍圖、空間照、現場筆記與專屬永久 LINE QR Code）
 */
export const generateSharePoster = async (
  item: AirPurifierCase,
  contact: CaseReporter | null
): Promise<SharePosterResult> => {
  const photos = collectCasePhotos(item);
  const metricRows = buildMetricRows(item);
  const fullLocation = formatLocation(item.location);
  const elapsedLabel = getCaseElapsedLabel(item);
  const scenarioLabel =
    item.scenario === 'amway_only'
      ? '僅逸新單機前後實測'
      : item.scenario === 'three_stage'
        ? '三階段完整實測對比'
        : '他牌 vs. 逸新對比';

  const qrPromise = contact?.lineUrl
    ? generateLineQrDataUrl(contact.lineUrl, 260)
    : Promise.resolve<string | null>(null);

  const [qrDataUrl, loadedPhotos] = await Promise.all([
    qrPromise,
    Promise.all(photos.map((p) => loadImageForCanvas(p.url)))
  ]);
  const qrImg = qrDataUrl ? await loadImageElement(qrDataUrl) : null;

  // 測量文字換行與動態計算總高度
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;
  mCtx.font = `600 24px ${FONT_STACK}`;
  const noteText = item.odorDescription.trim();
  const noteLines = noteText
    ? wrapTextLines(mCtx, noteText, CONTENT_WIDTH - 64)
    : [];

  const cleanBrandAlias = stripBrandPrefix(item.brandAlias);
  mCtx.font = `900 42px ${FONT_STACK}`;
  const titleLines = wrapTextLines(mCtx, cleanBrandAlias, CONTENT_WIDTH - 64);

  const headerH = 196 + Math.max(1, titleLines.length) * 54;
  const metricsHeaderH = metricRows.length > 0 ? 54 : 0;
  const metricRowH = 154;
  const metricGap = 18;
  const metricsBlockH =
    metricRows.length > 0
      ? metricsHeaderH +
        metricRows.length * metricRowH +
        (metricRows.length - 1) * metricGap +
        28
      : 0;

  const photoRows: Array<PosterPhotoItem[]> = [];
  for (let i = 0; i < photos.length; i += 2) {
    photoRows.push(photos.slice(i, i + 2));
  }
  const photosHeaderH = photoRows.length > 0 ? 54 : 0;
  const photoCardH = 380;
  const photoSingleH = 440;
  const photoRowGap = 20;
  const photosBlockH =
    photoRows.length > 0
      ? photosHeaderH +
        photoRows.reduce(
          (acc, row) => acc + (row.length === 1 ? photoSingleH : photoCardH),
          0
        ) +
        (photoRows.length - 1) * photoRowGap +
        30
      : 0;

  const noteBlockH =
    noteLines.length > 0 ? 86 + noteLines.length * 36 + 26 : 0;

  const footerH = 264;
  const totalHeight =
    48 +
    headerH +
    28 +
    metricsBlockH +
    photosBlockH +
    noteBlockH +
    footerH +
    48;

  const canvas = document.createElement('canvas');
  canvas.width = POSTER_WIDTH;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d')!;

  // 1. 整體淺灰漸層背景
  const bgGrad = ctx.createLinearGradient(0, 0, 0, totalHeight);
  bgGrad.addColorStop(0, '#eef2f7');
  bgGrad.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, POSTER_WIDTH, totalHeight);

  let cursorY = 48;

  // 2. 頂部深色品牌與標題主視覺卡片
  const headerGrad = ctx.createLinearGradient(
    MARGIN_X,
    cursorY,
    POSTER_WIDTH - MARGIN_X,
    cursorY + headerH
  );
  headerGrad.addColorStop(0, '#0f172a');
  headerGrad.addColorStop(0.65, '#0f2922');
  headerGrad.addColorStop(1, '#064e3b');
  fillRoundedRect(ctx, MARGIN_X, cursorY, CONTENT_WIDTH, headerH, 32, headerGrad);

  // 頂部標籤列（品牌 + 地點 + 日期）
  const innerX = MARGIN_X + 32;
  let tagX = innerX;
  const tagY = cursorY + 30;

  const drawTopPill = (
    label: string,
    bg: string,
    fg: string,
    font = `800 20px ${FONT_STACK}`
  ) => {
    ctx.font = font;
    const textW = ctx.measureText(label).width;
    const pillW = textW + 28;
    fillRoundedRect(ctx, tagX, tagY, pillW, 40, 20, bg);
    ctx.fillStyle = fg;
    ctx.textBaseline = 'middle';
    ctx.fillText(label, tagX + 14, tagY + 21);
    tagX += pillW + 12;
  };

  drawTopPill('空氣品質檢測+', '#10b981', '#ffffff');
  drawTopPill(`📍 ${fullLocation}`, 'rgba(255,255,255,0.14)', '#f8fafc');
  drawTopPill(`實測 ${item.testDate}`, 'rgba(255,255,255,0.1)', '#cbd5e1');

  // 主標題（機型）
  let titleY = tagY + 70;
  ctx.font = `900 42px ${FONT_STACK}`;
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'top';
  for (const line of titleLines) {
    ctx.fillText(line, innerX, titleY);
    titleY += 54;
  }

  // 副標題（情境 + 經過時間 + 坪數/濾網）
  const metaY = cursorY + headerH - 70;
  let metaX = innerX;
  const drawSubPill = (text: string, bg: string, fg: string) => {
    ctx.font = `700 20px ${FONT_STACK}`;
    const w = ctx.measureText(text).width + 26;
    if (metaX + w > MARGIN_X + CONTENT_WIDTH - 24) return;
    fillRoundedRect(ctx, metaX, metaY, w, 38, 12, bg);
    ctx.fillStyle = fg;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, metaX + 13, metaY + 20);
    metaX += w + 10;
  };

  drawSubPill(scenarioLabel, 'rgba(56,189,248,0.18)', '#bae6fd');
  drawSubPill(`⏱ ${elapsedLabel}`, 'rgba(16,185,129,0.22)', '#a7f3d0');
  if (item.filterAge.trim()) {
    const label =
      item.scenario === 'amway_only'
        ? `坪數 ${item.filterAge}`
        : `濾網 ${item.filterAge}`;
    drawSubPill(label, 'rgba(255,255,255,0.12)', '#e2e8f0');
  }

  cursorY += headerH + 28;

  // 3. 實測數據對比區
  if (metricRows.length > 0) {
    ctx.font = `900 26px ${FONT_STACK}`;
    ctx.fillStyle = '#0f172a';
    ctx.textBaseline = 'top';
    ctx.fillText('📊 實測前後關鍵數據對比', MARGIN_X, cursorY);
    cursorY += metricsHeaderH;

    for (const row of metricRows) {
      fillRoundedRect(
        ctx,
        MARGIN_X,
        cursorY,
        CONTENT_WIDTH,
        metricRowH,
        24,
        '#ffffff'
      );
      strokeRoundedRect(
        ctx,
        MARGIN_X,
        cursorY,
        CONTENT_WIDTH,
        metricRowH,
        24,
        '#cbd5e1',
        2
      );

      // 指標名稱 + 參考標準
      ctx.font = `800 23px ${FONT_STACK}`;
      ctx.fillStyle = '#334155';
      ctx.textBaseline = 'top';
      ctx.fillText(row.label, MARGIN_X + 28, cursorY + 22);

      ctx.font = `700 18px ${FONT_STACK}`;
      ctx.fillStyle = '#64748b';
      ctx.fillText(`• ${row.footerText}`, MARGIN_X + 28, cursorY + 56);
      if (row.midText) {
        ctx.fillStyle = '#475569';
        ctx.fillText(`基準：${row.midText}`, MARGIN_X + 28, cursorY + 86);
      }

      // 右側數字對比（Before -> Drop -> After）
      const rightEdge = MARGIN_X + CONTENT_WIDTH - 28;
      ctx.textBaseline = 'alphabetic';

      ctx.font = `700 20px ${FONT_STACK}`;
      const unitW = ctx.measureText(row.unit).width;
      ctx.font = `900 50px ${FONT_STACK}`;
      const afterW = ctx.measureText(row.afterText).width;
      const afterX = rightEdge - unitW - 8 - afterW;

      // After 數字（綠）
      ctx.fillStyle = '#059669';
      ctx.fillText(row.afterText, afterX, cursorY + 88);
      ctx.font = `700 20px ${FONT_STACK}`;
      ctx.fillStyle = '#047857';
      ctx.fillText(row.unit, rightEdge - unitW, cursorY + 88);

      // 中間箭頭與降幅徽章
      const arrowCenterX = afterX - 72;
      if (row.dropBadge) {
        ctx.font = `800 17px ${FONT_STACK}`;
        const badgeW = ctx.measureText(row.dropBadge).width + 20;
        fillRoundedRect(
          ctx,
          arrowCenterX - badgeW / 2,
          cursorY + 26,
          badgeW,
          30,
          15,
          '#d1fae5'
        );
        ctx.fillStyle = '#065f46';
        ctx.textBaseline = 'middle';
        ctx.fillText(row.dropBadge, arrowCenterX - badgeW / 2 + 10, cursorY + 42);
      }

      ctx.font = `900 32px ${FONT_STACK}`;
      ctx.fillStyle = '#10b981';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('→', arrowCenterX - 16, cursorY + 88);

      // Before 數字（紅 + 刪除線）
      ctx.font = `800 30px ${FONT_STACK}`;
      const beforeW = ctx.measureText(row.beforeText).width;
      const beforeX = arrowCenterX - 58 - beforeW;
      ctx.fillStyle = '#dc2626';
      ctx.fillText(row.beforeText, beforeX, cursorY + 86);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(beforeX - 3, cursorY + 75);
      ctx.lineTo(beforeX + beforeW + 3, cursorY + 75);
      ctx.stroke();

      // 右下方標註對比圖例
      ctx.font = `700 17px ${FONT_STACK}`;
      ctx.fillStyle = '#94a3b8';
      ctx.textBaseline = 'top';
      ctx.fillText('實測前 → 逸新過濾後', rightEdge - 180, cursorY + 112);

      cursorY += metricRowH + metricGap;
    }

    cursorY += 10;
  }

  // 4. 所有實拍照片（儀器、濾網、空間環境照）
  if (photoRows.length > 0) {
    ctx.font = `900 26px ${FONT_STACK}`;
    ctx.fillStyle = '#0f172a';
    ctx.textBaseline = 'top';
    ctx.fillText(`📷 現場實拍紀錄（共 ${photos.length} 張）`, MARGIN_X, cursorY);
    cursorY += photosHeaderH;

    let photoIdx = 0;
    for (const row of photoRows) {
      const isSingle = row.length === 1;
      const rowH = isSingle ? photoSingleH : photoCardH;
      const colW = isSingle ? CONTENT_WIDTH : (CONTENT_WIDTH - 20) / 2;

      for (let c = 0; c < row.length; c += 1) {
        const photo = row[c];
        const img = loadedPhotos[photoIdx];
        photoIdx += 1;

        const cardX = MARGIN_X + c * (colW + 20);
        const cardY = cursorY;

        fillRoundedRect(ctx, cardX, cardY, colW, rowH, 22, '#0f172a');
        if (img) {
          drawImageCover(ctx, img, cardX, cardY, colW, rowH, photo.position);
        } else {
          ctx.font = `700 22px ${FONT_STACK}`;
          ctx.fillStyle = '#94a3b8';
          ctx.textBaseline = 'middle';
          ctx.fillText('圖片載入失敗', cardX + colW / 2 - 66, cardY + rowH / 2);
        }

        // 左上角標籤
        ctx.font = `800 19px ${FONT_STACK}`;
        const badgeW = Math.min(
          colW - 28,
          ctx.measureText(photo.badge).width + 26
        );
        fillRoundedRect(ctx, cardX + 16, cardY + 16, badgeW, 36, 18, photo.badgeBg);
        ctx.fillStyle = '#ffffff';
        ctx.textBaseline = 'middle';
        ctx.fillText(photo.badge, cardX + 29, cardY + 35);

        // 下方半透明數值 / 說明條
        if (photo.caption) {
          ctx.save();
          roundedRectPath(ctx, cardX, cardY, colW, rowH, 22);
          ctx.clip();
          const barGrad = ctx.createLinearGradient(
            cardX,
            cardY + rowH - 80,
            cardX,
            cardY + rowH
          );
          barGrad.addColorStop(0, 'rgba(15,23,42,0)');
          barGrad.addColorStop(1, 'rgba(15,23,42,0.88)');
          ctx.fillStyle = barGrad;
          ctx.fillRect(cardX, cardY + rowH - 80, colW, 80);

          ctx.font = `700 20px ${FONT_STACK}`;
          ctx.fillStyle = '#f8fafc';
          ctx.textBaseline = 'bottom';
          ctx.fillText(photo.caption, cardX + 18, cardY + rowH - 16, colW - 36);
          ctx.restore();
        }
      }

      cursorY += rowH + photoRowGap;
    }

    cursorY += 10;
  }

  // 5. 現場實測筆記與備註
  if (noteLines.length > 0) {
    const noteCardH = 74 + noteLines.length * 36;
    fillRoundedRect(
      ctx,
      MARGIN_X,
      cursorY,
      CONTENT_WIDTH,
      noteCardH,
      24,
      '#fffbeb'
    );
    strokeRoundedRect(
      ctx,
      MARGIN_X,
      cursorY,
      CONTENT_WIDTH,
      noteCardH,
      24,
      '#fcd34d',
      2
    );

    ctx.font = `900 23px ${FONT_STACK}`;
    ctx.fillStyle = '#92400e';
    ctx.textBaseline = 'top';
    ctx.fillText('📝 現場實測筆記與備註', MARGIN_X + 28, cursorY + 22);

    ctx.font = `600 22px ${FONT_STACK}`;
    ctx.fillStyle = '#78350f';
    let lineY = cursorY + 60;
    for (const line of noteLines) {
      ctx.fillText(line, MARGIN_X + 28, lineY);
      lineY += 36;
    }

    cursorY += noteCardH + 28;
  }

  // 6. 底部 LINE 專屬聯絡名片 + 永久 QR Code
  fillRoundedRect(ctx, MARGIN_X, cursorY, CONTENT_WIDTH, footerH, 28, '#ffffff');
  strokeRoundedRect(
    ctx,
    MARGIN_X,
    cursorY,
    CONTENT_WIDTH,
    footerH,
    28,
    '#bbf7d0',
    2
  );

  // 左側 LINE 綠飾條
  fillRoundedRect(ctx, MARGIN_X + 24, cursorY + 34, 10, footerH - 68, 5, '#06c755');

  const displayPartnerName = contact?.name?.trim() || '空氣品質檢測+ 分享夥伴';
  const displayPartnerId = contact?.partnerId?.trim();

  ctx.textBaseline = 'top';
  ctx.font = `800 20px ${FONT_STACK}`;
  ctx.fillStyle = '#059640';
  ctx.fillText(
    qrImg ? 'LINE 預約免費居家空氣品質檢測' : '空氣品質檢測+ 實測分享見證',
    MARGIN_X + 54,
    cursorY + 36
  );

  ctx.font = `900 40px ${FONT_STACK}`;
  ctx.fillStyle = '#0f172a';
  ctx.fillText(
    displayPartnerName,
    MARGIN_X + 54,
    cursorY + 74,
    qrImg ? CONTENT_WIDTH - 320 : CONTENT_WIDTH - 100
  );

  if (displayPartnerId) {
    ctx.font = `700 20px ${FONT_STACK}`;
    ctx.fillStyle = '#475569';
    ctx.fillText(`專屬服務夥伴・編號 ${displayPartnerId}`, MARGIN_X + 54, cursorY + 132);
  }

  ctx.font = `700 20px ${FONT_STACK}`;
  ctx.fillStyle = '#64748b';
  ctx.fillText(
    qrImg
      ? '長按或掃描右側永久 QR Code 立即加 LINE 好友'
      : '歡迎聯繫實測分享夥伴預約現場檢測',
    MARGIN_X + 54,
    cursorY + 178
  );

  ctx.font = `600 17px ${FONT_STACK}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('atmosphere-red.vercel.app', MARGIN_X + 54, cursorY + 216);

  if (qrImg) {
    const qrBoxSize = 204;
    const qrX = MARGIN_X + CONTENT_WIDTH - qrBoxSize - 28;
    const qrY = cursorY + (footerH - qrBoxSize) / 2;
    fillRoundedRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 20, '#ffffff');
    strokeRoundedRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 20, '#06c755', 4);
    ctx.drawImage(qrImg, qrX + 14, qrY + 14, qrBoxSize - 28, qrBoxSize - 28);

    // 底部 QR 小標記
    fillRoundedRect(
      ctx,
      qrX + qrBoxSize / 2 - 44,
      qrY + qrBoxSize - 15,
      88,
      26,
      13,
      '#06c755'
    );
    ctx.font = `900 14px ${FONT_STACK}`;
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText('LINE 加好友', qrX + qrBoxSize / 2 - 36, qrY + qrBoxSize - 2);
  }

  return {
    dataUrl: canvas.toDataURL('image/png'),
    qrDataUrl,
    width: POSTER_WIDTH,
    height: totalHeight
  };
};
