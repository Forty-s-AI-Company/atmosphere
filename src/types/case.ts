import type { CaseReporter } from './auth';

/** 實測情境類型 */
export type TestScenario = 'competitor_vs_amway' | 'three_stage' | 'amway_only';

/** 實測階段角色 */
export type StageRole = 'baseline' | 'competitor_or_before' | 'amway_after';

/** 階段狀態燈號 */
export type StageStatus = 'baseline' | 'danger' | 'safe';

/** 燈箱與填報的分頁類別 */
export type EvidenceTab = 'pm25_hcho' | 'pm03' | 'filter';

/** 裝置預覽模式 */
export type ViewportMode = 'auto' | 'mobile' | 'tablet' | 'laptop' | 'desktop';

/** 手機模擬方向 */
export type MobileOrientation = 'portrait' | 'landscape';

/** 列表排序方式 */
export type SortOption = 'pm_desc' | 'form_desc' | 'date_desc';

/** 快篩痛點類型 */
export type FilterPillId = 'all' | 'pm_high' | 'odor' | 'new_filter' | 'taichung';

export interface CaseLocation {
  city: string;
  district: string;
}

export interface StageMetrics {
  pm03: number | null;
  pm25: number | null;
  formaldehyde: number | null;
}

export interface StageEvidenceImages {
  pm03: string | null;
  pm25AndHcho: string | null;
}

/** 單一實測階段（正規化結構） */
export interface TestStage {
  id: string;
  role: StageRole;
  status: StageStatus;
  badge: string;
  caption: string;
  metrics: StageMetrics;
  evidenceImages: StageEvidenceImages;
}

export interface FilterComparison {
  beforeImg: string;
  afterImg: string;
}

export interface CaseFlags {
  filterIsNew: boolean;
  hasOdor: boolean;
  isPetOrAllergy: boolean;
}

/** 單筆實測見證案件（Single Source of Truth） */
export interface AirPurifierCase {
  id: string;
  scenario: TestScenario;
  location: CaseLocation;
  brandAlias: string;
  filterAge: string;
  odorDescription: string;
  flags: CaseFlags;
  tags: string[];
  testDate: string; // YYYY-MM-DD
  stages: TestStage[];
  filterComparison: FilterComparison | null;
  isDefaultSample?: boolean;
  reporter?: CaseReporter;
}

/** 衍生摘要供卡片顯示與排序使用 */
export interface CaseSummary {
  fullLocation: string;
  beforePm03: number | null;
  afterPm03: number | null;
  beforeFormaldehyde: number | null;
  afterFormaldehyde: number | null;
  cardBeforeImg: string;
  cardAfterImg: string;
}

/** 填報表單單一階段輸入值 */
export interface StageFormInput {
  pm25: string;
  formaldehyde: string;
  pm25Img: string;
  pm03: string;
  pm03Img: string;
}

/** 填報表單狀態（依階段結構化，避免 s0/s1/s2 平面重複欄位） */
export interface ReportFormState {
  scenario: TestScenario;
  city: string;
  district: string;
  brandAlias: string;
  filterAge: string;
  testDate: string;
  odorDescription: string;
  flags: CaseFlags;
  stages: Record<StageRole, StageFormInput>;
  filterComparison: {
    beforeImg: string;
    afterImg: string;
  };
}
