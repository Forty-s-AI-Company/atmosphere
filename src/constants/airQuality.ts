import type { TestScenario, ViewportMode } from '../types/case';

/** 台灣室內空氣品質標準參考門檻 */
export const AIR_QUALITY_THRESHOLDS = {
  /** PM0.3 潔淨出風口參考上限（顆/L） */
  pm03SafeMax: 100,
  /** PM0.3 重災區分類門檻（顆/L） */
  pm03HighAlert: 10000,
  /** 甲醛安全濃度上限（mg/m³） */
  formaldehydeSafeMax: 0.08
} as const;

export const CITY_OPTIONS = [
  '台中市',
  '台北市',
  '新北市',
  '桃園市',
  '新竹市',
  '台南市',
  '高雄市'
] as const;

export const SCENARIO_OPTIONS: ReadonlyArray<{
  id: TestScenario;
  title: string;
  desc: string;
}> = [
  {
    id: 'competitor_vs_amway',
    title: '他牌 vs. 逸新',
    desc: '2 階段對比（最常用）'
  },
  {
    id: 'three_stage',
    title: '無空清 → 他牌 → 逸新',
    desc: '3 階段完整基準對比'
  },
  {
    id: 'amway_only',
    title: '僅逸新單機前後對比',
    desc: '無他牌機器時使用'
  }
];

export const VIEWPORT_PRESETS: ReadonlyArray<{
  id: ViewportMode;
  label: string;
  desc: string;
}> = [
  { id: 'auto', label: '自適應', desc: '依目前視窗自動適配' },
  { id: 'mobile', label: '📱 手機版', desc: '390×780 / 844×390' },
  { id: 'tablet', label: '📱 平板', desc: '1024×720 (平板橫式)' },
  { id: 'laptop', label: '💻 筆電', desc: '1280×760 (筆電寬螢幕)' },
  { id: 'desktop', label: '🖥️ 桌電', desc: '100% Full HD (桌電)' }
];

export const STORAGE_KEY = 'air-purifier-cases-v1';
