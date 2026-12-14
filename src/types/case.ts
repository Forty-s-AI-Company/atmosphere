import type { CaseReporter } from './auth';

/** 實測情境類型 */
export type TestScenario = 'competitor_vs_amway' | 'three_stage' | 'amway_only';

/** 實測階段角色 */
export type StageRole = 'baseline' | 'competitor_or_before' | 'amway_after';

/** 階段狀態燈號 */
export type StageStatus = 'baseline' | 'danger' | 'safe';

/** 燈箱與填報的分頁類別 */
export type EvidenceTab = 'pm25_hcho' | 'pm03' | 'filter' | 'environment';

/** 全圖放大檢視分類 */
export type GalleryCategory = 'all' | EvidenceTab;

/** 全圖放大相簿單張投影片 */
export interface GallerySlide {
  src: string;
  title: string;
  description?: string;
  category: EvidenceTab;
  stageLabel: string;
}

/** 開啟全圖檢視的資料封包 */
export interface ImageGalleryTarget {
  slides: GallerySlide[];
  initialUrl: string;
  initialCategory?: GalleryCategory;
  title?: string;
}

/** 裝置預覽模式 */
export type ViewportMode = 'auto' | 'mobile' | 'tablet' | 'laptop' | 'desktop';

/** 手機模擬方向 */
export type MobileOrientation = 'portrait' | 'landscape';

/** 列表排序方式 */
export type SortOption = 'pm_desc' | 'form_desc' | 'date_desc';

/** 快篩痛點類型 */
export type FilterPillId = 'all' | 'pm_high' | 'odor' | 'new_filter' | 'taichung';

/** 經過時間記錄模式 */
export type ElapsedTimeMode = 'exact' | 'text';

/** 安麗逸新實測機型 */
export type AmwayModel = 'SKY' | 'MINI';

export interface ElapsedTimeInfo {
  mode: ElapsedTimeMode;
  startAt?: string; // YYYY-MM-DDTHH:mm
  endAt?: string; // YYYY-MM-DDTHH:mm
  text?: string; // 例：經過了 10 分鐘、一週後
}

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
  pm03Position?: string; // CSS object/background-position, e.g. "50% 25%"
  pm25AndHchoPosition?: string;
}

/** 單一實測階段（正規化結構） */
export interface TestStage {
  id: string;
  role: StageRole;
  status: StageStatus;
  badge: string;
  caption: string;
  measuredAt?: string; // YYYY-MM-DDTHH:mm
  metrics: StageMetrics;
  evidenceImages: StageEvidenceImages;
}

export interface FilterComparison {
  beforeImg: string;
  afterImg: string;
  beforePosition?: string;
  afterPosition?: string;
}

/** 單純室內空間／清淨機擺放環境照 */
export interface EnvironmentPhoto {
  id: string;
  img: string;
  position?: string;
  caption?: string;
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
  elapsedTime?: ElapsedTimeInfo;
  stages: TestStage[];
  filterComparison: FilterComparison | null;
  environmentPhotos?: EnvironmentPhoto[];
  isDefaultSample?: boolean;
  reporter?: CaseReporter;
}

/** 衍生摘要供卡片顯示與排序使用 */
export interface CaseSummary {
  fullLocation: string;
  beforePm03: number | null;
  afterPm03: number | null;
  beforePm25: number | null;
  afterPm25: number | null;
  beforeFormaldehyde: number | null;
  afterFormaldehyde: number | null;
  cardBeforeImg: string;
  cardAfterImg: string;
  cardBeforePos: string;
  cardAfterPos: string;
}

/** 填報表單單一階段輸入值 */
export interface StageFormInput {
  pm25: string;
  formaldehyde: string;
  pm25Img: string;
  pm25ImgPos: string;
  pm03: string;
  pm03Img: string;
  pm03ImgPos: string;
  measuredAt: string;
}

export interface EnvironmentPhotoFormInput {
  id: string;
  img: string;
  position: string;
  caption: string;
}

/** 填報表單狀態（依階段結構化，避免 s0/s1/s2 平面重複欄位） */
export interface ReportFormState {
  scenario: TestScenario;
  amwayModel: AmwayModel;
  city: string;
  district: string;
  brandAlias: string;
  filterAge: string;
  testDate: string;
  elapsedMode: ElapsedTimeMode;
  elapsedText: string;
  odorDescription: string;
  flags: CaseFlags;
  stages: Record<StageRole, StageFormInput>;
  filterComparison: {
    beforeImg: string;
    afterImg: string;
    beforePosition: string;
    afterPosition: string;
  };
  environmentPhotos: EnvironmentPhotoFormInput[];
}
