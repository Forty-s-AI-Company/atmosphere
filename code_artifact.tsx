import React, { useState, useMemo, useEffect } from 'react';
import {
  MapPin,
  AlertTriangle,
  ShieldCheck,
  SlidersHorizontal,
  ArrowUpDown,
  ChevronDown,
  Camera,
  PlusCircle,
  X,
  CheckCircle2,
  Activity,
  ZoomIn,
  Upload,
  MonitorPlay,
  Wrench,
  RotateCw,
  Smartphone,
  Tablet,
  Laptop,
  Monitor,
  Maximize2,
  Eye,
  Layers,
  Wind,
  Filter,
  ArrowRight,
  Sparkles,
  Trash2
} from 'lucide-react';

// 預設實測儀器與濾網示範照片（使用可靠圖源與 SVG 濾網實拍模擬）
const SAMPLE_PHOTOS = {
  laserHigh:
    'https://aelabgroup.com/wp-content/uploads/2025/06/Laser-particle-counter-Y09-3016.png',
  monitorHigh:
    'https://sperdirect.com/cdn/shop/files/handheld-multi-parameter-air-quality-monitor-with-pm25-860076-7045602_1296x.jpg',
  // 使用內嵌高質感資料 URI 呈現「逸新 0 顆歸零螢幕」與「濾網衛生紙遮蔽前後對比」，確保 100% 載入不破圖
  amwayZeroPm03:
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#064e3b"/>
            <stop offset="100%" stop-color="#022c22"/>
          </linearGradient>
        </defs>
        <rect width="800" height="520" fill="url(#bg)"/>
        <rect x="190" y="60" width="420" height="400" rx="28" fill="#0f172a" stroke="#34d399" stroke-width="6"/>
        <rect x="225" y="95" width="350" height="220" rx="14" fill="#020617"/>
        <text x="400" y="140" fill="#6ee7b7" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle">PARTICLE COUNTER (0.3μm)</text>
        <text x="400" y="245" fill="#10b981" font-family="monospace" font-size="96" font-weight="900" text-anchor="middle">0</text>
        <text x="400" y="292" fill="#a7f3d0" font-family="sans-serif" font-size="22" font-weight="bold" text-anchor="middle">particles / L  •  ATMOSPHERE SKY</text>
        <rect x="255" y="345" width="290" height="56" rx="28" fill="#059669"/>
        <text x="400" y="381" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="bold" text-anchor="middle">OUTLET VERIFIED • 99.99%</text>
      </svg>`
    ),
  amwayZeroMonitor:
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
        <rect width="800" height="520" fill="#0f172a"/>
        <rect x="210" y="55" width="380" height="410" rx="26" fill="#1e293b" stroke="#10b981" stroke-width="5"/>
        <rect x="240" y="90" width="320" height="240" rx="12" fill="#020617"/>
        <text x="320" y="140" fill="#94a3b8" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">PM2.5</text>
        <text x="320" y="205" fill="#10b981" font-family="monospace" font-size="56" font-weight="900" text-anchor="middle">1</text>
        <text x="320" y="235" fill="#6ee7b7" font-family="sans-serif" font-size="16" text-anchor="middle">µg/m³</text>
        <line x1="400" y1="115" x2="400" y2="255" stroke="#334155" stroke-width="2"/>
        <text x="480" y="140" fill="#94a3b8" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">HCHO 甲醛</text>
        <text x="480" y="205" fill="#10b981" font-family="monospace" font-size="48" font-weight="900" text-anchor="middle">0.01</text>
        <text x="480" y="235" fill="#6ee7b7" font-family="sans-serif" font-size="16" text-anchor="middle">mg/m³</text>
        <rect x="260" y="275" width="280" height="36" rx="8" fill="#065f46"/>
        <text x="400" y="299" fill="#ecfdf5" font-family="sans-serif" font-size="17" font-weight="bold" text-anchor="middle">AIR QUALITY: EXCELLENT</text>
      </svg>`
    ),
  filterBeforeTissue:
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560">
        <rect width="800" height="560" fill="#1e293b"/>
        <rect x="90" y="50" width="620" height="460" rx="16" fill="#f8fafc" stroke="#cbd5e1" stroke-width="8"/>
        <g stroke="#e2e8f0" stroke-width="3">
          <line x1="110" y1="90" x2="690" y2="90"/><line x1="110" y1="120" x2="690" y2="120"/>
          <line x1="110" y1="150" x2="690" y2="150"/><line x1="110" y1="180" x2="690" y2="180"/>
          <line x1="110" y1="210" x2="690" y2="210"/><line x1="110" y1="240" x2="690" y2="240"/>
          <line x1="110" y1="270" x2="690" y2="270"/><line x1="110" y1="300" x2="690" y2="300"/>
          <line x1="110" y1="330" x2="690" y2="330"/><line x1="110" y1="360" x2="690" y2="360"/>
          <line x1="110" y1="390" x2="690" y2="390"/><line x1="110" y1="420" x2="690" y2="420"/>
          <line x1="110" y1="450" x2="690" y2="450"/><line x1="110" y1="480" x2="690" y2="480"/>
        </g>
        <rect x="98" y="58" width="165" height="165" rx="6" fill="#ffffff" stroke="#38bdf8" stroke-width="4" stroke-dasharray="10,6"/>
        <text x="180" y="135" fill="#0284c7" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">衛生紙遮蔽區</text>
        <text x="180" y="160" fill="#64748b" font-family="sans-serif" font-size="14" text-anchor="middle">(保留原始潔白)</text>
        <text x="440" y="290" fill="#475569" font-family="sans-serif" font-size="26" font-weight="bold" text-anchor="middle">全新潔淨 HEPA 濾網</text>
      </svg>`
    ),
  filterAfterTissue:
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560">
        <rect width="800" height="560" fill="#0f172a"/>
        <rect x="90" y="50" width="620" height="460" rx="16" fill="#57534e" stroke="#334155" stroke-width="8"/>
        <g stroke="#44403c" stroke-width="4">
          <line x1="110" y1="90" x2="690" y2="90"/><line x1="110" y1="120" x2="690" y2="120"/>
          <line x1="110" y1="150" x2="690" y2="150"/><line x1="110" y1="180" x2="690" y2="180"/>
          <line x1="110" y1="210" x2="690" y2="210"/><line x1="110" y1="240" x2="690" y2="240"/>
          <line x1="110" y1="270" x2="690" y2="270"/><line x1="110" y1="300" x2="690" y2="300"/>
          <line x1="110" y1="330" x2="690" y2="330"/><line x1="110" y1="360" x2="690" y2="360"/>
          <line x1="110" y1="390" x2="690" y2="390"/><line x1="110" y1="420" x2="690" y2="420"/>
          <line x1="110" y1="450" x2="690" y2="450"/><line x1="110" y1="480" x2="690" y2="480"/>
        </g>
        <rect x="98" y="58" width="165" height="165" rx="6" fill="#f8fafc" stroke="#10b981" stroke-width="4"/>
        <text x="180" y="135" fill="#059669" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">撕下衛生紙後</text>
        <text x="180" y="160" fill="#334155" font-family="sans-serif" font-size="14" text-anchor="middle">(強烈黑白對比)</text>
        <text x="455" y="290" fill="#fafaf9" font-family="sans-serif" font-size="26" font-weight="bold" text-anchor="middle">強力攔截大量黑灰懸浮微粒</text>
      </svg>`
    ),
  roomBaseline:
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
        <rect width="800" height="520" fill="#1e293b"/>
        <rect x="210" y="60" width="380" height="400" rx="26" fill="#0f172a" stroke="#64748b" stroke-width="5"/>
        <text x="400" y="135" fill="#94a3b8" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle">AMBIENT ROOM AIR (未開機基準)</text>
        <text x="400" y="235" fill="#f8fafc" font-family="monospace" font-size="68" font-weight="900" text-anchor="middle">16,500</text>
        <text x="400" y="280" fill="#cbd5e1" font-family="sans-serif" font-size="20" text-anchor="middle">PM0.3 顆/L  •  室內原始空氣</text>
        <rect x="255" y="330" width="290" height="52" rx="14" fill="#334155"/>
        <text x="400" y="363" fill="#e2e8f0" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">PM2.5: 82 µg/m³ | 甲醛: 0.48</text>
      </svg>`
    )
};

// 預設全台實測見證資料庫（包含 2 階段與 3 階段案例、以及三種實證分頁資料）
const INITIAL_CASES = [
  {
    id: 'case-001',
    scenario: 'three_stage', // 'competitor_vs_amway' | 'three_stage' | 'amway_only'
    city: '新北市',
    district: '板橋區',
    fullLocation: '新北市・板橋區',
    brandAlias: '日系 H 牌（加濕清淨二合一）',
    filterAge: '使用約 10 個月',
    filterIsNew: false,
    pm03: 31800,
    formaldehyde: 0.64,
    afterPm03: 0,
    afterFormaldehyde: 0.02,
    odor: '出風口有潮濕霉味',
    hasOdor: true,
    isPetOrAllergy: true,
    tags: ['#出風口有霉味', '#家有過敏兒', '#三階段完整實測'],
    testDate: '2026-12-07',
    cardBeforeImg: SAMPLE_PHOTOS.laserHigh,
    cardAfterImg: SAMPLE_PHOTOS.amwayZeroPm03,
    // 三階段完整實證資料
    stages: [
      {
        status: 'baseline',
        badge: '① 無空清過濾前',
        caption: '室內原始環境空氣基準值',
        pm25Img: SAMPLE_PHOTOS.roomBaseline,
        pm25: 82,
        formaldehyde: 0.48,
        pm03Img: SAMPLE_PHOTOS.roomBaseline,
        pm03: 16500
      },
      {
        status: 'danger',
        badge: '② 他牌空清過濾後',
        caption: '日系 H 牌加濕模式出風口（倍增）',
        pm25Img: SAMPLE_PHOTOS.monitorHigh,
        pm25: 148,
        formaldehyde: 0.64,
        pm03Img: SAMPLE_PHOTOS.laserHigh,
        pm03: 31800
      },
      {
        status: 'safe',
        badge: '③ 安麗逸新過濾後',
        caption: '逸新出風口實測（0 顆達標）',
        pm25Img: SAMPLE_PHOTOS.amwayZeroMonitor,
        pm25: 2,
        formaldehyde: 0.02,
        pm03Img: SAMPLE_PHOTOS.amwayZeroPm03,
        pm03: 0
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
    city: '台中市',
    district: '沙鹿區',
    fullLocation: '台中市・沙鹿區',
    brandAlias: '日系 D 牌（二合一涼暖風款）',
    filterAge: '使用約 8 個月',
    filterIsNew: false,
    pm03: 19234,
    formaldehyde: 1.35,
    afterPm03: 0,
    afterFormaldehyde: 0.01,
    odor: '出風口有明顯酸味',
    hasOdor: true,
    isPetOrAllergy: true,
    tags: ['#出風口有酸味', '#家有過敏兒', '#海線風沙大'],
    testDate: '2026-12-06',
    cardBeforeImg: SAMPLE_PHOTOS.laserHigh,
    cardAfterImg: SAMPLE_PHOTOS.amwayZeroPm03,
    stages: [
      {
        status: 'danger',
        badge: '① 他牌空清出風口',
        caption: '日系 D 牌出風口實測超標',
        pm25Img: SAMPLE_PHOTOS.monitorHigh,
        pm25: 96,
        formaldehyde: 1.35,
        pm03Img: SAMPLE_PHOTOS.laserHigh,
        pm03: 19234
      },
      {
        status: 'safe',
        badge: '② 安麗逸新過濾後',
        caption: '同客廳換測逸新出風口歸零',
        pm25Img: SAMPLE_PHOTOS.amwayZeroMonitor,
        pm25: 1,
        formaldehyde: 0.01,
        pm03Img: SAMPLE_PHOTOS.amwayZeroPm03,
        pm03: 0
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
    city: '台北市',
    district: '大安區',
    fullLocation: '台北市・大安區',
    brandAlias: '韓系 C 牌（雙層循環款）',
    filterAge: '使用約 1 年 2 個月',
    filterIsNew: false,
    pm03: 14560,
    formaldehyde: 1.68,
    afterPm03: 1300,
    afterFormaldehyde: 0.30,
    odor: '新裝潢木作刺鼻味',
    hasOdor: true,
    isPetOrAllergy: true,
    tags: ['#新家裝潢甲醛', '#出風口有異味', '#高濃度實測'],
    testDate: '2026-12-05',
    cardBeforeImg: SAMPLE_PHOTOS.monitorHigh,
    cardAfterImg: SAMPLE_PHOTOS.amwayZeroMonitor,
    stages: [
      {
        status: 'danger',
        badge: '① 他牌空清出風口',
        caption: '韓系 C 牌活性碳飽和釋放甲醛',
        pm25Img: SAMPLE_PHOTOS.monitorHigh,
        pm25: 112,
        formaldehyde: 1.68,
        pm03Img: SAMPLE_PHOTOS.laserHigh,
        pm03: 14560
      },
      {
        status: 'safe',
        badge: '② 安麗逸新運轉 5 分鐘',
        caption: '快速吸附高濃度裝潢甲醛',
        pm25Img: SAMPLE_PHOTOS.amwayZeroMonitor,
        pm25: 6,
        formaldehyde: 0.30,
        pm03Img: SAMPLE_PHOTOS.amwayZeroPm03,
        pm03: 1300
      }
    ],
    filterComparison: null // 刻意設為 null，演示「無濾網照時 Nav-Tab 自動 disabled」
  },
  {
    id: 'case-004',
    scenario: 'amway_only',
    city: '台中市',
    district: '西屯區',
    fullLocation: '台中市・西屯區',
    brandAlias: '安麗逸新 SKY（單機前後實測）',
    filterAge: '新機進駐滿 30 天',
    filterIsNew: true,
    pm03: 24800,
    formaldehyde: 0.46,
    afterPm03: 0,
    afterFormaldehyde: 0.01,
    odor: '養貓家庭異味淨化',
    hasOdor: false,
    isPetOrAllergy: true,
    tags: ['#逸新單機前後對比', '#剛換新濾網仍超標', '#養貓家庭'],
    testDate: '2026-12-08',
    cardBeforeImg: SAMPLE_PHOTOS.roomBaseline,
    cardAfterImg: SAMPLE_PHOTOS.amwayZeroPm03,
    stages: [
      {
        status: 'danger',
        badge: '① 逸新過濾前（室內空氣）',
        caption: '未開機前室內懸浮微粒實測',
        pm25Img: null, // 刻意設為 null，演示無 PM2.5 照時該分頁自動 disabled
        pm25: null,
        formaldehyde: null,
        pm03Img: SAMPLE_PHOTOS.roomBaseline,
        pm03: 24800
      },
      {
        status: 'safe',
        badge: '② 逸新過濾後（出風口）',
        caption: '開啟逸新後出風口 0 顆達標',
        pm25Img: null,
        pm25: null,
        formaldehyde: null,
        pm03Img: SAMPLE_PHOTOS.amwayZeroPm03,
        pm03: 0
      }
    ],
    filterComparison: {
      beforeImg: SAMPLE_PHOTOS.filterBeforeTissue,
      afterImg: SAMPLE_PHOTOS.filterAfterTissue
    }
  }
];

const LOCATION_OPTIONS = [
  '全部地區',
  '新北市・板橋區',
  '台中市・沙鹿區',
  '台中市・西屯區',
  '台北市・大安區'
];

export default function App() {
  const [cases, setCases] = useState(INITIAL_CASES);
  const [selectedLocation, setSelectedLocation] = useState('全部地區');
  const [activePill, setActivePill] = useState('all');
  const [sortBy, setSortBy] = useState('pm_desc');

  // 卡片「✦ 換機實測」切換狀態 map
  const [swappedCards, setSwappedCards] = useState({});

  // 滿版對比燈箱狀態
  const [lightboxCase, setLightboxCase] = useState(null);
  const [lightboxTab, setLightboxTab] = useState('pm25_hcho'); // 'pm25_hcho' | 'pm03' | 'filter'

  // 演示模式 vs 顧問填報
  const [presentationMode, setPresentationMode] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // 平板與手機浮動篩選面板開關（選完自動縮回）
  const [filterPopoverOpen, setFilterPopoverOpen] = useState(false);

  // 四裝置模擬切換列狀態：'auto' | 'mobile' | 'tablet' | 'laptop' | 'desktop'
  const [viewportMode, setViewportMode] = useState('auto');
  const [mobileOrientation, setMobileOrientation] = useState('portrait');

  // 直式螢幕偵測與強制橫向
  const [windowPortrait, setWindowPortrait] = useState(false);
  const [forceLandscape, setForceLandscape] = useState(false);
  const [bypassPortrait, setBypassPortrait] = useState(false);

  // =========================================================================
  // 升級版「夥伴現場實測回報」表單狀態（支援多情境、多階段、多圖上傳）
  // =========================================================================
  const [submitTab, setSubmitTab] = useState('pm25_hcho'); // 'pm25_hcho' | 'pm03' | 'filter'
  const [newForm, setNewForm] = useState({
    scenario: 'competitor_vs_amway', // 'competitor_vs_amway' | 'three_stage' | 'amway_only'
    city: '台中市',
    district: '南屯區',
    brandAlias: '日系 P 牌（nanoe 除濕清淨款）',
    filterAge: '使用約 6 個月',
    filterIsNew: false,
    hasOdor: true,
    isPetOrAllergy: true,
    // 階段 0：無空清基準（僅 three_stage 使用）
    s0_pm25: '78',
    s0_hcho: '0.45',
    s0_pm25Img: '',
    s0_pm03: '15200',
    s0_pm03Img: '',
    // 階段 1：他牌出風口 或 逸新過濾前
    s1_pm25: '132',
    s1_hcho: '1.18',
    s1_pm25Img: SAMPLE_PHOTOS.monitorHigh,
    s1_pm03: '21400',
    s1_pm03Img: SAMPLE_PHOTOS.laserHigh,
    // 階段 2：安麗逸新過濾後
    s2_pm25: '2',
    s2_hcho: '0.02',
    s2_pm25Img: SAMPLE_PHOTOS.amwayZeroMonitor,
    s2_pm03: '0',
    s2_pm03Img: SAMPLE_PHOTOS.amwayZeroPm03,
    // 濾網衛生紙遮蔽對比照
    filterBeforeImg: '',
    filterAfterImg: ''
  });

  useEffect(() => {
    const checkOrientation = () => {
      const portrait =
        window.innerHeight > window.innerWidth && window.innerWidth < 768;
      setWindowPortrait(portrait);
      if (!portrait && forceLandscape && viewportMode === 'auto') {
        setForceLandscape(false);
      }
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, [forceLandscape, viewportMode]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2800);
  };

  const handleSelectViewport = (mode) => {
    setViewportMode(mode);
    setFilterPopoverOpen(false);
    setForceLandscape(false);
    setBypassPortrait(false);
    if (mode === 'mobile') {
      setMobileOrientation('portrait');
    }
  };

  const isEffectivePortrait =
    viewportMode === 'mobile'
      ? mobileOrientation === 'portrait'
      : viewportMode === 'auto'
      ? windowPortrait
      : false;

  const isCompactDevice =
    viewportMode === 'mobile' ||
    viewportMode === 'tablet' ||
    forceLandscape ||
    (viewportMode === 'auto' &&
      typeof window !== 'undefined' &&
      window.innerWidth < 1024);

  const isWideDesktop =
    viewportMode === 'desktop' ||
    (viewportMode === 'auto' &&
      typeof window !== 'undefined' &&
      window.innerWidth >= 1440);

  const activateLandscape = async () => {
    if (viewportMode === 'mobile') {
      setForceLandscape(true);
      showToast('🔄 已將直式手機畫面強制旋轉 90° 為橫向簡報模式！');
      return;
    }
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      if (window.screen?.orientation?.lock) {
        await window.screen.orientation.lock('landscape');
        return;
      }
    } catch (e) {
      // iOS Safari 降級為 CSS 90 度旋轉
    }
    setForceLandscape(true);
    showToast('🔄 已切換為橫向簡報視野');
  };

  const exitLandscape = () => {
    setForceLandscape(false);
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const toggleCardSwap = (id) => {
    setSwappedCards((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // 開啟燈箱時，自動預設切換到該案例「有資料」的第一個頁籤
  const openComparisonLightbox = (item) => {
    const hasPm25 = item.stages.some((s) => Boolean(s.pm25Img));
    const hasPm03 = item.stages.some((s) => Boolean(s.pm03Img));
    const hasFilter = Boolean(
      item.filterComparison?.beforeImg && item.filterComparison?.afterImg
    );

    if (hasPm25) {
      setLightboxTab('pm25_hcho');
    } else if (hasPm03) {
      setLightboxTab('pm03');
    } else if (hasFilter) {
      setLightboxTab('filter');
    } else {
      setLightboxTab('pm25_hcho');
    }
    setLightboxCase(item);
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedLocation !== '全部地區') count += 1;
    if (activePill !== 'all') count += 1;
    return count;
  }, [selectedLocation, activePill]);

  const filteredAndSortedCases = useMemo(() => {
    return cases
      .filter((item) => {
        if (
          selectedLocation !== '全部地區' &&
          item.fullLocation !== selectedLocation
        ) {
          return false;
        }
        if (activePill === 'pm_high' && item.pm03 < 10000) return false;
        if (activePill === 'odor' && !item.hasOdor) return false;
        if (activePill === 'new_filter' && !item.filterIsNew) return false;
        if (activePill === 'taichung' && item.city !== '台中市') return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'pm_desc') return b.pm03 - a.pm03;
        if (sortBy === 'form_desc') return b.formaldehyde - a.formaldehyde;
        if (sortBy === 'date_desc')
          return new Date(b.testDate) - new Date(a.testDate);
        return 0;
      });
  }, [cases, selectedLocation, activePill, sortBy]);

  const filterPills = [
    { id: 'all', label: '全部案例', count: cases.length },
    {
      id: 'pm_high',
      label: '🚨 PM0.3 破萬重災',
      count: cases.filter((c) => c.pm03 >= 10000).length
    },
    {
      id: 'odor',
      label: '🤢 出風口有酸味/霉味',
      count: cases.filter((c) => c.hasOdor).length
    },
    {
      id: 'new_filter',
      label: '🆕 剛換新濾網仍超標',
      count: cases.filter((c) => c.filterIsNew).length
    },
    {
      id: 'taichung',
      label: '📍 台中市',
      count: cases.filter((c) => c.city === '台中市').length
    }
  ];

  // 處理表單多圖上傳（支援本地檔案選擇或一鍵套用示範實測圖）
  const handleFormImageUpload = (fieldKey, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setNewForm((prev) => ({
        ...prev,
        [fieldKey]: reader.result
      }));
    };
    reader.readAsDataURL(file);
  };

  // 送出多階段實測回報
  const handleCreateMultiStageCase = (e) => {
    e.preventDefault();
    const fullLoc = `${newForm.city}・${newForm.district.trim() || '市區'}`;

    const s1Pm03 = parseInt(newForm.s1_pm03, 10) || 18500;
    const s1Hcho = parseFloat(newForm.s1_hcho) || 0.85;
    const s1Pm25 = parseInt(newForm.s1_pm25, 10) || 95;

    const s2Pm03 = parseInt(newForm.s2_pm03, 10) || 0;
    const s2Hcho = parseFloat(newForm.s2_hcho) || 0.01;
    const s2Pm25 = parseInt(newForm.s2_pm25, 10) || 2;

    const builtStages = [];

    if (newForm.scenario === 'three_stage') {
      builtStages.push({
        status: 'baseline',
        badge: '① 無空清過濾前',
        caption: '室內原始環境空氣基準值',
        pm25Img: newForm.s0_pm25Img || null,
        pm25: parseInt(newForm.s0_pm25, 10) || 75,
        formaldehyde: parseFloat(newForm.s0_hcho) || 0.42,
        pm03Img: newForm.s0_pm03Img || null,
        pm03: parseInt(newForm.s0_pm03, 10) || 15000
      });
    }

    builtStages.push({
      status: 'danger',
      badge:
        newForm.scenario === 'three_stage'
          ? '② 他牌空清過濾後'
          : newForm.scenario === 'amway_only'
          ? '① 逸新過濾前（室內空氣）'
          : '① 他牌空清出風口',
      caption:
        newForm.scenario === 'amway_only'
          ? '未開啟清淨機前室內空氣實測'
          : `${newForm.brandAlias}出風口實測`,
      pm25Img: newForm.s1_pm25Img || null,
      pm25: s1Pm25,
      formaldehyde: s1Hcho,
      pm03Img: newForm.s1_pm03Img || null,
      pm03: s1Pm03
    });

    builtStages.push({
      status: 'safe',
      badge:
        newForm.scenario === 'three_stage'
          ? '③ 安麗逸新過濾後'
          : '② 安麗逸新過濾後',
      caption: `同環境換測逸新出風口（${s2Pm03} 顆達標）`,
      pm25Img: newForm.s2_pm25Img || null,
      pm25: s2Pm25,
      formaldehyde: s2Hcho,
      pm03Img: newForm.s2_pm03Img || null,
      pm03: s2Pm03
    });

    const tags = [];
    if (newForm.scenario === 'three_stage') tags.push('#三階段完整實測');
    if (newForm.hasOdor) tags.push('#出風口有酸味/霉味');
    if (newForm.filterIsNew) tags.push('#剛換新濾網仍超標');
    if (newForm.isPetOrAllergy) tags.push('#家有毛孩/過敏兒');
    if (tags.length === 0) tags.push('#出風口實測見證');

    const createdCase = {
      id: `case-${Date.now()}`,
      scenario: newForm.scenario,
      city: newForm.city,
      district: newForm.district.trim() || '市區',
      fullLocation: fullLoc,
      brandAlias: newForm.brandAlias.trim() || '市售清淨機實測',
      filterAge: newForm.filterAge.trim() || '使用約半年',
      filterIsNew: newForm.filterIsNew,
      pm03: s1Pm03,
      formaldehyde: s1Hcho,
      afterPm03: s2Pm03,
      afterFormaldehyde: s2Hcho,
      odor: newForm.hasOdor ? '出風口有明顯異味' : '無明顯異味',
      hasOdor: newForm.hasOdor,
      isPetOrAllergy: newForm.isPetOrAllergy,
      tags,
      testDate: new Date().toISOString().split('T')[0],
      cardBeforeImg:
        newForm.s1_pm03Img || newForm.s1_pm25Img || SAMPLE_PHOTOS.laserHigh,
      cardAfterImg:
        newForm.s2_pm03Img || newForm.s2_pm25Img || SAMPLE_PHOTOS.amwayZeroPm03,
      stages: builtStages,
      filterComparison:
        newForm.filterBeforeImg && newForm.filterAfterImg
          ? {
              beforeImg: newForm.filterBeforeImg,
              afterImg: newForm.filterAfterImg
            }
          : null
    };

    setCases((prev) => [createdCase, ...prev]);
    setShowAddModal(false);
    setSelectedLocation('全部地區');
    setActivePill('all');
    showToast('✅ 已發布多階段實測案例！可點擊「🔍 放大對比」檢視分頁');
  };

  const getDeviceFrameStyle = () => {
    if (viewportMode === 'auto' || viewportMode === 'desktop') {
      return { width: '100%', height: '100%' };
    }
    if (viewportMode === 'mobile') {
      return mobileOrientation === 'portrait'
        ? { width: '390px', height: '780px', maxWidth: '100%', maxHeight: '100%' }
        : { width: '844px', height: '390px', maxWidth: '100%', maxHeight: '100%' };
    }
    if (viewportMode === 'tablet') {
      return { width: '1024px', height: '720px', maxWidth: '100%', maxHeight: '100%' };
    }
    return { width: '1280px', height: '760px', maxWidth: '100%', maxHeight: '100%' };
  };

  const showPortraitOverlay =
    isEffectivePortrait && !forceLandscape && !bypassPortrait;

  // 計算燈箱三個 Nav-Tab 的可用狀態（無圖片自動 disabled）
  const lightboxAvailability = useMemo(() => {
    if (!lightboxCase) {
      return { hasPm25: false, hasPm03: false, hasFilter: false };
    }
    return {
      hasPm25: lightboxCase.stages.some((s) => Boolean(s.pm25Img)),
      hasPm03: lightboxCase.stages.some((s) => Boolean(s.pm03Img)),
      hasFilter: Boolean(
        lightboxCase.filterComparison?.beforeImg &&
          lightboxCase.filterComparison?.afterImg
      )
    };
  }, [lightboxCase]);

  const dynamicLocationOptions = useMemo(() => {
    const set = new Set(LOCATION_OPTIONS);
    cases.forEach((c) => set.add(c.fullLocation));
    return Array.from(set);
  }, [cases]);

  return (
    <div className="w-full h-screen bg-slate-950 flex flex-col overflow-hidden font-sans select-none sm:select-auto">
      {/* 全域 Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[90] bg-slate-900/95 text-white px-4 py-2.5 rounded-full shadow-2xl text-xs font-bold flex items-center gap-2 whitespace-nowrap border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          {toastMessage}
        </div>
      )}

      {/* ===================================================================== */}
      {/* 1. 頂部四裝置即時模擬切換列（📱手機 ｜ 📱平板 ｜ 💻筆電 ｜ 🖥️桌電）         */}
      {/* ===================================================================== */}
      <div className="shrink-0 bg-slate-900 border-b border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-50">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-300">
          <Eye className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="hidden sm:inline">多裝置預覽演示：</span>
        </div>

        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 overflow-x-auto max-w-full">
          <button
            onClick={() => handleSelectViewport('auto')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
              viewportMode === 'auto'
                ? 'bg-slate-700 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>自適應</span>
          </button>

          <button
            onClick={() => handleSelectViewport('mobile')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
              viewportMode === 'mobile'
                ? 'bg-sky-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>📱 手機版</span>
          </button>

          <button
            onClick={() => handleSelectViewport('tablet')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
              viewportMode === 'tablet'
                ? 'bg-sky-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Tablet className="w-3.5 h-3.5" />
            <span>📱 平板</span>
          </button>

          <button
            onClick={() => handleSelectViewport('laptop')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
              viewportMode === 'laptop'
                ? 'bg-sky-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" />
            <span>💻 筆電</span>
          </button>

          <button
            onClick={() => handleSelectViewport('desktop')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
              viewportMode === 'desktop'
                ? 'bg-sky-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>🖥️ 桌電</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {viewportMode === 'mobile' && (
            <button
              onClick={() => {
                setForceLandscape(false);
                setBypassPortrait(false);
                setMobileOrientation((prev) =>
                  prev === 'portrait' ? 'landscape' : 'portrait'
                );
              }}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1 transition"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>
                {mobileOrientation === 'portrait'
                  ? '直拿 ↔ 切橫放'
                  : '橫放 ↔ 切直拿'}
              </span>
            </button>
          )}
          <span className="hidden lg:inline text-[11px] text-slate-400 font-mono">
            {viewportMode === 'mobile' &&
              (mobileOrientation === 'portrait'
                ? '390×844 (手機直式)'
                : '844×390 (手機橫式)')}
            {viewportMode === 'tablet' && '1024×768 (平板橫式)'}
            {viewportMode === 'laptop' && '1280×800 (筆電寬螢幕)'}
            {viewportMode === 'desktop' && '100% Full HD (桌電)'}
            {viewportMode === 'auto' && '依目前視窗自動適配'}
          </span>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 2. 模擬裝置外框舞台                                                   */}
      {/* ===================================================================== */}
      <div
        className={`flex-1 min-h-0 flex items-center justify-center overflow-hidden ${
          viewportMode !== 'auto' && viewportMode !== 'desktop'
            ? 'p-2 sm:p-4 bg-slate-950 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]'
            : 'bg-slate-100'
        }`}
      >
        <div
          style={getDeviceFrameStyle()}
          className={`relative bg-slate-100 text-slate-800 flex flex-col overflow-hidden transition-all duration-300 ${
            viewportMode !== 'auto' && viewportMode !== 'desktop'
              ? 'rounded-[28px] border-[6px] border-slate-800 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85)]'
              : 'w-full h-full'
          }`}
        >
          {/* 直式螢幕偵測遮罩 + 一鍵強制橫向 */}
          {showPortraitOverlay && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 px-6 text-center text-white backdrop-blur-md">
              <div className="mb-4 relative flex items-center justify-center w-20 h-20 rounded-3xl bg-sky-500/15 border border-sky-400/30">
                <Smartphone className="w-10 h-10 text-sky-400 animate-pulse" />
                <RotateCw
                  className="w-5 h-5 text-amber-400 absolute -right-1.5 -bottom-1.5 bg-slate-900 rounded-full p-1 border border-slate-700 animate-spin"
                  style={{ animationDuration: '4s' }}
                />
              </div>

              <span className="px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 text-[11px] font-bold tracking-wider mb-2">
                橫向簡報展示模式
              </span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight mb-2">
                請將手機打橫檢視
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xs leading-relaxed mb-6">
                橫向寬螢幕可完整並排「儀器實拍大圖」與「紅綠燈數據對比」，在客戶面前展示最清晰！
              </p>

              <button
                onClick={activateLandscape}
                className="w-full max-w-xs min-h-[48px] rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 px-5 py-3 text-sm font-extrabold text-white shadow-xl shadow-sky-500/25 active:scale-95 transition flex items-center justify-center gap-2"
              >
                <RotateCw className="w-5 h-5 shrink-0" />
                <span>🔄 一鍵強制切換為橫向畫面</span>
              </button>

              <button
                onClick={() => setBypassPortrait(true)}
                className="mt-4 text-xs text-slate-400 underline underline-offset-4 hover:text-slate-200 py-2"
              >
                先維持直式瀏覽
              </button>
            </div>
          )}

          {/* 應用程式內部旋轉容器 */}
          <div
            style={
              forceLandscape && viewportMode === 'mobile'
                ? {
                    position: 'absolute',
                    top: 0,
                    left: '100%',
                    width: '768px',
                    height: '378px',
                    transformOrigin: 'top left',
                    transform: 'rotate(90deg)',
                    zIndex: 45
                  }
                : undefined
            }
            className={
              forceLandscape && viewportMode !== 'mobile'
                ? 'fixed top-0 left-full w-[100vh] h-[100vw] origin-top-left rotate-90 z-40 bg-slate-100 text-slate-800 flex flex-col overflow-hidden'
                : 'w-full h-full bg-slate-100 text-slate-800 flex flex-col overflow-hidden'
            }
          >
            {/* 頂部導覽列 */}
            <header className="relative h-13 shrink-0 bg-white border-b border-slate-200 px-3 sm:px-4 flex items-center justify-between gap-2 z-30">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-600 text-white text-[11px] font-black tracking-wide shrink-0">
                  <Activity className="w-3.5 h-3.5" />
                  實測資料庫
                </span>
                <h1 className="text-sm sm:text-base font-black text-slate-900 truncate">
                  空氣清淨機出風口實測見證
                </h1>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {/* 平板/手機收合式「條件篩選與排序」浮動按鈕 */}
                {isCompactDevice && (
                  <button
                    onClick={() => setFilterPopoverOpen((prev) => !prev)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition shadow-xs ${
                      filterPopoverOpen || activeFilterCount > 0
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                    <span>條件篩選與排序</span>
                    {activeFilterCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-black">
                        {activeFilterCount}
                      </span>
                    )}
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        filterPopoverOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                )}

                {forceLandscape && (
                  <button
                    onClick={exitLandscape}
                    className="min-h-[36px] px-2.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs font-extrabold flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>退出橫向</span>
                  </button>
                )}

                {/* 演示模式 vs 顧問填報切換 */}
                <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
                  <button
                    onClick={() => setPresentationMode(true)}
                    className={`min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                      presentationMode
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <MonitorPlay className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">演示模式</span>
                  </button>
                  <button
                    onClick={() => setPresentationMode(false)}
                    className={`min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                      !presentationMode
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">顧問填報</span>
                  </button>
                </div>

                {/* 顧問填報模式下顯示「+ 新增實測回報」按鈕 */}
                {!presentationMode && (
                  <button
                    onClick={() => {
                      setSubmitTab('pm25_hcho');
                      setShowAddModal(true);
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1 shadow-xs transition"
                  >
                    <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>+ 新增實測回報</span>
                  </button>
                )}
              </div>

              {/* 平板與手機浮動篩選面板（點選任一條件即自動縮回） */}
              {isCompactDevice && filterPopoverOpen && (
                <>
                  <div
                    onClick={() => setFilterPopoverOpen(false)}
                    className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px] z-30"
                  />
                  <div className="absolute top-14 right-3 left-3 sm:left-auto sm:w-[440px] bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-40 space-y-3.5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-black text-slate-900">
                        條件篩選與排序（選擇後自動縮回）
                      </span>
                      <button
                        onClick={() => setFilterPopoverOpen(false)}
                        className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-500 mb-1">
                          📍 實測地區
                        </label>
                        <select
                          value={selectedLocation}
                          onChange={(e) => {
                            setSelectedLocation(e.target.value);
                            setFilterPopoverOpen(false);
                          }}
                          className="w-full min-h-[38px] bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800"
                        >
                          {dynamicLocationOptions.map((loc) => (
                            <option key={loc} value={loc}>
                              {loc}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-500 mb-1">
                          🔥 震撼排序
                        </label>
                        <select
                          value={sortBy}
                          onChange={(e) => {
                            setSortBy(e.target.value);
                            setFilterPopoverOpen(false);
                          }}
                          className="w-full min-h-[38px] bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800"
                        >
                          <option value="pm_desc">PM0.3 由高到低</option>
                          <option value="form_desc">甲醛 由高到低</option>
                          <option value="date_desc">最新實測日期</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-extrabold text-slate-500">
                          🎯 客戶痛點快篩
                        </span>
                        {activeFilterCount > 0 && (
                          <button
                            onClick={() => {
                              setSelectedLocation('全部地區');
                              setActivePill('all');
                              setFilterPopoverOpen(false);
                            }}
                            className="text-[11px] font-bold text-rose-600 hover:underline"
                          >
                            清除條件
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {filterPills.map((pill) => {
                          const isSelected = activePill === pill.id;
                          return (
                            <button
                              key={pill.id}
                              onClick={() => {
                                setActivePill(pill.id);
                                setFilterPopoverOpen(false);
                              }}
                              className={`min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                                isSelected
                                  ? 'bg-slate-900 text-white'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              <span>{pill.label}</span>
                              <span
                                className={`px-1.5 py-0.2 rounded text-[10px] font-extrabold ${
                                  isSelected
                                    ? 'bg-white/20 text-white'
                                    : 'bg-white text-slate-500'
                                }`}
                              >
                                {pill.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </header>

            {/* 主展示舞台：筆電/桌電顯示左側常駐欄；平板/手機 100% 寬度留給卡片列表 */}
            <div className="flex-1 flex flex-row min-h-0 overflow-hidden">
              {!isCompactDevice && (
                <aside className="w-[280px] shrink-0 bg-white border-r border-slate-200 p-4 flex flex-col justify-between overflow-y-auto">
                  <div className="space-y-4">
                    {/* 團隊實測戰績看板 */}
                    <div className="rounded-2xl bg-slate-900 text-white p-3.5">
                      <div className="text-[11px] font-bold text-sky-400">
                        全台夥伴實測戰績統計
                      </div>
                      <div className="mt-1 flex items-baseline justify-between">
                        <div>
                          <span className="text-2xl font-black">
                            {338 + cases.length}
                          </span>
                          <span className="text-xs text-slate-300 ml-1">
                            台實測
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-xl font-black text-rose-400">
                            86%
                          </span>
                          <span className="text-[11px] text-slate-300 ml-1">
                            超標
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 地區篩選 */}
                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-500 mb-1.5">
                        📍 實測地區篩選
                      </label>
                      <div className="relative flex items-center">
                        <MapPin className="w-4 h-4 text-red-600 absolute left-3 pointer-events-none" />
                        <select
                          value={selectedLocation}
                          onChange={(e) => setSelectedLocation(e.target.value)}
                          className="w-full min-h-[38px] bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs font-bold text-slate-800"
                        >
                          {dynamicLocationOptions.map((loc) => (
                            <option key={loc} value={loc}>
                              {loc}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* 排序選擇 */}
                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-500 mb-1.5">
                        🔥 數據震撼排序
                      </label>
                      <div className="relative flex items-center">
                        <ArrowUpDown className="w-4 h-4 text-orange-600 absolute left-3 pointer-events-none" />
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value)}
                          className="w-full min-h-[38px] bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs font-bold text-slate-800"
                        >
                          <option value="pm_desc">PM0.3 由高到低</option>
                          <option value="form_desc">甲醛 由高到低</option>
                          <option value="date_desc">最新實測日期</option>
                        </select>
                      </div>
                    </div>

                    {/* 痛點膠囊 */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[11px] font-extrabold text-slate-500">
                          🎯 客戶痛點情境
                        </label>
                        {activeFilterCount > 0 && (
                          <button
                            onClick={() => {
                              setSelectedLocation('全部地區');
                              setActivePill('all');
                            }}
                            className="text-[11px] font-bold text-sky-600 hover:underline"
                          >
                            重設
                          </button>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        {filterPills.map((pill) => {
                          const isSelected = activePill === pill.id;
                          return (
                            <button
                              key={pill.id}
                              onClick={() => setActivePill(pill.id)}
                              className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition ${
                                isSelected
                                  ? 'bg-slate-900 text-white shadow-xs'
                                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200/70'
                              }`}
                            >
                              <span>{pill.label}</span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold ${
                                  isSelected
                                    ? 'bg-white/20 text-white'
                                    : 'bg-white text-slate-500 border border-slate-200/80'
                                }`}
                              >
                                {pill.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* 底部品牌安全標準提示 */}
                  <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
                    <div className="font-extrabold text-slate-700">
                      🛡️ 台灣室內空氣品質標準參考
                    </div>
                    <div>• PM0.3 潔淨出風口：&lt; 100 顆/L</div>
                    <div>• 甲醛安全濃度上限：&lt; 0.08 mg/m³</div>
                  </div>
                </aside>
              )}

              {/* 右側數據展示列表（平板與手機佔滿 100% 寬度，一次滿版呈現一筆見證卡片） */}
              <main className="flex-1 h-full overflow-y-auto snap-y snap-mandatory p-3 sm:p-4 bg-slate-100">
                {filteredAndSortedCases.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200 p-8 text-center">
                    <p className="text-slate-700 font-bold text-sm sm:text-base">
                      此篩選條件下尚無對應實測紀錄
                    </p>
                    <button
                      onClick={() => {
                        setSelectedLocation('全部地區');
                        setActivePill('all');
                      }}
                      className="mt-3 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
                    >
                      顯示全部實測案例
                    </button>
                  </div>
                ) : (
                  <div className="h-full flex flex-col gap-4 max-w-6xl mx-auto">
                    {filteredAndSortedCases.map((item) => {
                      const isSwapped = !!swappedCards[item.id];
                      const activeCardImg = isSwapped
                        ? item.cardAfterImg
                        : item.cardBeforeImg;
                      const isFormDanger = item.formaldehyde >= 0.08;

                      return (
                        <article
                          key={item.id}
                          className="h-full min-h-full shrink-0 snap-start bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col"
                        >
                          {/* 橫向左右雙欄卡片主體：左側固定尺寸實拍圖 + 右側紅綠燈儀表板 */}
                          <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
                            {/* 卡片左側：CSS background-image 固定高度不跳動 */}
                            <div
                              onClick={() => openComparisonLightbox(item)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) =>
                                e.key === 'Enter' &&
                                openComparisonLightbox(item)
                              }
                              style={{
                                backgroundImage: `url("${activeCardImg}")`
                              }}
                              className="relative sm:w-5/12 lg:w-1/2 shrink-0 h-44 sm:h-full cursor-pointer bg-cover bg-center bg-slate-900 transition-all duration-300"
                            >
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                              {/* 左上角行政區徽章 */}
                              <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950/80 backdrop-blur-xs text-white text-xs font-extrabold border border-white/15 shadow-sm">
                                <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                {item.fullLocation}
                              </div>

                              {/* 左下角目前顯示狀態標籤 */}
                              <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                                <span
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black text-white shadow ${
                                    isSwapped ? 'bg-emerald-600' : 'bg-red-600'
                                  }`}
                                >
                                  {isSwapped
                                    ? '✓ 換測安麗逸新後實拍'
                                    : '⚠ 實測前 / 他牌出風口實拍'}
                                </span>
                              </div>
                            </div>

                            {/* 卡片右側：機型、紅轉綠箭頭數據、標籤與底部並排按鈕 */}
                            <div className="flex-1 p-2.5 sm:p-3.5 lg:p-5 flex flex-col justify-between min-w-0 min-h-0 overflow-hidden">
                              <div className="min-h-0">
                                {/* 機型標題與濾網使用時間 */}
                                <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 lg:pb-2.5 border-b border-slate-100">
                                  <h2 className="text-sm sm:text-base lg:text-xl font-black text-slate-900 leading-tight truncate">
                                    {item.brandAlias}
                                  </h2>
                                  <span
                                    className={`text-[10px] sm:text-xs font-extrabold px-2 py-0.5 rounded-md shrink-0 ${
                                      item.filterIsNew
                                        ? 'bg-amber-100 text-amber-900'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {item.filterAge}
                                  </span>
                                </div>

                                <p className="text-[11px] sm:text-xs text-slate-500 mt-1 truncate">
                                  {item.odor}（實測日：{item.testDate}）
                                </p>

                                {/* 50/50 高對比紅綠燈數據儀表板（點擊「✦ 換機實測」轉綠並顯示前後箭頭） */}
                                <div className="mt-2 lg:mt-3.5 grid grid-cols-2 gap-2 lg:gap-3">
                                  {/* PM0.3 數據格 */}
                                  <div
                                    className={`rounded-xl border p-2 sm:p-2.5 lg:p-4 transition-colors ${
                                      isSwapped
                                        ? 'bg-emerald-50 border-emerald-300'
                                        : 'bg-red-50 border-red-200/90'
                                    }`}
                                  >
                                    <div
                                      className={`flex items-center justify-between text-[11px] sm:text-xs font-extrabold ${
                                        isSwapped
                                          ? 'text-emerald-800'
                                          : 'text-red-800'
                                      }`}
                                    >
                                      <span>出風口 PM0.3</span>
                                      {isSwapped ? (
                                        <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
                                      ) : (
                                        <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-600 shrink-0" />
                                      )}
                                    </div>

                                    {!isSwapped ? (
                                      <div className="my-1 lg:my-1.5 flex items-baseline gap-1">
                                        <span className="text-xl sm:text-2xl lg:text-4xl font-black text-red-600 tracking-tight leading-none">
                                          {item.pm03.toLocaleString()}
                                        </span>
                                        <span className="text-xs font-extrabold text-red-700">
                                          顆
                                        </span>
                                      </div>
                                    ) : (
                                      <div className="my-1 lg:my-1.5 flex flex-wrap items-baseline gap-1">
                                        <span className="text-sm sm:text-base font-black text-red-600 line-through opacity-80">
                                          {item.pm03.toLocaleString()}
                                        </span>
                                        <ArrowRight className="w-3 h-3 text-emerald-600 shrink-0 self-center" />
                                        <span className="text-xl sm:text-2xl lg:text-3xl font-black text-emerald-600 leading-none">
                                          {item.afterPm03.toLocaleString()}
                                        </span>
                                        <span className="text-xs font-extrabold text-emerald-700">
                                          顆
                                        </span>
                                      </div>
                                    )}

                                    <div
                                      className={`text-[10px] sm:text-[11px] font-bold flex items-center gap-1 ${
                                        isSwapped
                                          ? 'text-emerald-800/80'
                                          : 'text-red-800/80'
                                      }`}
                                    >
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                      安全標準 &lt; 100
                                    </div>
                                  </div>

                                  {/* 甲醛數據格 */}
                                  <div
                                    className={`rounded-xl border p-2 sm:p-2.5 lg:p-4 transition-colors ${
                                      isSwapped
                                        ? 'bg-emerald-50 border-emerald-300'
                                        : isFormDanger
                                        ? 'bg-orange-50 border-orange-200/90'
                                        : 'bg-emerald-50/70 border-emerald-200'
                                    }`}
                                  >
                                    <div
                                      className={`flex items-center justify-between text-[11px] sm:text-xs font-extrabold ${
                                        isSwapped
                                          ? 'text-emerald-800'
                                          : isFormDanger
                                          ? 'text-orange-800'
                                          : 'text-emerald-800'
                                      }`}
                                    >
                                      <span>出風口甲醛</span>
                                      {isSwapped || !isFormDanger ? (
                                        <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
                                      ) : (
                                        <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-600 shrink-0" />
                                      )}
                                    </div>

                                    {!isSwapped ? (
                                      <div className="my-1 lg:my-1.5 flex items-baseline gap-1">
                                        <span
                                          className={`text-xl sm:text-2xl lg:text-4xl font-black tracking-tight leading-none ${
                                            isFormDanger
                                              ? 'text-orange-600'
                                              : 'text-emerald-600'
                                          }`}
                                        >
                                          {item.formaldehyde.toFixed(2)}
                                        </span>
                                        <span
                                          className={`text-xs font-extrabold ${
                                            isFormDanger
                                              ? 'text-orange-700'
                                              : 'text-emerald-700'
                                          }`}
                                        >
                                          mg/m³
                                        </span>
                                      </div>
                                    ) : (
                                      <div className="my-1 lg:my-1.5 flex flex-wrap items-baseline gap-1">
                                        <span className="text-sm sm:text-base font-black text-red-600 line-through opacity-80">
                                          {item.formaldehyde.toFixed(2)}
                                        </span>
                                        <ArrowRight className="w-3 h-3 text-emerald-600 shrink-0 self-center" />
                                        <span className="text-xl sm:text-2xl lg:text-3xl font-black text-emerald-600 leading-none">
                                          {item.afterFormaldehyde.toFixed(2)}
                                        </span>
                                        <span className="text-xs font-extrabold text-emerald-700">
                                          mg/m³
                                        </span>
                                      </div>
                                    )}

                                    <div
                                      className={`text-[10px] sm:text-[11px] font-bold flex items-center gap-1 ${
                                        isSwapped
                                          ? 'text-emerald-800/80'
                                          : isFormDanger
                                          ? 'text-orange-800/80'
                                          : 'text-emerald-800/80'
                                      }`}
                                    >
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                      安全標準 &lt; 0.08
                                    </div>
                                  </div>
                                </div>

                                {/* 現場痛點標籤 */}
                                <div className="mt-2 lg:mt-3 flex flex-wrap gap-1">
                                  {item.tags.map((tag, idx) => (
                                    <span
                                      key={idx}
                                      className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              {/* 底部行動按鈕列：✦ 換機實測 與 放大對比 並排（shrink-0 確保手機橫向完整不裁切） */}
                              <div className="mt-2 lg:mt-3 pt-2 lg:pt-3 border-t border-slate-100 flex items-center gap-2 shrink-0">
                                <button
                                  onClick={() => toggleCardSwap(item.id)}
                                  className={`flex-1 min-h-[36px] lg:min-h-[42px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition ${
                                    isSwapped
                                      ? 'bg-emerald-800 text-white'
                                      : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white'
                                  }`}
                                >
                                  <span>✦ 換機實測</span>
                                </button>

                                <button
                                  onClick={() => openComparisonLightbox(item)}
                                  className="flex-1 min-h-[36px] lg:min-h-[42px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition"
                                >
                                  <ZoomIn className="w-4 h-4 text-sky-400 shrink-0" />
                                  <span>放大對比</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </main>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 3. 滿版實測對比燈箱（「🔍 放大對比」點擊開啟，支援 3 個 Nav-Tab 切換）   */}
      {/* ===================================================================== */}
      {lightboxCase && (
        <div
          onClick={() => setLightboxCase(null)}
          className="fixed inset-0 z-[80] bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-50 rounded-3xl max-w-6xl w-full max-h-[94vh] overflow-hidden shadow-2xl border border-slate-700 flex flex-col"
          >
            {/* 燈箱頂部深色標題列 */}
            <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-black shrink-0">
                  <MapPin className="w-3.5 h-3.5" />
                  {lightboxCase.fullLocation}
                </span>
                <h3 className="text-sm sm:text-lg font-black truncate">
                  {lightboxCase.brandAlias} — 實測對比檢視
                </h3>
              </div>

              <button
                onClick={() => setLightboxCase(null)}
                className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center shrink-0 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 三大實證分類 Nav-Tab（若案例無該項目圖片則自動 disabled） */}
            <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center gap-2 overflow-x-auto shrink-0">
              <button
                disabled={!lightboxAvailability.hasPm25}
                onClick={() => setLightboxTab('pm25_hcho')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap transition ${
                  !lightboxAvailability.hasPm25
                    ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                    : lightboxTab === 'pm25_hcho'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>PM2.5 &amp; 甲醛</span>
              </button>

              <button
                disabled={!lightboxAvailability.hasPm03}
                onClick={() => setLightboxTab('pm03')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap transition ${
                  !lightboxAvailability.hasPm03
                    ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                    : lightboxTab === 'pm03'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <Wind className="w-3.5 h-3.5" />
                <span>PM0.3 粒子</span>
              </button>

              <button
                disabled={!lightboxAvailability.hasFilter}
                onClick={() => setLightboxTab('filter')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap transition ${
                  !lightboxAvailability.hasFilter
                    ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                    : lightboxTab === 'filter'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>逸新濾網實拍對比</span>
              </button>
            </div>

            {/* 燈箱主內容區（已移除底部文字紀實與分享按鈕，空間全部留給對比） */}
            <div className="p-3.5 sm:p-5 overflow-y-auto flex-1">
              {/* 分頁 1：PM2.5 & 甲醛（50%/50% 等寬 + 單位右下角絕對定位） */}
              {lightboxTab === 'pm25_hcho' && (
                <div
                  className={`grid gap-3.5 sm:gap-4 ${
                    lightboxCase.stages.length === 3
                      ? 'grid-cols-1 md:grid-cols-3'
                      : 'grid-cols-1 md:grid-cols-2'
                  }`}
                >
                  {lightboxCase.stages.map((stage, idx) => {
                    const isDanger = stage.status === 'danger';
                    const isSafe = stage.status === 'safe';

                    return (
                      <div
                        key={idx}
                        className={`rounded-2xl border-2 bg-white overflow-hidden shadow-xs flex flex-col ${
                          isSafe
                            ? 'border-emerald-400'
                            : isDanger
                            ? 'border-red-300'
                            : 'border-slate-200'
                        }`}
                      >
                        {/* 固定高度 CSS background-image */}
                        <div
                          style={{
                            backgroundImage: `url("${
                              stage.pm25Img || SAMPLE_PHOTOS.monitorHigh
                            }")`
                          }}
                          className="relative h-52 sm:h-60 w-full bg-cover bg-center bg-slate-900 shrink-0"
                        >
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                          {/* 左上角單一狀態膠囊 */}
                          <span
                            className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-black text-white shadow ${
                              isSafe
                                ? 'bg-emerald-600'
                                : isDanger
                                ? 'bg-red-600'
                                : 'bg-slate-700/90'
                            }`}
                          >
                            {stage.badge}
                          </span>

                          {/* 照片底部唯一說明 */}
                          <div className="absolute bottom-3 left-3 right-3 text-white text-sm font-black tracking-wide">
                            {stage.caption}
                          </div>
                        </div>

                        {/* 圖片下方：嚴格 50% / 50% 等寬格子，單位絕對定位於右下角 */}
                        <div className="p-3 bg-white grid grid-cols-2 gap-2.5">
                          {/* 左 50%：PM2.5（超標紅色 / 安全綠色） */}
                          <div
                            className={`relative rounded-xl border p-3 pb-6 ${
                              isSafe
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                                : isDanger
                                ? 'bg-red-50 border-red-200 text-red-600'
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                            }`}
                          >
                            <div className="text-[11px] font-extrabold opacity-85">
                              {stage.status === 'baseline'
                                ? '室內 PM2.5'
                                : '出風口 PM2.5'}
                            </div>
                            <div className="mt-1 text-2xl sm:text-3xl font-black tracking-tight leading-none">
                              {stage.pm25 ?? '--'}
                            </div>
                            <span className="absolute bottom-2 right-2.5 text-[11px] font-extrabold opacity-80">
                              µg/m³
                            </span>
                          </div>

                          {/* 右 50%：甲醛（超標橘色 / 安全綠色） */}
                          <div
                            className={`relative rounded-xl border p-3 pb-6 ${
                              isSafe
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                                : isDanger
                                ? 'bg-orange-50 border-orange-200 text-orange-600'
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                            }`}
                          >
                            <div className="text-[11px] font-extrabold opacity-85">
                              {stage.status === 'baseline'
                                ? '室內甲醛'
                                : '出風口甲醛'}
                            </div>
                            <div className="mt-1 text-2xl sm:text-3xl font-black tracking-tight leading-none">
                              {stage.formaldehyde !== null &&
                              stage.formaldehyde !== undefined
                                ? Number(stage.formaldehyde).toFixed(2)
                                : '--'}
                            </div>
                            <span className="absolute bottom-2 right-2.5 text-[11px] font-extrabold opacity-80">
                              mg/m³
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 分頁 2：PM0.3 粒子（移除多餘說明行以放大圖片高度 + 單位絕對定位右下角） */}
              {lightboxTab === 'pm03' && (
                <div
                  className={`grid gap-3.5 sm:gap-4 ${
                    lightboxCase.stages.length === 3
                      ? 'grid-cols-1 md:grid-cols-3'
                      : 'grid-cols-1 md:grid-cols-2'
                  }`}
                >
                  {lightboxCase.stages.map((stage, idx) => {
                    const isDanger = stage.status === 'danger';
                    const isSafe = stage.status === 'safe';

                    return (
                      <div
                        key={idx}
                        className={`rounded-2xl border-2 bg-white overflow-hidden shadow-xs flex flex-col ${
                          isSafe
                            ? 'border-emerald-400'
                            : isDanger
                            ? 'border-red-300'
                            : 'border-slate-200'
                        }`}
                      >
                        {/* 更高的大圖區（因移除兩行說明文字，圖片高度拉高至 h-64 / sm:h-72） */}
                        <div
                          style={{
                            backgroundImage: `url("${
                              stage.pm03Img || SAMPLE_PHOTOS.laserHigh
                            }")`
                          }}
                          className="relative h-64 sm:h-72 w-full bg-cover bg-center bg-slate-900 shrink-0"
                        >
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                          <span
                            className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-black text-white shadow ${
                              isSafe
                                ? 'bg-emerald-600'
                                : isDanger
                                ? 'bg-red-600'
                                : 'bg-slate-700/90'
                            }`}
                          >
                            {stage.badge}
                          </span>

                          <div className="absolute bottom-3 left-3 right-3 text-white text-sm font-black tracking-wide">
                            {stage.caption}
                          </div>
                        </div>

                        {/* 精簡純淨數字格（單位「顆」絕對定位於右下角） */}
                        <div className="p-3 bg-white">
                          <div
                            className={`relative rounded-xl border px-4 py-3.5 flex items-center justify-center ${
                              isSafe
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                                : isDanger
                                ? 'bg-red-50 border-red-200 text-red-600'
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                            }`}
                          >
                            <span className="text-3xl sm:text-4xl font-black tracking-tight leading-none">
                              {stage.pm03 !== null && stage.pm03 !== undefined
                                ? Number(stage.pm03).toLocaleString()
                                : '--'}
                            </span>
                            <span className="absolute bottom-2 right-3 text-xs font-extrabold opacity-85">
                              顆
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 分頁 3：逸新濾網實拍對比（純淨大圖 + 左上角標籤，下方無任何文字） */}
              {lightboxTab === 'filter' && lightboxCase.filterComparison && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* 左圖：使用前（貼衛生紙遮蔽） */}
                  <div className="rounded-2xl border-2 border-slate-200 overflow-hidden shadow-xs bg-slate-900">
                    <div
                      style={{
                        backgroundImage: `url("${lightboxCase.filterComparison.beforeImg}")`
                      }}
                      className="relative h-72 sm:h-96 w-full bg-cover bg-center"
                    >
                      <span className="absolute top-3.5 left-3.5 px-3.5 py-1.5 rounded-full bg-slate-900/90 text-white text-xs font-black shadow-md border border-white/15">
                        使用前（邊角貼衛生紙遮蔽）
                      </span>
                    </div>
                  </div>

                  {/* 右圖：使用後（撕下衛生紙對比） */}
                  <div className="rounded-2xl border-2 border-emerald-400 overflow-hidden shadow-xs bg-slate-900">
                    <div
                      style={{
                        backgroundImage: `url("${lightboxCase.filterComparison.afterImg}")`
                      }}
                      className="relative h-72 sm:h-96 w-full bg-cover bg-center"
                    >
                      <span className="absolute top-3.5 left-3.5 px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-black shadow-md">
                        使用後（撕下衛生紙對比）
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4. 升級版「夥伴現場實測回報」多階段 × 多圖上傳抽屜表單                   */}
      {/* ===================================================================== */}
      {showAddModal && (
        <div className="fixed inset-0 z-[85] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
            {/* 表單頂部標題列 */}
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-sm font-black">
                  夥伴現場實測回報（支援多階段與多圖分頁上傳）
                </span>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateMultiStageCase}
              className="flex-1 overflow-y-auto p-4 space-y-4 text-xs"
            >
              {/* 第一步：選擇實測情境 + 基本資料 */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-3.5 space-y-3">
                <div className="font-black text-slate-900 text-xs flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-sky-600" />
                  <span>第一步：選擇實測情境與機器資訊</span>
                </div>

                {/* 三種實測情境切換 */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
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
                  ].map((sc) => (
                    <button
                      type="button"
                      key={sc.id}
                      onClick={() => setNewForm({ ...newForm, scenario: sc.id })}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        newForm.scenario === sc.id
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-black text-xs">{sc.title}</div>
                      <div
                        className={`text-[10px] mt-0.5 ${
                          newForm.scenario === sc.id
                            ? 'text-slate-300'
                            : 'text-slate-400'
                        }`}
                      >
                        {sc.desc}
                      </div>
                    </button>
                  ))}
                </div>

                {/* 縣市、行政區、品牌代稱、使用時間 */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">
                      縣市
                    </label>
                    <select
                      value={newForm.city}
                      onChange={(e) =>
                        setNewForm({ ...newForm, city: e.target.value })
                      }
                      className="w-full border border-slate-300 bg-white rounded-xl p-2 font-bold"
                    >
                      {['台中市', '台北市', '新北市', '桃園市', '高雄市'].map(
                        (c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-600 mb-1">
                      行政區
                    </label>
                    <input
                      type="text"
                      required
                      value={newForm.district}
                      onChange={(e) =>
                        setNewForm({ ...newForm, district: e.target.value })
                      }
                      placeholder="例：沙鹿區"
                      className="w-full border border-slate-300 bg-white rounded-xl p-2 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-600 mb-1">
                      品牌與機型代稱
                    </label>
                    <input
                      type="text"
                      required
                      value={newForm.brandAlias}
                      onChange={(e) =>
                        setNewForm({ ...newForm, brandAlias: e.target.value })
                      }
                      className="w-full border border-slate-300 bg-white rounded-xl p-2 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-600 mb-1">
                      濾網使用時間
                    </label>
                    <input
                      type="text"
                      required
                      value={newForm.filterAge}
                      onChange={(e) =>
                        setNewForm({ ...newForm, filterAge: e.target.value })
                      }
                      className="w-full border border-slate-300 bg-white rounded-xl p-2 font-bold"
                    />
                  </div>
                </div>

                {/* 痛點標籤勾選 */}
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newForm.hasOdor}
                      onChange={(e) =>
                        setNewForm({ ...newForm, hasOdor: e.target.checked })
                      }
                    />
                    <span>🤢 出風口有酸味/霉味</span>
                  </label>
                  <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newForm.filterIsNew}
                      onChange={(e) =>
                        setNewForm({
                          ...newForm,
                          filterIsNew: e.target.checked
                        })
                      }
                    />
                    <span>🆕 剛換新濾網仍超標</span>
                  </label>
                  <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newForm.isPetOrAllergy}
                      onChange={(e) =>
                        setNewForm({
                          ...newForm,
                          isPetOrAllergy: e.target.checked
                        })
                      }
                    />
                    <span>🐱 家有毛孩/過敏兒</span>
                  </label>
                </div>
              </div>

              {/* 第二步：對應三大實證分頁的多圖上傳區（未上傳的項目在展示燈箱會自動 disabled） */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-slate-900 text-xs flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-emerald-600" />
                    <span>
                      第二步：分頁上傳各階段實拍圖與讀數（沒測的項目可留空）
                    </span>
                  </span>
                </div>

                {/* 三大實證分頁切換籤 */}
                <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setSubmitTab('pm25_hcho')}
                    className={`flex-1 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-black whitespace-nowrap transition ${
                      submitTab === 'pm25_hcho'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    1. PM2.5 &amp; 甲醛實測
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmitTab('pm03')}
                    className={`flex-1 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-black whitespace-nowrap transition ${
                      submitTab === 'pm03'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    2. PM0.3 粒子實測
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmitTab('filter')}
                    className={`flex-1 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-black whitespace-nowrap transition ${
                      submitTab === 'filter'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    3. 逸新濾網對比照
                  </button>
                </div>

                {/* 分頁 1：PM2.5 & 甲醛 多階段圖文輸入 */}
                {submitTab === 'pm25_hcho' && (
                  <div
                    className={`grid gap-3 ${
                      newForm.scenario === 'three_stage'
                        ? 'grid-cols-1 md:grid-cols-3'
                        : 'grid-cols-1 md:grid-cols-2'
                    }`}
                  >
                    {/* 若為三階段，顯示階段 0：無空清基準 */}
                    {newForm.scenario === 'three_stage' && (
                      <div className="rounded-2xl border border-slate-300 bg-slate-50 p-3 space-y-2.5">
                        <div className="font-black text-slate-700">
                          ① 無空清過濾前（室內基準）
                        </div>
                        <div
                          style={{
                            backgroundImage: newForm.s0_pm25Img
                              ? `url("${newForm.s0_pm25Img}")`
                              : 'none'
                          }}
                          className="relative h-28 rounded-xl border-2 border-dashed border-slate-300 bg-white bg-cover bg-center flex flex-col items-center justify-center overflow-hidden"
                        >
                          {!newForm.s0_pm25Img ? (
                            <div className="flex flex-col items-center gap-1.5 p-2 text-center">
                              <label className="px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-bold cursor-pointer flex items-center gap-1">
                                <Upload className="w-3 h-3" />
                                <span>上傳儀器照</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) =>
                                    handleFormImageUpload(
                                      's0_pm25Img',
                                      e.target.files?.[0]
                                    )
                                  }
                                  className="hidden"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  setNewForm({
                                    ...newForm,
                                    s0_pm25Img: SAMPLE_PHOTOS.roomBaseline
                                  })
                                }
                                className="text-[10px] text-sky-600 font-bold underline"
                              >
                                套用示範實拍圖
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setNewForm({ ...newForm, s0_pm25Img: '' })
                              }
                              className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/75 text-white hover:bg-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] font-bold text-slate-500">
                              PM2.5 (µg/m³)
                            </label>
                            <input
                              type="number"
                              value={newForm.s0_pm25}
                              onChange={(e) =>
                                setNewForm({
                                  ...newForm,
                                  s0_pm25: e.target.value
                                })
                              }
                              className="w-full border border-slate-300 rounded-lg p-1.5 font-bold bg-white"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-500">
                              甲醛 (mg/m³)
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              value={newForm.s0_hcho}
                              onChange={(e) =>
                                setNewForm({
                                  ...newForm,
                                  s0_hcho: e.target.value
                                })
                              }
                              className="w-full border border-slate-300 rounded-lg p-1.5 font-bold bg-white"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 階段 1：他牌出風口（或過濾前） */}
                    <div className="rounded-2xl border border-red-200 bg-red-50/40 p-3 space-y-2.5">
                      <div className="font-black text-red-700">
                        {newForm.scenario === 'three_stage'
                          ? '② 他牌空清過濾後'
                          : newForm.scenario === 'amway_only'
                          ? '① 逸新過濾前'
                          : '① 他牌空清出風口'}
                      </div>
                      <div
                        style={{
                          backgroundImage: newForm.s1_pm25Img
                            ? `url("${newForm.s1_pm25Img}")`
                            : 'none'
                        }}
                        className="relative h-28 rounded-xl border-2 border-dashed border-red-300 bg-white bg-cover bg-center flex flex-col items-center justify-center overflow-hidden"
                      >
                        {!newForm.s1_pm25Img ? (
                          <div className="flex flex-col items-center gap-1.5 p-2">
                            <label className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold cursor-pointer flex items-center gap-1">
                              <Upload className="w-3 h-3" />
                              <span>上傳儀器照</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  handleFormImageUpload(
                                    's1_pm25Img',
                                    e.target.files?.[0]
                                  )
                                }
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setNewForm({
                                  ...newForm,
                                  s1_pm25Img: SAMPLE_PHOTOS.monitorHigh
                                })
                              }
                              className="text-[10px] text-red-600 font-bold underline"
                            >
                              套用示範實拍圖
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setNewForm({ ...newForm, s1_pm25Img: '' })
                            }
                            className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/75 text-white hover:bg-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-red-700">
                            PM2.5 (µg/m³)
                          </label>
                          <input
                            type="number"
                            value={newForm.s1_pm25}
                            onChange={(e) =>
                              setNewForm({
                                ...newForm,
                                s1_pm25: e.target.value
                              })
                            }
                            className="w-full border border-red-200 rounded-lg p-1.5 font-black text-red-600 bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-orange-700">
                            甲醛 (mg/m³)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={newForm.s1_hcho}
                            onChange={(e) =>
                              setNewForm({
                                ...newForm,
                                s1_hcho: e.target.value
                              })
                            }
                            className="w-full border border-orange-200 rounded-lg p-1.5 font-black text-orange-600 bg-white"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 階段 2：安麗逸新過濾後 */}
                    <div className="rounded-2xl border border-emerald-300 bg-emerald-50/40 p-3 space-y-2.5">
                      <div className="font-black text-emerald-700">
                        {newForm.scenario === 'three_stage'
                          ? '③ 安麗逸新過濾後'
                          : '② 安麗逸新過濾後'}
                      </div>
                      <div
                        style={{
                          backgroundImage: newForm.s2_pm25Img
                            ? `url("${newForm.s2_pm25Img}")`
                            : 'none'
                        }}
                        className="relative h-28 rounded-xl border-2 border-dashed border-emerald-300 bg-white bg-cover bg-center flex flex-col items-center justify-center overflow-hidden"
                      >
                        {!newForm.s2_pm25Img ? (
                          <div className="flex flex-col items-center gap-1.5 p-2">
                            <label className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer flex items-center gap-1">
                              <Upload className="w-3 h-3" />
                              <span>上傳達標照</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  handleFormImageUpload(
                                    's2_pm25Img',
                                    e.target.files?.[0]
                                  )
                                }
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setNewForm({
                                  ...newForm,
                                  s2_pm25Img: SAMPLE_PHOTOS.amwayZeroMonitor
                                })
                              }
                              className="text-[10px] text-emerald-700 font-bold underline"
                            >
                              套用示範達標圖
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setNewForm({ ...newForm, s2_pm25Img: '' })
                            }
                            className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/75 text-white hover:bg-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-emerald-700">
                            PM2.5 (µg/m³)
                          </label>
                          <input
                            type="number"
                            value={newForm.s2_pm25}
                            onChange={(e) =>
                              setNewForm({
                                ...newForm,
                                s2_pm25: e.target.value
                              })
                            }
                            className="w-full border border-emerald-200 rounded-lg p-1.5 font-black text-emerald-600 bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-emerald-700">
                            甲醛 (mg/m³)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={newForm.s2_hcho}
                            onChange={(e) =>
                              setNewForm({
                                ...newForm,
                                s2_hcho: e.target.value
                              })
                            }
                            className="w-full border border-emerald-200 rounded-lg p-1.5 font-black text-emerald-600 bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 分頁 2：PM0.3 粒子多階段實測圖 */}
                {submitTab === 'pm03' && (
                  <div
                    className={`grid gap-3 ${
                      newForm.scenario === 'three_stage'
                        ? 'grid-cols-1 md:grid-cols-3'
                        : 'grid-cols-1 md:grid-cols-2'
                    }`}
                  >
                    {newForm.scenario === 'three_stage' && (
                      <div className="rounded-2xl border border-slate-300 bg-slate-50 p-3 space-y-2.5">
                        <div className="font-black text-slate-700">
                          ① 無空清過濾前 PM0.3
                        </div>
                        <div
                          style={{
                            backgroundImage: newForm.s0_pm03Img
                              ? `url("${newForm.s0_pm03Img}")`
                              : 'none'
                          }}
                          className="relative h-32 rounded-xl border-2 border-dashed border-slate-300 bg-white bg-cover bg-center flex flex-col items-center justify-center overflow-hidden"
                        >
                          {!newForm.s0_pm03Img ? (
                            <div className="flex flex-col items-center gap-1.5">
                              <label className="px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-bold cursor-pointer flex items-center gap-1">
                                <Upload className="w-3 h-3" />
                                <span>上傳計數器照</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) =>
                                    handleFormImageUpload(
                                      's0_pm03Img',
                                      e.target.files?.[0]
                                    )
                                  }
                                  className="hidden"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  setNewForm({
                                    ...newForm,
                                    s0_pm03Img: SAMPLE_PHOTOS.roomBaseline
                                  })
                                }
                                className="text-[10px] text-sky-600 font-bold underline"
                              >
                                套用示範圖
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setNewForm({ ...newForm, s0_pm03Img: '' })
                              }
                              className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/75 text-white"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500">
                            PM0.3 顆粒讀數（顆）
                          </label>
                          <input
                            type="number"
                            value={newForm.s0_pm03}
                            onChange={(e) =>
                              setNewForm({
                                ...newForm,
                                s0_pm03: e.target.value
                              })
                            }
                            className="w-full border border-slate-300 rounded-lg p-1.5 font-black bg-white"
                          />
                        </div>
                      </div>
                    )}

                    <div className="rounded-2xl border border-red-200 bg-red-50/40 p-3 space-y-2.5">
                      <div className="font-black text-red-700">
                        {newForm.scenario === 'three_stage'
                          ? '② 他牌空清 PM0.3'
                          : '① 過濾前 / 他牌 PM0.3'}
                      </div>
                      <div
                        style={{
                          backgroundImage: newForm.s1_pm03Img
                            ? `url("${newForm.s1_pm03Img}")`
                            : 'none'
                        }}
                        className="relative h-32 rounded-xl border-2 border-dashed border-red-300 bg-white bg-cover bg-center flex flex-col items-center justify-center overflow-hidden"
                      >
                        {!newForm.s1_pm03Img ? (
                          <div className="flex flex-col items-center gap-1.5">
                            <label className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold cursor-pointer flex items-center gap-1">
                              <Upload className="w-3 h-3" />
                              <span>上傳計數器照</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  handleFormImageUpload(
                                    's1_pm03Img',
                                    e.target.files?.[0]
                                  )
                                }
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setNewForm({
                                  ...newForm,
                                  s1_pm03Img: SAMPLE_PHOTOS.laserHigh
                                })
                              }
                              className="text-[10px] text-red-600 font-bold underline"
                            >
                              套用示範圖
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setNewForm({ ...newForm, s1_pm03Img: '' })
                            }
                            className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/75 text-white"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-red-700">
                          PM0.3 顆粒讀數（顆）
                        </label>
                        <input
                          type="number"
                          value={newForm.s1_pm03}
                          onChange={(e) =>
                            setNewForm({ ...newForm, s1_pm03: e.target.value })
                          }
                          className="w-full border border-red-200 rounded-lg p-1.5 font-black text-red-600 bg-white"
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-emerald-300 bg-emerald-50/40 p-3 space-y-2.5">
                      <div className="font-black text-emerald-700">
                        {newForm.scenario === 'three_stage'
                          ? '③ 安麗逸新 PM0.3'
                          : '② 安麗逸新 PM0.3'}
                      </div>
                      <div
                        style={{
                          backgroundImage: newForm.s2_pm03Img
                            ? `url("${newForm.s2_pm03Img}")`
                            : 'none'
                        }}
                        className="relative h-32 rounded-xl border-2 border-dashed border-emerald-300 bg-white bg-cover bg-center flex flex-col items-center justify-center overflow-hidden"
                      >
                        {!newForm.s2_pm03Img ? (
                          <div className="flex flex-col items-center gap-1.5">
                            <label className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer flex items-center gap-1">
                              <Upload className="w-3 h-3" />
                              <span>上傳歸零照</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  handleFormImageUpload(
                                    's2_pm03Img',
                                    e.target.files?.[0]
                                  )
                                }
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setNewForm({
                                  ...newForm,
                                  s2_pm03Img: SAMPLE_PHOTOS.amwayZeroPm03
                                })
                              }
                              className="text-[10px] text-emerald-700 font-bold underline"
                            >
                              套用示範圖
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setNewForm({ ...newForm, s2_pm03Img: '' })
                            }
                            className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/75 text-white"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-emerald-700">
                          改善後 PM0.3（顆）
                        </label>
                        <input
                          type="number"
                          value={newForm.s2_pm03}
                          onChange={(e) =>
                            setNewForm({ ...newForm, s2_pm03: e.target.value })
                          }
                          className="w-full border border-emerald-200 rounded-lg p-1.5 font-black text-emerald-600 bg-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 分頁 3：逸新濾網衛生紙遮蔽前後實拍對比 */}
                {submitTab === 'filter' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                      <div className="font-black text-slate-800">
                        使用前（邊角貼衛生紙遮蔽）
                      </div>
                      <div
                        style={{
                          backgroundImage: newForm.filterBeforeImg
                            ? `url("${newForm.filterBeforeImg}")`
                            : 'none'
                        }}
                        className="relative h-36 rounded-xl border-2 border-dashed border-slate-300 bg-white bg-cover bg-center flex flex-col items-center justify-center overflow-hidden"
                      >
                        {!newForm.filterBeforeImg ? (
                          <div className="flex flex-col items-center gap-1.5">
                            <label className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold cursor-pointer flex items-center gap-1">
                              <Upload className="w-3.5 h-3.5" />
                              <span>上傳使用前濾網照</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  handleFormImageUpload(
                                    'filterBeforeImg',
                                    e.target.files?.[0]
                                  )
                                }
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setNewForm({
                                  ...newForm,
                                  filterBeforeImg:
                                    SAMPLE_PHOTOS.filterBeforeTissue
                                })
                              }
                              className="text-[11px] text-sky-600 font-bold underline"
                            >
                              套用示範衛生紙遮蔽照
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setNewForm({ ...newForm, filterBeforeImg: '' })
                            }
                            className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/75 text-white hover:bg-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-emerald-300 bg-emerald-50/40 p-3 space-y-2">
                      <div className="font-black text-emerald-800">
                        使用後（撕下衛生紙對比）
                      </div>
                      <div
                        style={{
                          backgroundImage: newForm.filterAfterImg
                            ? `url("${newForm.filterAfterImg}")`
                            : 'none'
                        }}
                        className="relative h-36 rounded-xl border-2 border-dashed border-emerald-300 bg-white bg-cover bg-center flex flex-col items-center justify-center overflow-hidden"
                      >
                        {!newForm.filterAfterImg ? (
                          <div className="flex flex-col items-center gap-1.5">
                            <label className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer flex items-center gap-1">
                              <Upload className="w-3.5 h-3.5" />
                              <span>上傳撕下衛生紙對比照</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  handleFormImageUpload(
                                    'filterAfterImg',
                                    e.target.files?.[0]
                                  )
                                }
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setNewForm({
                                  ...newForm,
                                  filterAfterImg:
                                    SAMPLE_PHOTOS.filterAfterTissue
                                })
                              }
                              className="text-[11px] text-emerald-700 font-bold underline"
                            >
                              套用示範撕紙對比照
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setNewForm({ ...newForm, filterAfterImg: '' })
                            }
                            className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/75 text-white hover:bg-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 底部送出按鈕 */}
              <div className="pt-2 border-t border-slate-100 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[42px] bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-2.5 rounded-xl shadow-sm"
                >
                  立即發布至實測資料庫
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[42px] px-5 py-2.5 border border-slate-200 rounded-xl font-bold text-slate-600"
                >
                  取消
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}