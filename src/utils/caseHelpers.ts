import { AIR_QUALITY_THRESHOLDS } from '../constants/airQuality';
import type { CaseReporter, PartnerProfile } from '../types/auth';
import type {
  AirPurifierCase,
  AmwayModel,
  CaseLocation,
  CaseSummary,
  ElapsedTimeInfo,
  EnvironmentPhoto,
  EvidenceTab,
  GallerySlide,
  ReportFormState,
  StageFormInput,
  StageRole,
  TestStage
} from '../types/case';

const DEFAULT_IMG_POS = '50% 50%';

/** 移除舊資料或字樣中的前綴品牌名稱，統一顯示為「逸新」 */
export const stripBrandPrefix = (text: string): string =>
  text.replace(/安麗\s*/g, '');

/** 格式化行政區顯示名稱 */
export const formatLocation = (location: CaseLocation): string =>
  `${location.city}・${location.district}`;

/** 安全解析整數，保留合法的 0 值，空字串或無效值回傳 null */
export const parseOptionalInt = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isNaN(parsed) ? null : parsed;
};

/** 安全解析浮點數，保留合法的 0 值，空字串或無效值回傳 null */
export const parseOptionalFloat = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number.parseFloat(trimmed);
  return Number.isNaN(parsed) ? null : parsed;
};

/** 依起訖時間計算經過時間顯示文字 */
export const formatElapsedDuration = (
  startAt?: string,
  endAt?: string
): string | null => {
  if (!startAt || !endAt) return null;
  const start = new Date(startAt).getTime();
  const end = new Date(endAt).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;

  const diffMinutes = Math.round((end - start) / 60000);
  if (diffMinutes < 1) return '不到 1 分鐘';
  if (diffMinutes < 60) return `經過 ${diffMinutes} 分鐘`;

  const diffHours = Math.floor(diffMinutes / 60);
  const remMinutes = diffMinutes % 60;
  if (diffHours < 24) {
    return remMinutes > 0
      ? `經過 ${diffHours} 小時 ${remMinutes} 分鐘`
      : `經過 ${diffHours} 小時`;
  }

  const diffDays = Math.floor(diffHours / 24);
  const remHours = diffHours % 24;
  if (diffDays >= 7 && diffDays % 7 === 0 && remHours === 0) {
    return `經過 ${diffDays / 7} 週`;
  }
  return remHours > 0
    ? `經過 ${diffDays} 天 ${remHours} 小時`
    : `經過 ${diffDays} 天`;
};

/** 格式化 YYYY-MM-DDTHH:mm 為可讀時間 */
export const formatDateTimeDisplay = (raw?: string): string => {
  if (!raw) return '';
  return raw.replace('T', ' ');
};

/** 取得卡片上要顯示的「經過時間」文字 */
export const getCaseElapsedLabel = (item: AirPurifierCase): string => {
  const info = item.elapsedTime;
  if (info?.mode === 'text' && info.text?.trim()) {
    return info.text.trim();
  }
  if (info?.mode === 'exact') {
    const calculated = formatElapsedDuration(info.startAt, info.endAt);
    if (calculated) return calculated;
  }

  const beforeStage =
    findStageByRole(item.stages, 'competitor_or_before') ?? item.stages[0];
  const afterStage =
    findStageByRole(item.stages, 'amway_after') ??
    item.stages[item.stages.length - 1];
  const fromStages = formatElapsedDuration(
    beforeStage?.measuredAt,
    afterStage?.measuredAt
  );
  if (fromStages) return fromStages;

  return '換機實測對比';
};

/** 依階段角色從 stages 中取得對應階段 */
export const findStageByRole = (
  stages: TestStage[],
  role: StageRole
): TestStage | undefined => stages.find((stage) => stage.role === role);

/** 優先使用 PM2.5 & 甲醛儀器實拍作為封面，無該照時再回退 PM0.3 計數器實拍 */
const resolveStageCoverImg = (stage?: TestStage) => {
  if (stage?.evidenceImages.pm25AndHcho) {
    return {
      url: stage.evidenceImages.pm25AndHcho,
      pos: stage.evidenceImages.pm25AndHchoPosition || DEFAULT_IMG_POS
    };
  }
  if (stage?.evidenceImages.pm03) {
    return {
      url: stage.evidenceImages.pm03,
      pos: stage.evidenceImages.pm03Position || DEFAULT_IMG_POS
    };
  }
  return null;
};

/** 由單一真實來源 stages 衍生卡片摘要數據與代表圖片 */
export const deriveCaseSummary = (item: AirPurifierCase): CaseSummary => {
  const beforeStage =
    findStageByRole(item.stages, 'competitor_or_before') ?? item.stages[0];
  const afterStage =
    findStageByRole(item.stages, 'amway_after') ??
    item.stages[item.stages.length - 1];

  const resolvedBefore = resolveStageCoverImg(beforeStage);
  const resolvedAfter = resolveStageCoverImg(afterStage);

  return {
    fullLocation: formatLocation(item.location),
    beforePm03: beforeStage?.metrics.pm03 ?? null,
    afterPm03: afterStage?.metrics.pm03 ?? null,
    beforePm25: beforeStage?.metrics.pm25 ?? null,
    afterPm25: afterStage?.metrics.pm25 ?? null,
    beforeFormaldehyde: beforeStage?.metrics.formaldehyde ?? null,
    afterFormaldehyde: afterStage?.metrics.formaldehyde ?? null,
    cardBeforeImg:
      resolvedBefore?.url ??
      item.filterComparison?.beforeImg ??
      item.environmentPhotos?.[0]?.img ??
      '',
    cardAfterImg:
      resolvedAfter?.url ??
      item.filterComparison?.afterImg ??
      item.environmentPhotos?.[0]?.img ??
      '',
    cardBeforePos:
      resolvedBefore?.pos ??
      item.filterComparison?.beforePosition ??
      item.environmentPhotos?.[0]?.position ??
      DEFAULT_IMG_POS,
    cardAfterPos:
      resolvedAfter?.pos ??
      item.filterComparison?.afterPosition ??
      item.environmentPhotos?.[0]?.position ??
      DEFAULT_IMG_POS
  };
};

/** 計算燈箱四個 Nav-Tab 的可用狀態 */
export const getLightboxTabAvailability = (item: AirPurifierCase | null) => {
  if (!item) {
    return {
      hasPm25: false,
      hasPm03: false,
      hasFilter: false,
      hasEnvironment: false
    };
  }
  return {
    hasPm25: item.stages.some((s) => Boolean(s.evidenceImages.pm25AndHcho)),
    hasPm03: item.stages.some((s) => Boolean(s.evidenceImages.pm03)),
    hasFilter: Boolean(
      item.filterComparison?.beforeImg && item.filterComparison?.afterImg
    ),
    hasEnvironment: Boolean(
      item.environmentPhotos?.some((photo) => Boolean(photo.img))
    )
  };
};

/** 取得燈箱預設開啟的第一個有效分頁 */
export const getFirstAvailableTab = (item: AirPurifierCase): EvidenceTab => {
  const availability = getLightboxTabAvailability(item);
  if (availability.hasPm25) return 'pm25_hcho';
  if (availability.hasPm03) return 'pm03';
  if (availability.hasFilter) return 'filter';
  if (availability.hasEnvironment) return 'environment';
  return 'pm25_hcho';
};

/** 判斷案例是否超標（單機室內參考 >= 5,000 顆，他牌出風口參考 >= 100 顆，或甲醛 >= 0.08） */
export const isCaseExceeded = (item: AirPurifierCase): boolean => {
  const summary = deriveCaseSummary(item);
  const pm03Limit =
    item.scenario === 'amway_only'
      ? AIR_QUALITY_THRESHOLDS.pm03IndoorAlert
      : AIR_QUALITY_THRESHOLDS.pm03SafeMax;
  const pmExceeded =
    summary.beforePm03 !== null && summary.beforePm03 >= pm03Limit;
  const hchoExceeded =
    summary.beforeFormaldehyde !== null &&
    summary.beforeFormaldehyde >= AIR_QUALITY_THRESHOLDS.formaldehydeSafeMax;
  return pmExceeded || hchoExceeded;
};

/** 計算目前資料庫實測統計 */
export const computeDatabaseStats = (cases: AirPurifierCase[]) => {
  const totalCount = cases.length;
  if (totalCount === 0) {
    return { totalCount: 0, exceededRate: 0 };
  }
  const exceededCount = cases.filter(isCaseExceeded).length;
  return {
    totalCount,
    exceededRate: Math.round((exceededCount / totalCount) * 100)
  };
};

/** 將填報表單轉換為正規化 AirPurifierCase */
export const buildCaseFromForm = (
  form: ReportFormState,
  reporter?: PartnerProfile | null,
  existingId?: string
): AirPurifierCase => {
  const district = form.district.trim() || '市區';
  const amwayLabel = form.amwayModel === 'MINI' ? '逸新 MINI' : '逸新 SKY';
  const brandAlias =
    form.scenario === 'amway_only'
      ? `${amwayLabel}（單機前後實測）`
      : form.brandAlias.trim() || '市售清淨機實測';
  const filterAge = form.filterAge.trim();
  const caseId = existingId || `case-${Date.now()}`;
  const stages: TestStage[] = [];

  if (form.scenario === 'three_stage') {
    const s0 = form.stages.baseline;
    stages.push({
      id: `${caseId}-s0`,
      role: 'baseline',
      status: 'baseline',
      badge: '① 無空清過濾前',
      caption: '室內原始環境空氣基準值',
      measuredAt: s0.measuredAt || undefined,
      metrics: {
        pm03: parseOptionalInt(s0.pm03),
        pm25: parseOptionalInt(s0.pm25),
        formaldehyde: parseOptionalFloat(s0.formaldehyde)
      },
      evidenceImages: {
        pm03: s0.pm03Img || null,
        pm25AndHcho: s0.pm25Img || null,
        pm03Position: s0.pm03ImgPos || DEFAULT_IMG_POS,
        pm25AndHchoPosition: s0.pm25ImgPos || DEFAULT_IMG_POS
      }
    });
  }

  const s1 = form.stages.competitor_or_before;
  stages.push({
    id: `${caseId}-s1`,
    role: 'competitor_or_before',
    status: 'danger',
    badge:
      form.scenario === 'three_stage'
        ? '② 他牌空清過濾後'
        : form.scenario === 'amway_only'
        ? '過濾前'
        : '① 他牌空清出風口',
    caption:
      form.scenario === 'amway_only'
        ? '未開啟清淨機前室內空氣實測'
        : `${brandAlias}出風口實測`,
    measuredAt: s1.measuredAt || undefined,
    metrics: {
      pm03: parseOptionalInt(s1.pm03),
      pm25: parseOptionalInt(s1.pm25),
      formaldehyde: parseOptionalFloat(s1.formaldehyde)
    },
    evidenceImages: {
      pm03: s1.pm03Img || null,
      pm25AndHcho: s1.pm25Img || null,
      pm03Position: s1.pm03ImgPos || DEFAULT_IMG_POS,
      pm25AndHchoPosition: s1.pm25ImgPos || DEFAULT_IMG_POS
    }
  });

  const s2 = form.stages.amway_after;
  const s2Pm03 = parseOptionalInt(s2.pm03);
  stages.push({
    id: `${caseId}-s2`,
    role: 'amway_after',
    status: 'safe',
    badge:
      form.scenario === 'amway_only'
        ? '過濾後'
        : form.scenario === 'three_stage'
        ? `③ ${amwayLabel}過濾後`
        : `② ${amwayLabel}過濾後`,
    caption:
      s2Pm03 !== null
        ? `同環境換測${amwayLabel}出風口（${s2Pm03.toLocaleString()} 顆達標）`
        : `同環境換測${amwayLabel}出風口實測`,
    measuredAt: s2.measuredAt || undefined,
    metrics: {
      pm03: s2Pm03,
      pm25: parseOptionalInt(s2.pm25),
      formaldehyde: parseOptionalFloat(s2.formaldehyde)
    },
    evidenceImages: {
      pm03: s2.pm03Img || null,
      pm25AndHcho: s2.pm25Img || null,
      pm03Position: s2.pm03ImgPos || DEFAULT_IMG_POS,
      pm25AndHchoPosition: s2.pm25ImgPos || DEFAULT_IMG_POS
    }
  });

  const tags: string[] = [`#逸新${form.amwayModel}`];
  if (form.scenario === 'three_stage') tags.push('#三階段完整實測');
  if (form.scenario === 'amway_only') tags.push('#逸新單機前後對比');
  if (form.flags.hasOdor) {
    tags.push(
      form.scenario === 'amway_only' ? '#室內異味淨化' : '#出風口有酸味/霉味'
    );
  }
  if (form.scenario !== 'amway_only' && form.flags.filterIsNew) {
    tags.push('#剛換新濾網仍超標');
  }
  if (form.flags.isPetOrAllergy) tags.push('#家有毛孩/過敏兒');
  if (tags.length === 0) tags.push('#出風口實測見證');

  const odorDescription =
    form.odorDescription.trim() ||
    (form.flags.hasOdor
      ? form.scenario === 'amway_only'
        ? '室內異味淨化前後實測'
        : '出風口有明顯異味'
      : form.scenario === 'amway_only'
      ? '逸新單機室內淨化實測'
      : '無明顯異味');

  const hasFilterImages = Boolean(
    form.filterComparison.beforeImg && form.filterComparison.afterImg
  );

  const elapsedTime: ElapsedTimeInfo =
    form.elapsedMode === 'text'
      ? { mode: 'text', text: form.elapsedText.trim() || '經過實測前後對比' }
      : {
          mode: 'exact',
          startAt: s1.measuredAt || undefined,
          endAt: s2.measuredAt || undefined
        };

  const caseReporter: CaseReporter | undefined = reporter
    ? {
        partnerId: reporter.partnerId,
        name: reporter.name,
        lineUrl: reporter.lineUrl
      }
    : undefined;

  const environmentPhotos: EnvironmentPhoto[] = (form.environmentPhotos ?? [])
    .filter((photo) => Boolean(photo.img))
    .map((photo, idx) => ({
      id: photo.id || `${caseId}-env-${idx}`,
      img: photo.img,
      position: photo.position || DEFAULT_IMG_POS,
      caption: photo.caption.trim() || undefined
    }));

  return {
    id: caseId,
    scenario: form.scenario,
    location: { city: form.city, district },
    brandAlias,
    filterAge,
    odorDescription,
    flags: { ...form.flags },
    tags,
    testDate: form.testDate || new Date().toISOString().split('T')[0],
    elapsedTime,
    stages,
    filterComparison: hasFilterImages
      ? {
          beforeImg: form.filterComparison.beforeImg,
          afterImg: form.filterComparison.afterImg,
          beforePosition: form.filterComparison.beforePosition || DEFAULT_IMG_POS,
          afterPosition: form.filterComparison.afterPosition || DEFAULT_IMG_POS
        }
      : null,
    environmentPhotos:
      environmentPhotos.length > 0 ? environmentPhotos : undefined,
    isDefaultSample: false,
    reporter: caseReporter
  };
};

const stageToFormInput = (stage?: TestStage): StageFormInput => ({
  pm25:
    stage?.metrics.pm25 !== null && stage?.metrics.pm25 !== undefined
      ? String(stage.metrics.pm25)
      : '',
  formaldehyde:
    stage?.metrics.formaldehyde !== null &&
    stage?.metrics.formaldehyde !== undefined
      ? String(stage.metrics.formaldehyde)
      : '',
  pm25Img: stage?.evidenceImages.pm25AndHcho ?? '',
  pm25ImgPos: stage?.evidenceImages.pm25AndHchoPosition ?? DEFAULT_IMG_POS,
  pm03:
    stage?.metrics.pm03 !== null && stage?.metrics.pm03 !== undefined
      ? String(stage.metrics.pm03)
      : '',
  pm03Img: stage?.evidenceImages.pm03 ?? '',
  pm03ImgPos: stage?.evidenceImages.pm03Position ?? DEFAULT_IMG_POS,
  measuredAt: stage?.measuredAt ?? ''
});

/** 將既有案件反轉為表單編輯初始值 */
export const caseToFormState = (item: AirPurifierCase): ReportFormState => {
  const s0 = findStageByRole(item.stages, 'baseline');
  const s1 =
    findStageByRole(item.stages, 'competitor_or_before') ?? item.stages[0];
  const s2 =
    findStageByRole(item.stages, 'amway_after') ??
    item.stages[item.stages.length - 1];

  const inferredAmwayModel: AmwayModel =
    item.brandAlias.includes('MINI') ||
    item.tags.includes('#逸新MINI') ||
    Boolean(s2?.badge.includes('MINI'))
      ? 'MINI'
      : 'SKY';

  return {
    scenario: item.scenario,
    amwayModel: inferredAmwayModel,
    city: item.location.city,
    district: item.location.district,
    brandAlias: stripBrandPrefix(item.brandAlias),
    filterAge: item.filterAge,
    testDate: item.testDate,
    elapsedMode: item.elapsedTime?.mode ?? 'text',
    elapsedText: item.elapsedTime?.text ?? '',
    odorDescription: item.odorDescription,
    flags: { ...item.flags },
    stages: {
      baseline: stageToFormInput(s0),
      competitor_or_before: stageToFormInput(s1),
      amway_after: stageToFormInput(s2)
    },
    filterComparison: {
      beforeImg: item.filterComparison?.beforeImg ?? '',
      afterImg: item.filterComparison?.afterImg ?? '',
      beforePosition: item.filterComparison?.beforePosition ?? DEFAULT_IMG_POS,
      afterPosition: item.filterComparison?.afterPosition ?? DEFAULT_IMG_POS
    },
    environmentPhotos: (item.environmentPhotos ?? []).map((photo, idx) => ({
      id: photo.id || `${item.id}-env-${idx}`,
      img: photo.img,
      position: photo.position ?? DEFAULT_IMG_POS,
      caption: photo.caption ?? ''
    }))
  };
};

const getCaseStageShortLabel = (
  scenario: AirPurifierCase['scenario'],
  role: StageRole,
  fallbackBadge: string
): string => {
  if (scenario === 'amway_only') {
    return role === 'amway_after' ? '過濾後' : '過濾前';
  }
  return fallbackBadge;
};

/** 組合單筆實測案例的所有分類相片，供全圖縮放與前後張切換 */
export const buildCaseGallerySlides = (item: AirPurifierCase): GallerySlide[] => {
  const slides: GallerySlide[] = [];

  for (const stage of item.stages) {
    const stageLabel = stripBrandPrefix(
      getCaseStageShortLabel(item.scenario, stage.role, stage.badge)
    );

    if (stage.evidenceImages.pm03) {
      const desc =
        stage.metrics.pm03 !== null
          ? `PM0.3：${stage.metrics.pm03.toLocaleString()} 顆`
          : undefined;
      slides.push({
        src: stage.evidenceImages.pm03,
        title: `${stageLabel} — PM0.3 粒子實測`,
        description: desc,
        category: 'pm03',
        stageLabel
      });
    }

    if (stage.evidenceImages.pm25AndHcho) {
      const metricParts: string[] = [];
      if (stage.metrics.pm25 !== null) {
        metricParts.push(`PM2.5：${stage.metrics.pm25} µg/m³`);
      }
      if (stage.metrics.formaldehyde !== null) {
        metricParts.push(`甲醛：${stage.metrics.formaldehyde.toFixed(2)} mg/m³`);
      }
      slides.push({
        src: stage.evidenceImages.pm25AndHcho,
        title: `${stageLabel} — PM2.5 & 甲醛實測`,
        description: metricParts.length > 0 ? metricParts.join(' ｜ ') : undefined,
        category: 'pm25_hcho',
        stageLabel
      });
    }
  }

  if (item.filterComparison?.beforeImg) {
    slides.push({
      src: item.filterComparison.beforeImg,
      title: '逸新濾網實拍 — 使用前（衛生紙遮蔽）',
      category: 'filter',
      stageLabel: '使用前'
    });
  }
  if (item.filterComparison?.afterImg) {
    slides.push({
      src: item.filterComparison.afterImg,
      title: '逸新濾網實拍 — 使用後（撕下衛生紙對比）',
      category: 'filter',
      stageLabel: '使用後'
    });
  }

  for (const [idx, env] of (item.environmentPhotos ?? []).entries()) {
    if (!env.img) continue;
    slides.push({
      src: env.img,
      title: env.caption?.trim() || `空間環境照 #${idx + 1}`,
      description: '現場空間環境紀錄',
      category: 'environment',
      stageLabel: '空間環境'
    });
  }

  return slides;
};

/** 組合填報表單中已上傳的所有分類相片，供上傳階段／核對階段全圖縮放切換 */
export const buildFormGallerySlides = (form: ReportFormState): GallerySlide[] => {
  const slides: GallerySlide[] = [];
  const roles: StageRole[] =
    form.scenario === 'three_stage'
      ? ['baseline', 'competitor_or_before', 'amway_after']
      : ['competitor_or_before', 'amway_after'];

  const roleLabels: Record<StageRole, string> = {
    baseline: '無空清基準',
    competitor_or_before: form.scenario === 'amway_only' ? '過濾前' : '他牌實測',
    amway_after:
      form.scenario === 'amway_only'
        ? '過濾後'
        : `逸新 ${form.amwayModel} 過濾後`
  };

  for (const role of roles) {
    const stage = form.stages[role];
    const stageLabel = roleLabels[role];

    if (stage.pm03Img) {
      slides.push({
        src: stage.pm03Img,
        title: `${stageLabel} — PM0.3 粒子照`,
        description: stage.pm03.trim() ? `PM0.3：${stage.pm03.trim()} 顆` : undefined,
        category: 'pm03',
        stageLabel
      });
    }

    if (stage.pm25Img) {
      const parts: string[] = [];
      if (stage.pm25.trim()) parts.push(`PM2.5：${stage.pm25.trim()} µg/m³`);
      if (stage.formaldehyde.trim()) {
        parts.push(`甲醛：${stage.formaldehyde.trim()} mg/m³`);
      }
      slides.push({
        src: stage.pm25Img,
        title: `${stageLabel} — PM2.5 & 甲醛照`,
        description: parts.length > 0 ? parts.join(' ｜ ') : undefined,
        category: 'pm25_hcho',
        stageLabel
      });
    }
  }

  if (form.filterComparison.beforeImg) {
    slides.push({
      src: form.filterComparison.beforeImg,
      title: '逸新濾網 — 使用前（衛生紙遮蔽）',
      category: 'filter',
      stageLabel: '使用前'
    });
  }
  if (form.filterComparison.afterImg) {
    slides.push({
      src: form.filterComparison.afterImg,
      title: '逸新濾網 — 使用後（撕下衛生紙對比）',
      category: 'filter',
      stageLabel: '使用後'
    });
  }

  for (const [idx, env] of (form.environmentPhotos ?? []).entries()) {
    if (!env.img) continue;
    slides.push({
      src: env.img,
      title: env.caption.trim() || `空間環境照 #${idx + 1}`,
      description: '現場空間環境紀錄',
      category: 'environment',
      stageLabel: '空間環境'
    });
  }

  return slides;
};
