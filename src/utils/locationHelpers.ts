import exifr from 'exifr';
import { CITY_OPTIONS } from '../constants/airQuality';

export interface ResolvedTaiwanLocation {
  city: string;
  district: string;
}

export interface ExtractedPhotoInfo {
  location: ResolvedTaiwanLocation | null;
  testDate: string | null;
  measuredAt: string | null;
}

const normalizeTai = (text: string): string => text.replace(/臺/g, '台').trim();

const matchTaiwanCity = (candidates: Array<string | undefined>): string | null => {
  for (const raw of candidates) {
    if (!raw) continue;
    const normalized = normalizeTai(raw);
    const exact = CITY_OPTIONS.find((c) => c === normalized);
    if (exact) return exact;
    const partial = CITY_OPTIONS.find(
      (c) => normalized.includes(c) || c.includes(normalized)
    );
    if (partial) return partial;
  }
  return null;
};

const extractDistrict = (
  candidates: Array<string | undefined>,
  matchedCity: string | null
): string => {
  for (const raw of candidates) {
    if (!raw) continue;
    const normalized = normalizeTai(raw);
    if (!normalized || normalized === matchedCity) continue;
    if (/(區|鄉|鎮|市)$/.test(normalized)) {
      return normalized;
    }
  }
  return '';
};

interface NominatimResponse {
  address?: {
    city?: string;
    county?: string;
    state?: string;
    town?: string;
    village?: string;
    suburb?: string;
    city_district?: string;
    district?: string;
  };
}

interface BigDataCloudResponse {
  principalSubdivision?: string;
  city?: string;
  locality?: string;
}

/** 依經緯度反查台灣縣市與行政區（Nominatim 為主、BigDataCloud 備援） */
export const reverseGeocodeTaiwan = async (
  latitude: number,
  longitude: number
): Promise<ResolvedTaiwanLocation | null> => {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        latitude
      )}&lon=${encodeURIComponent(longitude)}&accept-language=zh-TW`,
      { headers: { Accept: 'application/json' } }
    );
    if (res.ok) {
      const data = (await res.json()) as NominatimResponse;
      const addr = data.address;
      if (addr) {
        const city = matchTaiwanCity([
          addr.city,
          addr.county,
          addr.state
        ]);
        const district = extractDistrict(
          [
            addr.city_district,
            addr.district,
            addr.town,
            addr.suburb,
            addr.village
          ],
          city
        );
        if (city || district) {
          return {
            city: city ?? CITY_OPTIONS[7], // fallback 台中市
            district
          };
        }
      }
    }
  } catch {
    // 改用備援服務
  }

  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
        latitude
      )}&longitude=${encodeURIComponent(longitude)}&localityLanguage=zh`
    );
    if (res.ok) {
      const data = (await res.json()) as BigDataCloudResponse;
      const city = matchTaiwanCity([data.city, data.principalSubdivision]);
      const district = extractDistrict([data.locality, data.city], city);
      if (city || district) {
        return {
          city: city ?? CITY_OPTIONS[7],
          district
        };
      }
    }
  } catch {
    // 忽略網路錯誤
  }

  return null;
};

/** 取得瀏覽器目前定位並解析台灣縣市行政區 */
export const detectCurrentTaiwanLocation = (): Promise<ResolvedTaiwanLocation> =>
  new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('目前瀏覽器不支援 GPS 定位功能'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const resolved = await reverseGeocodeTaiwan(
          pos.coords.latitude,
          pos.coords.longitude
        );
        if (!resolved) {
          reject(new Error('已取得座標，但無法自動對應行政區，請手動輸入'));
          return;
        }
        resolve(resolved);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('定位權限未開啟，請於瀏覽器允許位置存取'));
          return;
        }
        reject(new Error('無法取得目前位置，請確認手機 GPS 是否開啟'));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });

const formatDateYmd = (date: Date): string | null => {
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatDateTimeLocal = (date: Date): string | null => {
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hour}:${minute}`;
};

/** 從上傳圖片原始檔擷取 EXIF 拍攝日期時間與 GPS 地點 */
export const extractPhotoMetadata = async (
  file: File
): Promise<ExtractedPhotoInfo> => {
  let testDate: string | null = null;
  let measuredAt: string | null = null;
  let location: ResolvedTaiwanLocation | null = null;

  try {
    const parsed = (await exifr.parse(file, [
      'DateTimeOriginal',
      'CreateDate'
    ])) as { DateTimeOriginal?: Date; CreateDate?: Date } | undefined;

    const rawDate = parsed?.DateTimeOriginal ?? parsed?.CreateDate;
    if (rawDate instanceof Date) {
      testDate = formatDateYmd(rawDate);
      measuredAt = formatDateTimeLocal(rawDate);
    }
  } catch {
    // 無 EXIF 日期資訊時略過
  }

  try {
    const gps = await exifr.gps(file);
    if (
      gps &&
      typeof gps.latitude === 'number' &&
      typeof gps.longitude === 'number' &&
      !Number.isNaN(gps.latitude) &&
      !Number.isNaN(gps.longitude)
    ) {
      location = await reverseGeocodeTaiwan(gps.latitude, gps.longitude);
    }
  } catch {
    // 無 GPS EXIF 資訊時略過
  }

  return { location, testDate, measuredAt };
};
