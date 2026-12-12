/**
 * 預設實測儀器與濾網示範照片
 * 全部採用內嵌 SVG Data URI，確保離線與各種網域環境 100% 載入不破圖
 */
const toSvgDataUri = (svg: string): string =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export const SAMPLE_PHOTOS = {
  laserHigh: toSvgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
      <defs>
        <linearGradient id="dangerBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#450a0a"/>
          <stop offset="100%" stop-color="#1e293b"/>
        </linearGradient>
      </defs>
      <rect width="800" height="520" fill="url(#dangerBg)"/>
      <rect x="190" y="55" width="420" height="410" rx="28" fill="#0f172a" stroke="#ef4444" stroke-width="6"/>
      <rect x="225" y="90" width="350" height="225" rx="14" fill="#020617"/>
      <text x="400" y="135" fill="#fca5a5" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle">LASER PARTICLE COUNTER (0.3μm)</text>
      <text x="400" y="238" fill="#ef4444" font-family="monospace" font-size="76" font-weight="900" text-anchor="middle">19,234</text>
      <text x="400" y="286" fill="#fecaca" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle">particles / L • HIGH ALERT</text>
      <rect x="255" y="345" width="290" height="56" rx="28" fill="#dc2626"/>
      <text x="400" y="381" fill="#ffffff" font-family="sans-serif" font-size="21" font-weight="bold" text-anchor="middle">OUTLET EXCEEDED LIMIT</text>
    </svg>`
  ),
  monitorHigh: toSvgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
      <rect width="800" height="520" fill="#27120b"/>
      <rect x="200" y="55" width="400" height="410" rx="26" fill="#1e293b" stroke="#f97316" stroke-width="5"/>
      <rect x="230" y="90" width="340" height="240" rx="12" fill="#020617"/>
      <text x="315" y="140" fill="#cbd5e1" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">PM2.5</text>
      <text x="315" y="208" fill="#ef4444" font-family="monospace" font-size="56" font-weight="900" text-anchor="middle">112</text>
      <text x="315" y="240" fill="#fca5a5" font-family="sans-serif" font-size="16" text-anchor="middle">µg/m³</text>
      <line x1="400" y1="115" x2="400" y2="255" stroke="#334155" stroke-width="2"/>
      <text x="485" y="140" fill="#cbd5e1" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">HCHO 甲醛</text>
      <text x="485" y="208" fill="#fb923c" font-family="monospace" font-size="48" font-weight="900" text-anchor="middle">1.35</text>
      <text x="485" y="240" fill="#fed7aa" font-family="sans-serif" font-size="16" text-anchor="middle">mg/m³</text>
      <rect x="255" y="275" width="290" height="36" rx="8" fill="#9a3412"/>
      <text x="400" y="299" fill="#fff7ed" font-family="sans-serif" font-size="17" font-weight="bold" text-anchor="middle">AIR QUALITY: SEVERE POLLUTION</text>
    </svg>`
  ),
  amwayZeroPm03: toSvgDataUri(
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
      <text x="400" y="292" fill="#a7f3d0" font-family="sans-serif" font-size="22" font-weight="bold" text-anchor="middle">particles / L • ATMOSPHERE SKY</text>
      <rect x="255" y="345" width="290" height="56" rx="28" fill="#059669"/>
      <text x="400" y="381" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="bold" text-anchor="middle">OUTLET VERIFIED • 99.99%</text>
    </svg>`
  ),
  amwayZeroMonitor: toSvgDataUri(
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
  filterBeforeTissue: toSvgDataUri(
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
  filterAfterTissue: toSvgDataUri(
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
  roomBaseline: toSvgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
      <rect width="800" height="520" fill="#1e293b"/>
      <rect x="210" y="60" width="380" height="400" rx="26" fill="#0f172a" stroke="#64748b" stroke-width="5"/>
      <text x="400" y="135" fill="#94a3b8" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle">AMBIENT ROOM AIR (未開機基準)</text>
      <text x="400" y="235" fill="#f8fafc" font-family="monospace" font-size="68" font-weight="900" text-anchor="middle">16,500</text>
      <text x="400" y="280" fill="#cbd5e1" font-family="sans-serif" font-size="20" text-anchor="middle">PM0.3 顆/L • 室內原始空氣</text>
      <rect x="255" y="330" width="290" height="52" rx="14" fill="#334155"/>
      <text x="400" y="363" fill="#e2e8f0" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">PM2.5: 82 µg/m³ | 甲醛: 0.48</text>
    </svg>`
  )
} as const;
