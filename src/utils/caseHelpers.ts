import { AIR_QUALITY_THRESHOLDS } from '../constants/airQuality';
import type { CaseReporter, PartnerProfile } from '../types/auth';
import type {
  AirPurifierCase,
  CaseLocation,
  CaseSummary,
  EvidenceTab,
  ReportFormState,
  StageRole,
  TestStage
} from '../types/case';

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

/** 依階段角色從 stages 中取得對應階段 */
export const findStageByRole = (
  stages: TestStage[],
  role: StageRole
): TestStage | undefined => stages.find((stage) => stage.role === role);

/** 由單一真實來源 stages 衍生卡片摘要數據與代表圖片 */
export const deriveCaseSummary = (item: AirPurifierCase): CaseSummary => {
  const beforeStage =
    findStageByRole(item.stages, 'competitor_or_before') ?? item.stages[0];
  const afterStage =
    findStageByRole(item.stages, 'amway_after') ??
    item.stages[item.stages.length - 1];

  return {
    fullLocation: formatLocation(item.location),
    beforePm03: beforeStage?.metrics.pm03 ?? null,
    afterPm03: afterStage?.metrics.pm03 ?? null,
    beforeFormaldehyde: beforeStage?.metrics.formaldehyde ?? null,
    afterFormaldehyde: afterStage?.metrics.formaldehyde ?? null,
    cardBeforeImg:
      beforeStage?.evidenceImages.pm03 ??
      beforeStage?.evidenceImages.pm25AndHcho ??
      item.filterComparison?.beforeImg ??
      '',
    cardAfterImg:
      afterStage?.evidenceImages.pm03 ??
      afterStage?.evidenceImages.pm25AndHcho ??
      item.filterComparison?.afterImg ??
      ''
  };
};

/** 計算燈箱三個 Nav-Tab 的可用狀態 */
export const getLightboxTabAvailability = (item: AirPurifierCase | null) => {
  if (!item) {
    return { hasPm25: false, hasPm03: false, hasFilter: false };
  }
  return {
    hasPm25: item.stages.some((s) => Boolean(s.evidenceImages.pm25AndHcho)),
    hasPm03: item.stages.some((s) => Boolean(s.evidenceImages.pm03)),
    hasFilter: Boolean(
      item.filterComparison?.beforeImg && item.filterComparison?.afterImg
    )
  };
};

/** 取得燈箱預設開啟的第一個有效分頁 */
export const getFirstAvailableTab = (item: AirPurifierCase): EvidenceTab => {
  const availability = getLightboxTabAvailability(item);
  if (availability.hasPm25) return 'pm25_hcho';
  if (availability.hasPm03) return 'pm03';
  if (availability.hasFilter) return 'filter';
  return 'pm25_hcho';
};

/** 判斷案例是否超標（PM0.3 >= 100 或 甲醛 >= 0.08） */
export const isCaseExceeded = (item: AirPurifierCase): boolean => {
  const summary = deriveCaseSummary(item);
  const pmExceeded =
    summary.beforePm03 !== null &&
    summary.beforePm03 >= AIR_QUALITY_THRESHOLDS.pm03SafeMax;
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
  const brandAlias =
    form.scenario === 'amway_only'
      ? '安麗逸新 SKY（單機前後實測）'
      : form.brandAlias.trim() || '市售清淨機實測';
  const filterAge =
    form.filterAge.trim() ||
    (form.scenario === 'amway_only' ? '單機前後實測' : '使用約半年');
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
      metrics: {
        pm03: parseOptionalInt(s0.pm03),
        pm25: parseOptionalInt(s0.pm25),
        formaldehyde: parseOptionalFloat(s0.formaldehyde)
      },
      evidenceImages: {
        pm03: s0.pm03Img || null,
        pm25AndHcho: s0.pm25Img || null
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
        ? '① 逸新過濾前（室內空氣）'
        : '① 他牌空清出風口',
    caption:
      form.scenario === 'amway_only'
        ? '未開啟清淨機前室內空氣實測'
        : `${brandAlias}出風口實測`,
    metrics: {
      pm03: parseOptionalInt(s1.pm03),
      pm25: parseOptionalInt(s1.pm25),
      formaldehyde: parseOptionalFloat(s1.formaldehyde)
    },
    evidenceImages: {
      pm03: s1.pm03Img || null,
      pm25AndHcho: s1.pm25Img || null
    }
  });

  const s2 = form.stages.amway_after;
  const s2Pm03 = parseOptionalInt(s2.pm03);
  stages.push({
    id: `${caseId}-s2`,
    role: 'amway_after',
    status: 'safe',
    badge:
      form.scenario === 'three_stage'
        ? '③ 安麗逸新過濾後'
        : '② 安麗逸新過濾後',
    caption:
      s2Pm03 !== null
        ? `同環境換測逸新出風口（${s2Pm03.toLocaleString()} 顆達標）`
        : '同環境換測逸新出風口實測',
    metrics: {
      pm03: s2Pm03,
      pm25: parseOptionalInt(s2.pm25),
      formaldehyde: parseOptionalFloat(s2.formaldehyde)
    },
    evidenceImages: {
      pm03: s2.pm03Img || null,
      pm25AndHcho: s2.pm25Img || null
    }
  });

  const tags: string[] = [];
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

  const caseReporter: CaseReporter | undefined = reporter
    ? {
        partnerId: reporter.partnerId,
        name: reporter.name,
        lineUrl: reporter.lineUrl
      }
    : undefined;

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
    stages,
    filterComparison: hasFilterImages
      ? {
          beforeImg: form.filterComparison.beforeImg,
          afterImg: form.filterComparison.afterImg
        }
      : null,
    isDefaultSample: false,
    reporter: caseReporter
  };
};

const stageToFormInput = (stage?: TestStage) => ({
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
  pm03:
    stage?.metrics.pm03 !== null && stage?.metrics.pm03 !== undefined
      ? String(stage.metrics.pm03)
      : '',
  pm03Img: stage?.evidenceImages.pm03 ?? ''
});

/** 將既有案件反轉為表單編輯初始值 */
export const caseToFormState = (item: AirPurifierCase): ReportFormState => {
  const s0 = findStageByRole(item.stages, 'baseline');
  const s1 =
    findStageByRole(item.stages, 'competitor_or_before') ?? item.stages[0];
  const s2 =
    findStageByRole(item.stages, 'amway_after') ??
    item.stages[item.stages.length - 1];

  return {
    scenario: item.scenario,
    city: item.location.city,
    district: item.location.district,
    brandAlias: item.brandAlias,
    filterAge: item.filterAge,
    testDate: item.testDate,
    odorDescription: item.odorDescription,
    flags: { ...item.flags },
    stages: {
      baseline: stageToFormInput(s0),
      competitor_or_before: stageToFormInput(s1),
      amway_after: stageToFormInput(s2)
    },
    filterComparison: {
      beforeImg: item.filterComparison?.beforeImg ?? '',
      afterImg: item.filterComparison?.afterImg ?? ''
    }
  };
};
