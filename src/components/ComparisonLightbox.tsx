import { Camera, Filter, Home, Layers, MapPin, Wind, X, ZoomIn } from 'lucide-react';
import type {
  AirPurifierCase,
  EvidenceTab,
  ImageGalleryTarget,
  StageStatus,
  TestScenario,
  TestStage
} from '../types/case';
import {
  buildCaseGallerySlides,
  formatLocation,
  getLightboxTabAvailability,
  stripBrandPrefix
} from '../utils/caseHelpers';

const resolveStageBadge = (scenario: TestScenario, stage: TestStage): string => {
  if (scenario === 'amway_only') {
    return stage.role === 'amway_after' ? '過濾後' : '過濾前';
  }
  return stripBrandPrefix(stage.badge);
};

interface ComparisonLightboxProps {
  lightboxCase: AirPurifierCase;
  activeTab: EvidenceTab;
  isCompactDevice: boolean;
  isPortraitView: boolean;
  isContainedInFrame: boolean;
  onChangeTab: (tab: EvidenceTab) => void;
  onZoomImage: (target: ImageGalleryTarget) => void;
  onClose: () => void;
}

interface StageImageBannerProps {
  imageUrl: string | null;
  imagePosition?: string;
  badge: string;
  status: StageStatus;
  className?: string;
  onZoomImage: (imageUrl: string) => void;
}

function StageImageBanner({
  imageUrl,
  imagePosition = '50% 50%',
  badge,
  status,
  className = '',
  onZoomImage
}: StageImageBannerProps) {
  const badgeColor =
    status === 'safe'
      ? 'bg-emerald-600'
      : status === 'danger'
      ? 'bg-red-600'
      : 'bg-slate-700/90';

  return (
    <div
      style={
        imageUrl
          ? {
              backgroundImage: `url("${imageUrl}")`,
              backgroundPosition: imagePosition
            }
          : undefined
      }
      className={`relative bg-cover bg-slate-900 flex items-center justify-center overflow-hidden ${className}`}
    >
      {!imageUrl && (
        <div className="flex flex-col items-center gap-1 text-slate-400 text-[11px] font-bold px-2 text-center">
          <Camera className="w-6 h-6 opacity-60" />
          <span>未拍攝儀器照片</span>
        </div>
      )}
      <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/35 to-transparent pointer-events-none" />
      <span
        className={`absolute top-2 left-2 max-w-[calc(100%-3rem)] truncate px-2.5 py-0.5 rounded-full text-[11px] font-black text-white shadow ${badgeColor}`}
      >
        {badge}
      </span>
      {imageUrl && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onZoomImage(imageUrl);
          }}
          aria-label="放大看全圖"
          title="放大看全圖"
          className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white border border-white/20 shadow transition"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

interface StageMetricBoxProps {
  label: string;
  valueText: string;
  unit: string;
  status: StageStatus;
  dangerTone: 'red' | 'orange';
  compact?: boolean;
  centered?: boolean;
}

function StageMetricBox({
  label,
  valueText,
  unit,
  status,
  dangerTone,
  compact = false,
  centered = false
}: StageMetricBoxProps) {
  const toneClass =
    status === 'safe'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
      : status === 'danger'
      ? dangerTone === 'red'
        ? 'bg-red-50 border-red-200 text-red-600'
        : 'bg-orange-50 border-orange-200 text-orange-600'
      : 'bg-slate-50 border-slate-200 text-slate-800';

  if (centered) {
    return (
      <div
        className={`rounded-xl border flex flex-col items-center justify-center ${
          compact ? 'px-3 py-2 h-full' : 'px-4 py-3.5'
        } ${toneClass}`}
      >
        {label && (
          <div className="text-[10px] font-extrabold opacity-80 mb-0.5">
            {label}
          </div>
        )}
        <div className="flex items-baseline justify-center gap-1">
          <span
            className={`font-black tracking-tight leading-none ${
              compact ? 'text-2xl' : 'text-3xl sm:text-4xl'
            }`}
          >
            {valueText}
          </span>
          <span className="text-[11px] sm:text-xs font-extrabold opacity-85">
            {unit}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border flex flex-col justify-center ${
        compact ? 'px-2.5 py-2 min-h-0' : 'p-3'
      } ${toneClass}`}
    >
      <div
        className={`font-extrabold opacity-85 truncate ${
          compact ? 'text-[10px]' : 'text-[11px]'
        }`}
      >
        {label}
      </div>
      <div
        className={`flex flex-wrap items-baseline gap-1 ${
          compact ? 'mt-0.5' : 'mt-1'
        }`}
      >
        <span
          className={`font-black tracking-tight leading-none ${
            compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
          }`}
        >
          {valueText}
        </span>
        <span
          className={`font-extrabold opacity-80 ${
            compact ? 'text-[10px]' : 'text-[11px]'
          }`}
        >
          {unit}
        </span>
      </div>
    </div>
  );
}

export function ComparisonLightbox({
  lightboxCase,
  activeTab,
  isCompactDevice,
  isPortraitView,
  isContainedInFrame,
  onChangeTab,
  onZoomImage,
  onClose
}: ComparisonLightboxProps) {
  const availability = getLightboxTabAvailability(lightboxCase);
  const fullLocation = formatLocation(lightboxCase.location);
  const isThreeStage = lightboxCase.stages.length === 3;

  const openCategoryZoom = (url: string, category: EvidenceTab) => {
    onZoomImage({
      slides: buildCaseGallerySlides(lightboxCase),
      initialUrl: url,
      initialCategory: category,
      title: lightboxCase.brandAlias
    });
  };

  const stageGridClass = isPortraitView
    ? isThreeStage
      ? 'grid-rows-3'
      : 'grid-rows-2'
    : isThreeStage
    ? 'grid-cols-3'
    : 'grid-cols-2';

  const filterGridClass = isPortraitView ? 'grid-rows-2' : 'grid-cols-2';

  const tabs: Array<{
    id: EvidenceTab;
    label: string;
    enabled: boolean;
    Icon: typeof Layers;
  }> = [
    {
      id: 'pm25_hcho',
      label: 'PM2.5 & 甲醛',
      enabled: availability.hasPm25,
      Icon: Layers
    },
    {
      id: 'pm03',
      label: 'PM0.3 粒子',
      enabled: availability.hasPm03,
      Icon: Wind
    },
    {
      id: 'filter',
      label: '逸新濾網實拍對比',
      enabled: availability.hasFilter,
      Icon: Filter
    },
    {
      id: 'environment',
      label: '空間環境照',
      enabled: availability.hasEnvironment,
      Icon: Home
    }
  ];

  const backdropPosition = isContainedInFrame ? 'absolute inset-0' : 'fixed inset-0';
  const backdropPadding = isCompactDevice
    ? 'p-0'
    : isContainedInFrame
    ? 'p-3'
    : 'p-4';
  const dialogFrameClass = isCompactDevice
    ? `w-full h-full rounded-none border-0 ${
        !isContainedInFrame
          ? 'pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]'
          : ''
      }`
    : isContainedInFrame
    ? 'w-full h-full max-w-6xl rounded-2xl border border-slate-700'
    : 'w-full max-w-6xl h-[90vh] rounded-3xl border border-slate-700';

  return (
    <div
      onClick={onClose}
      className={`${backdropPosition} z-[80] bg-slate-950/92 backdrop-blur-xs flex items-center justify-center ${backdropPadding}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-slate-50 overflow-hidden shadow-2xl flex flex-col ${dialogFrameClass}`}
      >
        <div
          className={`bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0 ${
            isCompactDevice
              ? !isContainedInFrame
                ? 'px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2'
                : 'px-3 py-2'
              : 'px-4 py-3'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-red-600 text-white text-[11px] font-black shrink-0">
              <MapPin className="w-3 h-3" />
              {fullLocation}
            </span>
            <h3
              className={`font-black truncate ${
                isCompactDevice ? 'text-xs' : 'text-base sm:text-lg'
              }`}
            >
              {lightboxCase.brandAlias} — 實測對比
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="關閉放大對比"
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className={`bg-white border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto shrink-0 ${
            isCompactDevice ? 'px-2.5 py-1.5' : 'px-4 py-2.5 gap-2'
          }`}
        >
          {tabs.map(({ id, label, enabled, Icon }) => (
            <button
              key={id}
              type="button"
              disabled={!enabled}
              onClick={() => onChangeTab(id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap transition ${
                isCompactDevice
                  ? 'min-h-[32px] flex-1 justify-center'
                  : 'min-h-[38px] px-3.5'
              } ${
                !enabled
                  ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                  : activeTab === id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div
          className={`flex-1 min-h-0 ${
            isPortraitView ? 'overflow-y-auto' : 'overflow-hidden'
          } ${isCompactDevice ? 'p-2' : 'p-4'}`}
        >
          {activeTab === 'pm25_hcho' && (
            <div
              className={`h-full min-h-0 grid ${
                isCompactDevice ? 'gap-2' : 'gap-4'
              } ${stageGridClass}`}
            >
              {lightboxCase.stages.map((stage) => {
                const borderClass =
                  stage.status === 'safe'
                    ? 'border-emerald-400'
                    : stage.status === 'danger'
                    ? 'border-red-300'
                    : 'border-slate-200';

                const stageBadge = resolveStageBadge(
                  lightboxCase.scenario,
                  stage
                );
                const isIndoorStage =
                  stage.status === 'baseline' ||
                  (lightboxCase.scenario === 'amway_only' &&
                    stage.role !== 'amway_after');
                const pm25Value =
                  stage.metrics.pm25 !== null
                    ? String(stage.metrics.pm25)
                    : '--';
                const hchoValue =
                  stage.metrics.formaldehyde !== null
                    ? stage.metrics.formaldehyde.toFixed(2)
                    : '--';

                if (isPortraitView) {
                  return (
                    <div
                      key={stage.id}
                      className={`h-full min-h-[145px] rounded-2xl border-2 bg-white overflow-hidden shadow-xs flex flex-row ${borderClass}`}
                    >
                      <StageImageBanner
                        imageUrl={stage.evidenceImages.pm25AndHcho}
                        imagePosition={stage.evidenceImages.pm25AndHchoPosition}
                        badge={stageBadge}
                        status={stage.status}
                        className="w-[45%] h-full shrink-0"
                        onZoomImage={(url) => openCategoryZoom(url, 'pm25_hcho')}
                      />

                      <div className="flex-1 min-w-0 min-h-0 p-2 bg-white grid grid-rows-2 gap-1.5">
                        <StageMetricBox
                          label={isIndoorStage ? '室內 PM2.5' : '出風口 PM2.5'}
                          valueText={pm25Value}
                          unit="µg/m³"
                          status={stage.status}
                          dangerTone="red"
                          compact
                        />
                        <StageMetricBox
                          label={isIndoorStage ? '室內甲醛' : '出風口甲醛'}
                          valueText={hchoValue}
                          unit="mg/m³"
                          status={stage.status}
                          dangerTone="orange"
                          compact
                        />
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={stage.id}
                    className={`h-full min-h-0 rounded-2xl border-2 bg-white overflow-hidden shadow-xs flex flex-col ${borderClass}`}
                  >
                    <StageImageBanner
                      imageUrl={stage.evidenceImages.pm25AndHcho}
                      imagePosition={stage.evidenceImages.pm25AndHchoPosition}
                      badge={stageBadge}
                      status={stage.status}
                      className="flex-1 min-h-0 w-full"
                      onZoomImage={(url) => openCategoryZoom(url, 'pm25_hcho')}
                    />

                    <div
                      className={`shrink-0 bg-white grid grid-cols-2 ${
                        isCompactDevice ? 'p-1.5 gap-1.5' : 'p-3 gap-2.5'
                      }`}
                    >
                      <StageMetricBox
                        label={isIndoorStage ? '室內 PM2.5' : '出風口 PM2.5'}
                        valueText={pm25Value}
                        unit="µg/m³"
                        status={stage.status}
                        dangerTone="red"
                        compact={isCompactDevice}
                      />
                      <StageMetricBox
                        label={isIndoorStage ? '室內甲醛' : '出風口甲醛'}
                        valueText={hchoValue}
                        unit="mg/m³"
                        status={stage.status}
                        dangerTone="orange"
                        compact={isCompactDevice}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'pm03' && (
            <div
              className={`h-full min-h-0 grid ${
                isCompactDevice ? 'gap-2' : 'gap-4'
              } ${stageGridClass}`}
            >
              {lightboxCase.stages.map((stage) => {
                const borderClass =
                  stage.status === 'safe'
                    ? 'border-emerald-400'
                    : stage.status === 'danger'
                    ? 'border-red-300'
                    : 'border-slate-200';

                const stageBadge = resolveStageBadge(
                  lightboxCase.scenario,
                  stage
                );
                const pm03Value =
                  stage.metrics.pm03 !== null
                    ? stage.metrics.pm03.toLocaleString()
                    : '--';

                if (isPortraitView) {
                  return (
                    <div
                      key={stage.id}
                      className={`h-full min-h-[145px] rounded-2xl border-2 bg-white overflow-hidden shadow-xs flex flex-row ${borderClass}`}
                    >
                      <StageImageBanner
                        imageUrl={stage.evidenceImages.pm03}
                        imagePosition={stage.evidenceImages.pm03Position}
                        badge={stageBadge}
                        status={stage.status}
                        className="w-[48%] h-full shrink-0"
                        onZoomImage={(url) => openCategoryZoom(url, 'pm03')}
                      />

                      <div className="flex-1 min-w-0 min-h-0 p-2 bg-white">
                        <StageMetricBox
                          label="PM0.3 微粒數"
                          valueText={pm03Value}
                          unit="顆"
                          status={stage.status}
                          dangerTone="red"
                          compact
                          centered
                        />
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={stage.id}
                    className={`h-full min-h-0 rounded-2xl border-2 bg-white overflow-hidden shadow-xs flex flex-col ${borderClass}`}
                  >
                    <StageImageBanner
                      imageUrl={stage.evidenceImages.pm03}
                      imagePosition={stage.evidenceImages.pm03Position}
                      badge={stageBadge}
                      status={stage.status}
                      className="flex-1 min-h-0 w-full"
                      onZoomImage={(url) => openCategoryZoom(url, 'pm03')}
                    />

                    <div
                      className={`shrink-0 bg-white ${
                        isCompactDevice ? 'p-1.5' : 'p-3'
                      }`}
                    >
                      <StageMetricBox
                        label=""
                        valueText={pm03Value}
                        unit="顆"
                        status={stage.status}
                        dangerTone="red"
                        compact={isCompactDevice}
                        centered
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'filter' && lightboxCase.filterComparison && (
            <div
              className={`h-full min-h-0 grid ${
                isCompactDevice ? 'gap-2' : 'gap-4'
              } ${filterGridClass}`}
            >
              <div className="h-full min-h-0 rounded-2xl border-2 border-slate-200 overflow-hidden shadow-xs bg-slate-900">
                <div
                  style={{
                    backgroundImage: `url("${lightboxCase.filterComparison.beforeImg}")`,
                    backgroundPosition:
                      lightboxCase.filterComparison.beforePosition || '50% 50%'
                  }}
                  className="relative h-full w-full bg-cover"
                >
                  <span className="absolute top-2.5 left-2.5 px-3 py-1 rounded-full bg-slate-900/90 text-white text-xs font-black shadow-md border border-white/15">
                    使用前（邊角貼衛生紙遮蔽）
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      openCategoryZoom(
                        lightboxCase.filterComparison!.beforeImg,
                        'filter'
                      )
                    }
                    aria-label="放大看全圖"
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white border border-white/20 shadow"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="h-full min-h-0 rounded-2xl border-2 border-emerald-400 overflow-hidden shadow-xs bg-slate-900">
                <div
                  style={{
                    backgroundImage: `url("${lightboxCase.filterComparison.afterImg}")`,
                    backgroundPosition:
                      lightboxCase.filterComparison.afterPosition || '50% 50%'
                  }}
                  className="relative h-full w-full bg-cover"
                >
                  <span className="absolute top-2.5 left-2.5 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-black shadow-md">
                    使用後（撕下衛生紙對比）
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      openCategoryZoom(
                        lightboxCase.filterComparison!.afterImg,
                        'filter'
                      )
                    }
                    aria-label="放大看全圖"
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white border border-white/20 shadow"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'environment' &&
            lightboxCase.environmentPhotos &&
            lightboxCase.environmentPhotos.length > 0 && (
              <div
                className={`h-full min-h-0 grid ${
                  isCompactDevice ? 'gap-2' : 'gap-4'
                } ${
                  lightboxCase.environmentPhotos.length === 1
                    ? 'grid-cols-1'
                    : isPortraitView
                    ? 'grid-cols-1 auto-rows-fr'
                    : lightboxCase.environmentPhotos.length <= 2
                    ? 'grid-cols-2'
                    : 'grid-cols-2 auto-rows-fr'
                }`}
              >
                {lightboxCase.environmentPhotos.map((photo, idx) => (
                  <div
                    key={photo.id || `${lightboxCase.id}-env-${idx}`}
                    className="h-full min-h-[160px] rounded-2xl border-2 border-amber-300 overflow-hidden shadow-xs bg-slate-900"
                  >
                    <div
                      style={{
                        backgroundImage: `url("${photo.img}")`,
                        backgroundPosition: photo.position || '50% 50%'
                      }}
                      className="relative h-full w-full bg-cover"
                    >
                      <span className="absolute top-2.5 left-2.5 max-w-[calc(100%-3.5rem)] truncate px-3 py-1 rounded-full bg-slate-900/90 text-white text-xs font-black shadow-md border border-white/15">
                        {photo.caption?.trim() || `空間環境照 #${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          openCategoryZoom(photo.img, 'environment')
                        }
                        aria-label="放大看全圖"
                        className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white border border-white/20 shadow"
                      >
                        <ZoomIn className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
