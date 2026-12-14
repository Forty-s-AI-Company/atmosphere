import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  Clock,
  FileText,
  Home,
  Lock,
  MapPin,
  Pencil,
  Share2,
  ShieldCheck,
  Trash2,
  ZoomIn
} from 'lucide-react';
import { AIR_QUALITY_THRESHOLDS } from '../constants/airQuality';
import type { AirPurifierCase, ImageGalleryTarget } from '../types/case';
import {
  buildCaseGallerySlides,
  deriveCaseSummary,
  findStageByRole,
  getCaseElapsedLabel,
  stripBrandPrefix
} from '../utils/caseHelpers';

interface CaseCardProps {
  item: AirPurifierCase;
  isSwapped: boolean;
  isPortraitView: boolean;
  canManage: boolean;
  canViewNotes?: boolean;
  onToggleSwap: (id: string) => void;
  onOpenLightbox: (item: AirPurifierCase) => void;
  onOpenNote: (item: AirPurifierCase) => void;
  onShareCase: (item: AirPurifierCase) => void;
  onZoomImage: (target: ImageGalleryTarget) => void;
  onEdit: (item: AirPurifierCase) => void;
  onDelete: (id: string) => void;
}

interface MetricTileProps {
  label: string;
  unit: string;
  standardText: string;
  beforeValue: number | null;
  afterValue: number | null;
  isSwapped: boolean;
  isDangerBefore: boolean;
  dangerTone: 'red' | 'orange';
  formatValue: (val: number) => string;
}

function MetricTile({
  label,
  unit,
  standardText,
  beforeValue,
  afterValue,
  isSwapped,
  isDangerBefore,
  dangerTone,
  formatValue
}: MetricTileProps) {
  const isSafeState = isSwapped || !isDangerBefore;

  const containerStyle = isSafeState
    ? isSwapped
      ? 'bg-emerald-50 border-emerald-300'
      : 'bg-emerald-50/70 border-emerald-200'
    : dangerTone === 'red'
    ? 'bg-red-50 border-red-200/90'
    : 'bg-orange-50 border-orange-200/90';

  const titleColor = isSafeState
    ? 'text-emerald-800'
    : dangerTone === 'red'
    ? 'text-red-800'
    : 'text-orange-800';

  const valueColor = isSafeState
    ? 'text-emerald-600'
    : dangerTone === 'red'
    ? 'text-red-600'
    : 'text-orange-600';

  const unitColor = isSafeState
    ? 'text-emerald-700'
    : dangerTone === 'red'
    ? 'text-red-700'
    : 'text-orange-700';

  const footerColor = isSafeState
    ? 'text-emerald-800/80'
    : dangerTone === 'red'
    ? 'text-red-800/80'
    : 'text-orange-800/80';

  return (
    <div
      className={`rounded-xl border p-2 sm:p-2.5 lg:p-4 transition-colors ${containerStyle}`}
    >
      <div
        className={`flex items-center justify-between text-[11px] sm:text-xs font-extrabold ${titleColor}`}
      >
        <span>{label}</span>
        {isSafeState ? (
          <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
        ) : (
          <AlertTriangle
            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
              dangerTone === 'red' ? 'text-red-600' : 'text-orange-600'
            }`}
          />
        )}
      </div>

      {!isSwapped ? (
        <div className="my-1 lg:my-1.5 flex items-baseline gap-1 min-w-0">
          <span
            className={`text-xl sm:text-2xl lg:text-4xl font-black tracking-tight leading-none ${valueColor}`}
          >
            {beforeValue !== null ? formatValue(beforeValue) : '--'}
          </span>
          <span
            className={`text-xs font-extrabold whitespace-nowrap shrink-0 ${unitColor}`}
          >
            {unit}
          </span>
        </div>
      ) : (
        <div className="my-1 lg:my-1.5 flex flex-wrap items-baseline gap-x-1 gap-y-0.5 min-w-0">
          <span className="text-xs sm:text-sm lg:text-base font-black text-red-600 line-through opacity-80 whitespace-nowrap">
            {beforeValue !== null ? formatValue(beforeValue) : '--'}
          </span>
          <ArrowRight className="w-3 h-3 text-emerald-600 shrink-0 self-center" />
          <span className="inline-flex items-baseline gap-0.5 whitespace-nowrap">
            <span className="text-lg sm:text-2xl lg:text-3xl font-black text-emerald-600 leading-none">
              {afterValue !== null ? formatValue(afterValue) : '--'}
            </span>
            <span className="text-[11px] sm:text-xs font-extrabold text-emerald-700 whitespace-nowrap">
              {unit}
            </span>
          </span>
        </div>
      )}

      <div
        className={`text-[10px] sm:text-[11px] font-bold flex items-center gap-1 leading-tight ${footerColor}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
        <span className="truncate">{standardText}</span>
      </div>
    </div>
  );
}

export function CaseCard({
  item,
  isSwapped,
  isPortraitView,
  canManage,
  canViewNotes = true,
  onToggleSwap,
  onOpenLightbox,
  onOpenNote,
  onShareCase,
  onZoomImage,
  onEdit,
  onDelete
}: CaseCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const summary = deriveCaseSummary(item);
  const beforeStage =
    findStageByRole(item.stages, 'competitor_or_before') ?? item.stages[0];
  const afterStage =
    findStageByRole(item.stages, 'amway_after') ??
    item.stages[item.stages.length - 1];

  const hasPm03 =
    summary.beforePm03 !== null || summary.afterPm03 !== null;
  const hasPm25 =
    summary.beforePm25 !== null || summary.afterPm25 !== null;
  const hasFormaldehyde =
    summary.beforeFormaldehyde !== null || summary.afterFormaldehyde !== null;

  const hasPm25Mode =
    hasPm25 ||
    hasFormaldehyde ||
    Boolean(
      beforeStage?.evidenceImages.pm25AndHcho ||
        afterStage?.evidenceImages.pm25AndHcho
    );
  const hasPm03Mode =
    hasPm03 ||
    Boolean(beforeStage?.evidenceImages.pm03 || afterStage?.evidenceImages.pm03);
  const canToggleMetricMode = hasPm25Mode && hasPm03Mode;

  const [metricMode, setMetricMode] = useState<'auto' | 'pm25' | 'pm03'>('auto');

  useEffect(() => {
    setMetricMode('auto');
  }, [hasPm25, hasFormaldehyde, hasPm03]);

  const activeMetricMode: 'pm25' | 'pm03' =
    metricMode === 'pm03' && hasPm03Mode
      ? 'pm03'
      : metricMode === 'pm25' && hasPm25Mode
        ? 'pm25'
        : hasPm25 || hasFormaldehyde
          ? 'pm25'
          : hasPm03Mode
            ? 'pm03'
            : hasPm25Mode
              ? 'pm25'
              : 'pm03';

  const activeStage = isSwapped ? afterStage : beforeStage;
  const modeCardImg =
    activeMetricMode === 'pm03'
      ? activeStage?.evidenceImages.pm03
      : activeStage?.evidenceImages.pm25AndHcho;
  const modeCardPos =
    activeMetricMode === 'pm03'
      ? activeStage?.evidenceImages.pm03Position
      : activeStage?.evidenceImages.pm25AndHchoPosition;

  const activeCardImg =
    modeCardImg || (isSwapped ? summary.cardAfterImg : summary.cardBeforeImg);
  const activeCardPos =
    (modeCardImg ? modeCardPos : undefined) ||
    (isSwapped ? summary.cardAfterPos : summary.cardBeforePos);

  const isAmwayOnly = item.scenario === 'amway_only';
  const amwayModelTag =
    item.brandAlias.includes('MINI') ||
    item.tags.includes('#逸新MINI') ||
    item.stages.some((s) => s.badge.includes('MINI'))
      ? '逸新 MINI'
      : item.brandAlias.includes('SKY') ||
          item.tags.includes('#逸新SKY') ||
          item.stages.some((s) => s.badge.includes('SKY'))
        ? '逸新 SKY'
        : '逸新';
  const isPmDanger =
    summary.beforePm03 !== null &&
    summary.beforePm03 >=
      (isAmwayOnly
        ? AIR_QUALITY_THRESHOLDS.pm03IndoorAlert
        : AIR_QUALITY_THRESHOLDS.pm03SafeMax);
  const isPm25Danger =
    summary.beforePm25 !== null &&
    summary.beforePm25 >= AIR_QUALITY_THRESHOLDS.pm25SafeMax;
  const isFormDanger =
    summary.beforeFormaldehyde !== null &&
    summary.beforeFormaldehyde >= AIR_QUALITY_THRESHOLDS.formaldehydeSafeMax;

  const visibleTiles: Array<{
    key: string;
    label: string;
    unit: string;
    standardText: string;
    beforeValue: number | null;
    afterValue: number | null;
    isDangerBefore: boolean;
    dangerTone: 'red' | 'orange';
    formatValue: (val: number) => string;
  }> = [];

  if (activeMetricMode === 'pm25') {
    if (hasPm25 || !hasFormaldehyde) {
      visibleTiles.push({
        key: 'pm25',
        label: isAmwayOnly ? '室內/出風 PM2.5' : '出風口 PM2.5',
        unit: 'µg/m³',
        standardText: `安全標準 < ${AIR_QUALITY_THRESHOLDS.pm25SafeMax}`,
        beforeValue: summary.beforePm25,
        afterValue: summary.afterPm25,
        isDangerBefore: isPm25Danger,
        dangerTone: 'red',
        formatValue: (val) => val.toLocaleString()
      });
    }

    if (hasFormaldehyde) {
      visibleTiles.push({
        key: 'formaldehyde',
        label: isAmwayOnly ? '室內/出風甲醛' : '出風口甲醛',
        unit: 'mg/m³',
        standardText: `安全標準 < ${AIR_QUALITY_THRESHOLDS.formaldehydeSafeMax}`,
        beforeValue: summary.beforeFormaldehyde,
        afterValue: summary.afterFormaldehyde,
        isDangerBefore: isFormDanger,
        dangerTone: 'orange',
        formatValue: (val) => val.toFixed(2)
      });
    }
  } else {
    let pm03StandardText = `出風口目標 < ${AIR_QUALITY_THRESHOLDS.pm03SafeMax} 顆`;
    if (isAmwayOnly) {
      if (
        isSwapped &&
        summary.beforePm03 !== null &&
        summary.afterPm03 !== null &&
        summary.beforePm03 > 0 &&
        summary.beforePm03 > summary.afterPm03
      ) {
        const dropPct =
          ((summary.beforePm03 - summary.afterPm03) / summary.beforePm03) * 100;
        const pctLabel =
          dropPct >= 99.95
            ? '99.9%'
            : dropPct >= 10
              ? `${Math.round(dropPct)}%`
              : `${dropPct.toFixed(1)}%`;
        pm03StandardText = `淨化降幅 ${pctLabel}（高山 ~5,000）`;
      } else {
        pm03StandardText = '高山空氣參考 ~5,000 顆';
      }
    }

    visibleTiles.push({
      key: 'pm03',
      label: isAmwayOnly ? '室內空間 PM0.3' : '出風口 PM0.3',
      unit: '顆',
      standardText: pm03StandardText,
      beforeValue: summary.beforePm03,
      afterValue: summary.afterPm03,
      isDangerBefore: isPmDanger,
      dangerTone: 'red',
      formatValue: (val) => val.toLocaleString()
    });
  }

  const beforeBadgeLabel = isAmwayOnly
    ? '⚠ 過濾前室內空氣實測'
    : '⚠ 實測前 / 他牌出風口實拍';

  const elapsedLabel = getCaseElapsedLabel(item);

  return (
    <article className="h-full min-h-full shrink-0 snap-start bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col">
      <div
        className={`flex-1 min-h-0 flex ${
          isPortraitView ? 'flex-col' : 'flex-row'
        }`}
      >
        {/* 實拍圖片（直式自動填滿剩餘上半部空間；橫向維持左側固定比例） */}
        <div
          onClick={() => onOpenLightbox(item)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onOpenLightbox(item)}
          style={
            activeCardImg
              ? {
                  backgroundImage: `url("${activeCardImg}")`,
                  backgroundPosition: activeCardPos
                }
              : undefined
          }
          className={`relative shrink-0 cursor-pointer bg-cover bg-slate-900 flex items-center justify-center transition-all duration-300 ${
            isPortraitView
              ? 'flex-1 min-h-[180px] w-full'
              : 'w-5/12 lg:w-1/2 h-full'
          }`}
        >
          {!activeCardImg && (
            <div className="flex flex-col items-center gap-1.5 text-slate-400 text-xs font-bold">
              <Camera className="w-7 h-7 opacity-60" />
              <span>尚未上傳實拍照片</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

          <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950/80 backdrop-blur-xs text-white text-xs font-extrabold border border-white/15 shadow-sm">
            <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            {summary.fullLocation}
          </div>

          {canManage && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute top-2.5 right-2.5 flex items-center gap-1.5"
            >
              {!confirmingDelete ? (
                <>
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    title="編輯此筆實測案例"
                    className="p-1.5 rounded-lg bg-slate-950/80 hover:bg-sky-600 text-white border border-white/15 transition"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    title="刪除此筆實測案例"
                    className="p-1.5 rounded-lg bg-slate-950/80 hover:bg-red-600 text-white border border-white/15 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-1 bg-slate-950/90 p-1 rounded-lg border border-red-400/50">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmingDelete(false);
                      onDelete(item.id);
                    }}
                    className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-700 text-white text-[10px] font-black"
                  >
                    確定刪除
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="px-1.5 py-0.5 rounded bg-slate-700 text-slate-200 text-[10px] font-bold"
                  >
                    取消
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
            <span
              className={`px-2.5 py-1 rounded-lg text-[11px] font-black text-white shadow ${
                isSwapped ? 'bg-emerald-600' : 'bg-red-600'
              }`}
            >
              {isSwapped
                ? `✓ 換測${amwayModelTag}${amwayModelTag === '逸新' ? '後實拍' : ' 後實拍'}`
                : beforeBadgeLabel}
            </span>

            {activeCardImg && (
              <div className="flex items-center gap-1.5 shrink-0">
                {(item.environmentPhotos?.length ?? 0) > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const envPhotos = item.environmentPhotos ?? [];
                      onZoomImage({
                        slides: buildCaseGallerySlides(item),
                        initialUrl: envPhotos[0].img,
                        initialCategory: 'environment',
                        title: item.brandAlias
                      });
                    }}
                    aria-label={`檢視空間環境照（${item.environmentPhotos?.length ?? 0} 張）`}
                    title="查看單純空間環境照"
                    className="px-2 py-1 rounded-lg bg-slate-950/80 hover:bg-slate-900 text-white border border-white/20 shadow text-[11px] font-black flex items-center gap-1 transition"
                  >
                    <Home className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>空間照 {item.environmentPhotos?.length}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onZoomImage({
                      slides: buildCaseGallerySlides(item),
                      initialUrl: activeCardImg,
                      initialCategory: 'all',
                      title: item.brandAlias
                    });
                  }}
                  aria-label="放大檢視完整圖片"
                  title="放大看全圖"
                  className="p-1.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 text-white border border-white/20 shadow transition shrink-0"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 機型、儀表板與操作按鈕（直式緊貼底部呈現、過矮時可滾動；橫向維持右側滿高） */}
        <div
          className={`flex flex-col justify-between min-w-0 ${
            isPortraitView
              ? 'shrink-0 max-h-[60%] overflow-y-auto p-3 sm:p-4'
              : 'flex-1 min-h-0 overflow-hidden p-2.5 sm:p-3.5 lg:p-5'
          }`}
        >
          <div
            className={
              isPortraitView
                ? 'shrink-0'
                : 'flex-1 min-h-0 flex flex-col justify-center'
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 border-b border-slate-100">
              <div className="min-w-0 flex-1">
                <h2 className="text-sm sm:text-base lg:text-xl font-black text-slate-900 leading-tight truncate">
                  {stripBrandPrefix(item.brandAlias)}
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-[10px] sm:text-xs font-extrabold px-2 py-0.5 rounded-md shrink-0 transition-colors ${
                  isSwapped
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Clock className="w-3 h-3 shrink-0" />
                <span>{isSwapped ? elapsedLabel : `實測 ${item.testDate}`}</span>
              </span>
            </div>

            {(item.filterAge.trim() || canToggleMetricMode) && (
              <div className="mt-1.5 flex items-center justify-between gap-2">
                {item.filterAge.trim() ? (
                  <p className="text-[11px] font-bold text-slate-500 truncate">
                    {isAmwayOnly
                      ? `實測坪數：${item.filterAge}`
                      : `濾網使用：${item.filterAge}`}
                  </p>
                ) : (
                  <span className="text-[11px] font-bold text-slate-400">
                    切換圖文數據
                  </span>
                )}

                {canToggleMetricMode && (
                  <div
                    role="group"
                    aria-label="切換顯示數據與照片"
                    className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200 shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => setMetricMode('pm25')}
                      className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-black transition ${
                        activeMetricMode === 'pm25'
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      PM2.5/甲醛
                    </button>
                    <button
                      type="button"
                      onClick={() => setMetricMode('pm03')}
                      className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-black transition ${
                        activeMetricMode === 'pm03'
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      PM0.3
                    </button>
                  </div>
                )}
              </div>
            )}

            <div
              className={`mt-2.5 lg:mt-4 grid gap-2 lg:gap-3 ${
                visibleTiles.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              {visibleTiles.map((tile) => (
                <MetricTile
                  key={tile.key}
                  label={tile.label}
                  unit={tile.unit}
                  standardText={tile.standardText}
                  beforeValue={tile.beforeValue}
                  afterValue={tile.afterValue}
                  isSwapped={isSwapped}
                  isDangerBefore={tile.isDangerBefore}
                  dangerTone={tile.dangerTone}
                  formatValue={tile.formatValue}
                />
              ))}
            </div>
          </div>

          <div className="mt-2 lg:mt-3 pt-2 lg:pt-3 border-t border-slate-100 flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSwap(item.id)}
              className={`flex-1 min-h-[36px] lg:min-h-[42px] px-2 sm:px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition ${
                isSwapped
                  ? 'bg-emerald-800 text-white'
                  : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white'
              }`}
            >
              <span>✦ 換機實測</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenLightbox(item)}
              className="flex-1 min-h-[36px] lg:min-h-[42px] px-2 sm:px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition"
            >
              <ZoomIn className="w-4 h-4 text-sky-400 shrink-0" />
              <span>放大對比</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenNote(item)}
              aria-label="查看實測備註"
              title={
                canViewNotes
                  ? '查看現場筆記與備註'
                  : '登入夥伴帳號後可查看實測備註'
              }
              className="min-h-[36px] lg:min-h-[42px] px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 flex items-center justify-center gap-0.5 shrink-0 transition"
            >
              <FileText className="w-4 h-4" />
              {!canViewNotes && <Lock className="w-3 h-3 opacity-75" />}
            </button>

            <button
              type="button"
              onClick={() => onShareCase(item)}
              aria-label="分享實測圖片"
              title="產生實測分享圖（含數據與 LINE QR Code）"
              className="min-h-[36px] lg:min-h-[42px] px-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 flex items-center justify-center shrink-0 transition"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
