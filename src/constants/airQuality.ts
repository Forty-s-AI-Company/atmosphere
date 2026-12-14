import type { TestScenario, ViewportMode } from '../types/case';

/** 空氣清淨機與室內空氣品質參考門檻 */
export const AIR_QUALITY_THRESHOLDS = {
  /** PM0.3 潔淨出風口參考上限（顆/L，僅適用機台出風口對比） */
  pm03SafeMax: 100,
  /** PM0.3 室內空間參考門檻（顆/L，高山戶外空氣約 5,000 顆，室內一般環境通常更高） */
  pm03IndoorAlert: 5000,
  /** PM0.3 重災區分類門檻（顆/L） */
  pm03HighAlert: 10000,
  /** PM2.5 良好參考上限（µg/m³） */
  pm25SafeMax: 35,
  /** 甲醛安全濃度上限（mg/m³） */
  formaldehydeSafeMax: 0.08
} as const;

export const CITY_OPTIONS = [
  '基隆市',
  '台北市',
  '新北市',
  '桃園市',
  '新竹市',
  '新竹縣',
  '苗栗縣',
  '台中市',
  '彰化縣',
  '南投縣',
  '雲林縣',
  '嘉義市',
  '嘉義縣',
  '台南市',
  '高雄市',
  '屏東縣',
  '宜蘭縣',
  '花蓮縣',
  '台東縣',
  '澎湖縣',
  '金門縣',
  '連江縣'
] as const;

export const PURIFIER_PRESETS = [
  '日系 H 牌（加濕清淨二合一）',
  '日系 D 牌（二合一涼暖風款）',
  '日系 P 牌（nanoe 除濕清淨款）',
  '韓系 C 牌（雙層循環款）',
  '韓系 L 牌（大白／雙層）',
  '小米空氣淨化器'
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
