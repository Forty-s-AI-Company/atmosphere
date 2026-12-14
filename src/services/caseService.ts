import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AirPurifierCase,
  CaseFlags,
  ElapsedTimeInfo,
  EnvironmentPhoto,
  FilterComparison,
  TestStage
} from '../types/case';
import { getCurrentSessionToken } from './authService';
import { stripBrandPrefix } from '../utils/caseHelpers';

interface DbFlagsPayload extends CaseFlags {
  _elapsedTime?: ElapsedTimeInfo;
  _environmentPhotos?: EnvironmentPhoto[];
}

interface DbAirCaseRow {
  id: string;
  scenario: AirPurifierCase['scenario'];
  city: string;
  district: string;
  brand_alias: string;
  filter_age: string;
  odor_description: string;
  flags: DbFlagsPayload;
  tags: string[];
  test_date: string;
  stages: TestStage[];
  filter_comparison: FilterComparison | null;
  is_default_sample: boolean;
  reporter_partner_id: string | null;
  reporter_name: string | null;
  reporter_line_url: string | null;
}

const mapDbRowToCase = (row: DbAirCaseRow): AirPurifierCase => {
  const { _elapsedTime, _environmentPhotos, ...cleanFlags } = row.flags ?? {
    filterIsNew: false,
    hasOdor: false,
    isPetOrAllergy: false
  };

  return {
    id: row.id,
    scenario: row.scenario,
    location: { city: row.city, district: row.district },
    brandAlias: stripBrandPrefix(row.brand_alias),
    filterAge: (row.filter_age ?? '').trim(),
    odorDescription: row.odor_description,
    flags: cleanFlags,
    tags: Array.isArray(row.tags) ? row.tags : [],
    testDate: row.test_date,
    elapsedTime: _elapsedTime,
    stages: Array.isArray(row.stages)
      ? row.stages.map((stage) => ({
          ...stage,
          badge: stripBrandPrefix(stage.badge ?? ''),
          caption: stripBrandPrefix(stage.caption ?? '')
        }))
      : [],
    filterComparison: row.filter_comparison ?? null,
    environmentPhotos: Array.isArray(_environmentPhotos)
      ? _environmentPhotos
      : undefined,
    isDefaultSample: Boolean(row.is_default_sample),
    reporter:
      row.reporter_partner_id && row.reporter_name
        ? {
            partnerId: row.reporter_partner_id,
            name: row.reporter_name,
            lineUrl: row.reporter_line_url
          }
        : undefined
  };
};

const toCloudPayload = (item: AirPurifierCase) => ({
  ...item,
  flags: {
    ...item.flags,
    ...(item.elapsedTime ? { _elapsedTime: item.elapsedTime } : {}),
    ...(item.environmentPhotos?.length
      ? { _environmentPhotos: item.environmentPhotos }
      : {})
  }
});

const isUploadableRasterDataUrl = (url: string | null): url is string =>
  Boolean(
    url &&
      (url.startsWith('data:image/jpeg') ||
        url.startsWith('data:image/png') ||
        url.startsWith('data:image/webp'))
  );

const dataUrlToBlob = (dataUrl: string): Blob => {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mimeType = mimeMatch?.[1] ?? 'image/jpeg';
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
};

const uploadImageToStorage = async (
  dataUrl: string,
  caseId: string,
  slotName: string
): Promise<string> => {
  if (!supabase) return dataUrl;
  const blob = dataUrlToBlob(dataUrl);
  const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `${caseId}/${slotName}-${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from('case-images')
    .upload(filePath, blob, {
      contentType: blob.type,
      upsert: false
    });

  if (error) {
    throw new Error(`圖片上傳雲端失敗：${error.message}`);
  }

  const { data } = supabase.storage.from('case-images').getPublicUrl(filePath);
  return data.publicUrl;
};

const uploadCaseMedia = async (item: AirPurifierCase): Promise<AirPurifierCase> => {
  if (!isSupabaseConfigured || !supabase) return item;

  const uploadedStages: TestStage[] = await Promise.all(
    item.stages.map(async (stage, idx) => {
      const pm03Img = isUploadableRasterDataUrl(stage.evidenceImages.pm03)
        ? await uploadImageToStorage(stage.evidenceImages.pm03, item.id, `s${idx}-pm03`)
        : stage.evidenceImages.pm03;

      const pm25Img = isUploadableRasterDataUrl(stage.evidenceImages.pm25AndHcho)
        ? await uploadImageToStorage(
            stage.evidenceImages.pm25AndHcho,
            item.id,
            `s${idx}-pm25`
          )
        : stage.evidenceImages.pm25AndHcho;

      return {
        ...stage,
        evidenceImages: {
          ...stage.evidenceImages,
          pm03: pm03Img,
          pm25AndHcho: pm25Img
        }
      };
    })
  );

  let uploadedFilter = item.filterComparison;
  if (uploadedFilter) {
    const beforeImg = isUploadableRasterDataUrl(uploadedFilter.beforeImg)
      ? await uploadImageToStorage(uploadedFilter.beforeImg, item.id, 'filter-before')
      : uploadedFilter.beforeImg;

    const afterImg = isUploadableRasterDataUrl(uploadedFilter.afterImg)
      ? await uploadImageToStorage(uploadedFilter.afterImg, item.id, 'filter-after')
      : uploadedFilter.afterImg;

    uploadedFilter = {
      ...uploadedFilter,
      beforeImg,
      afterImg
    };
  }

  const uploadedEnvironmentPhotos = item.environmentPhotos?.length
    ? await Promise.all(
        item.environmentPhotos.map(async (photo, idx) => {
          const uploadedImg = isUploadableRasterDataUrl(photo.img)
            ? await uploadImageToStorage(photo.img, item.id, `env-${idx}`)
            : photo.img;
          return {
            ...photo,
            img: uploadedImg
          };
        })
      )
    : item.environmentPhotos;

  return {
    ...item,
    stages: uploadedStages,
    filterComparison: uploadedFilter,
    environmentPhotos: uploadedEnvironmentPhotos
  };
};

export interface CloudFetchResult {
  cases: AirPurifierCase[];
  schemaReady: boolean;
}

export const fetchCloudCases = async (): Promise<CloudFetchResult> => {
  if (!isSupabaseConfigured || !supabase) {
    return { cases: [], schemaReady: false };
  }

  const { data, error } = await supabase
    .from('air_cases')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return { cases: [], schemaReady: false };
  }

  const rows = (data ?? []) as DbAirCaseRow[];
  return {
    cases: rows.map(mapDbRowToCase),
    schemaReady: true
  };
};

export const createCloudCase = async (
  newCase: AirPurifierCase
): Promise<AirPurifierCase> => {
  if (!isSupabaseConfigured || !supabase) {
    return newCase;
  }

  const token = getCurrentSessionToken();
  if (!token) {
    throw new Error('請先登入夥伴帳號再發布實測紀錄');
  }

  const preparedCase = await uploadCaseMedia(newCase);
  const { data, error } = await supabase.rpc('create_air_case', {
    p_token: token,
    p_case: toCloudPayload(preparedCase)
  });

  if (error) {
    throw new Error(error.message || '寫入雲端資料庫失敗');
  }

  return mapDbRowToCase(data as DbAirCaseRow);
};

export const updateCloudCase = async (
  updatedCase: AirPurifierCase
): Promise<AirPurifierCase> => {
  if (!isSupabaseConfigured || !supabase) {
    return updatedCase;
  }

  const token = getCurrentSessionToken();
  if (!token) {
    throw new Error('請先登入夥伴帳號再編輯實測紀錄');
  }

  const preparedCase = await uploadCaseMedia(updatedCase);
  const { data, error } = await supabase.rpc('update_air_case', {
    p_token: token,
    p_case_id: updatedCase.id,
    p_case: toCloudPayload(preparedCase)
  });

  if (error) {
    if (error.code === 'PGRST202' || error.message.includes('update_air_case')) {
      throw new Error('Supabase 尚未部署 update_air_case 函式，請先執行最新 schema.sql');
    }
    throw new Error(error.message || '更新雲端實測紀錄失敗');
  }

  return mapDbRowToCase(data as DbAirCaseRow);
};

export const deleteCloudCase = async (caseId: string): Promise<boolean> => {
  if (!isSupabaseConfigured || !supabase) {
    return true;
  }

  const token = getCurrentSessionToken();
  if (!token) {
    throw new Error('請先登入夥伴帳號再進行刪除');
  }

  const { data, error } = await supabase.rpc('delete_air_case', {
    p_token: token,
    p_case_id: caseId
  });

  if (error) {
    throw new Error(error.message || '雲端刪除失敗');
  }

  return Boolean(data);
};
