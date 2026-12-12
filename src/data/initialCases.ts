import type { AirPurifierCase } from '../types/case';
import { SAMPLE_PHOTOS } from './samplePhotos';

/** 預設全台實測見證資料庫（正規化資料結構，數值集中由 stages 單一來源管理） */
export const INITIAL_CASES: AirPurifierCase[] = [
  {
    id: 'case-001',
    scenario: 'three_stage',
    location: { city: '新北市', district: '板橋區' },
    brandAlias: '日系 H 牌（加濕清淨二合一）',
    filterAge: '使用約 10 個月',
    odorDescription: '出風口有潮濕霉味',
    flags: {
      filterIsNew: false,
      hasOdor: true,
      isPetOrAllergy: true
    },
    tags: ['#出風口有霉味', '#家有過敏兒', '#三階段完整實測'],
    testDate: '2026-12-07',
    elapsedTime: {
      mode: 'exact',
      startAt: '2026-12-07T14:00',
      endAt: '2026-12-07T14:20'
    },
    isDefaultSample: true,
    stages: [
      {
        id: 'case-001-s0',
        role: 'baseline',
        status: 'baseline',
        badge: '① 無空清過濾前',
        caption: '室內原始環境空氣基準值',
        metrics: { pm03: 16500, pm25: 82, formaldehyde: 0.48 },
        evidenceImages: {
          pm03: SAMPLE_PHOTOS.roomBaseline,
          pm25AndHcho: SAMPLE_PHOTOS.roomBaseline
        }
      },
      {
        id: 'case-001-s1',
        role: 'competitor_or_before',
        status: 'danger',
        badge: '② 他牌空清過濾後',
        caption: '日系 H 牌加濕模式出風口（倍增）',
        metrics: { pm03: 31800, pm25: 148, formaldehyde: 0.64 },
        evidenceImages: {
          pm03: SAMPLE_PHOTOS.laserHigh,
          pm25AndHcho: SAMPLE_PHOTOS.monitorHigh
        }
      },
      {
        id: 'case-001-s2',
        role: 'amway_after',
        status: 'safe',
        badge: '③ 安麗逸新過濾後',
        caption: '逸新出風口實測（0 顆達標）',
        metrics: { pm03: 0, pm25: 2, formaldehyde: 0.02 },
        evidenceImages: {
          pm03: SAMPLE_PHOTOS.amwayZeroPm03,
          pm25AndHcho: SAMPLE_PHOTOS.amwayZeroMonitor
        }
      }
    ],
    filterComparison: {
      beforeImg: SAMPLE_PHOTOS.filterBeforeTissue,
      afterImg: SAMPLE_PHOTOS.filterAfterTissue
    }
  },
  {
    id: 'case-002',
    scenario: 'competitor_vs_amway',
    location: { city: '台中市', district: '沙鹿區' },
    brandAlias: '日系 D 牌（二合一涼暖風款）',
    filterAge: '使用約 8 個月',
    odorDescription: '出風口有明顯酸味',
    flags: {
      filterIsNew: false,
      hasOdor: true,
      isPetOrAllergy: true
    },
    tags: ['#出風口有酸味', '#家有過敏兒', '#海線風沙大'],
    testDate: '2026-12-06',
    elapsedTime: {
      mode: 'exact',
      startAt: '2026-12-06T15:10',
      endAt: '2026-12-06T15:40'
    },
    isDefaultSample: true,
    stages: [
      {
        id: 'case-002-s1',
        role: 'competitor_or_before',
        status: 'danger',
        badge: '① 他牌空清出風口',
        caption: '日系 D 牌出風口實測超標',
        metrics: { pm03: 19234, pm25: 96, formaldehyde: 1.35 },
        evidenceImages: {
          pm03: SAMPLE_PHOTOS.laserHigh,
          pm25AndHcho: SAMPLE_PHOTOS.monitorHigh
        }
      },
      {
        id: 'case-002-s2',
        role: 'amway_after',
        status: 'safe',
        badge: '② 安麗逸新過濾後',
        caption: '同客廳換測逸新出風口歸零',
        metrics: { pm03: 0, pm25: 1, formaldehyde: 0.01 },
        evidenceImages: {
          pm03: SAMPLE_PHOTOS.amwayZeroPm03,
          pm25AndHcho: SAMPLE_PHOTOS.amwayZeroMonitor
        }
      }
    ],
    filterComparison: {
      beforeImg: SAMPLE_PHOTOS.filterBeforeTissue,
      afterImg: SAMPLE_PHOTOS.filterAfterTissue
    }
  },
  {
    id: 'case-003',
    scenario: 'competitor_vs_amway',
    location: { city: '台北市', district: '大安區' },
    brandAlias: '韓系 C 牌（雙層循環款）',
    filterAge: '使用約 1 年 2 個月',
    odorDescription: '新裝潢木作刺鼻味',
    flags: {
      filterIsNew: false,
      hasOdor: true,
      isPetOrAllergy: true
    },
    tags: ['#新家裝潢甲醛', '#出風口有異味', '#高濃度實測'],
    testDate: '2026-12-05',
    elapsedTime: {
      mode: 'text',
      text: '運轉 5 分鐘後'
    },
    isDefaultSample: true,
    stages: [
      {
        id: 'case-003-s1',
        role: 'competitor_or_before',
        status: 'danger',
        badge: '① 他牌空清出風口',
        caption: '韓系 C 牌活性碳飽和釋放甲醛',
        metrics: { pm03: 14560, pm25: 112, formaldehyde: 1.68 },
        evidenceImages: {
          pm03: SAMPLE_PHOTOS.laserHigh,
          pm25AndHcho: SAMPLE_PHOTOS.monitorHigh
        }
      },
      {
        id: 'case-003-s2',
        role: 'amway_after',
        status: 'safe',
        badge: '② 安麗逸新運轉 5 分鐘',
        caption: '快速吸附高濃度裝潢甲醛',
        metrics: { pm03: 1300, pm25: 6, formaldehyde: 0.3 },
        evidenceImages: {
          pm03: SAMPLE_PHOTOS.amwayZeroPm03,
          pm25AndHcho: SAMPLE_PHOTOS.amwayZeroMonitor
        }
      }
    ],
    filterComparison: null
  },
  {
    id: 'case-004',
    scenario: 'amway_only',
    location: { city: '台中市', district: '西屯區' },
    brandAlias: '安麗逸新 SKY（單機前後實測）',
    filterAge: '新機進駐滿 30 天',
    odorDescription: '養貓家庭異味淨化',
    flags: {
      filterIsNew: true,
      hasOdor: false,
      isPetOrAllergy: true
    },
    tags: ['#逸新單機前後對比', '#剛換新濾網仍超標', '#養貓家庭'],
    testDate: '2026-12-08',
    elapsedTime: {
      mode: 'exact',
      startAt: '2026-12-01T10:00',
      endAt: '2026-12-08T10:00'
    },
    isDefaultSample: true,
    stages: [
      {
        id: 'case-004-s1',
        role: 'competitor_or_before',
        status: 'danger',
        badge: '① 逸新過濾前（室內空氣）',
        caption: '未開機前室內懸浮微粒實測',
        metrics: { pm03: 24800, pm25: null, formaldehyde: 0.46 },
        evidenceImages: {
          pm03: SAMPLE_PHOTOS.roomBaseline,
          pm25AndHcho: null
        }
      },
      {
        id: 'case-004-s2',
        role: 'amway_after',
        status: 'safe',
        badge: '② 逸新過濾後（出風口）',
        caption: '開啟逸新後出風口 0 顆達標',
        metrics: { pm03: 0, pm25: null, formaldehyde: 0.01 },
        evidenceImages: {
          pm03: SAMPLE_PHOTOS.amwayZeroPm03,
          pm25AndHcho: null
        }
      }
    ],
    filterComparison: {
      beforeImg: SAMPLE_PHOTOS.filterBeforeTissue,
      afterImg: SAMPLE_PHOTOS.filterAfterTissue
    }
  }
];
