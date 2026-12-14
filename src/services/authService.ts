import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  CaseReporter,
  InviteCodeRecord,
  LoginPartnerInput,
  PartnerProfile,
  RegisterPartnerInput
} from '../types/auth';

const PARTNERS_STORAGE_KEY = 'air-purifier-partners-v1';
const SESSION_STORAGE_KEY = 'air-purifier-session-v1';

interface StoredPartnerRecord extends PartnerProfile {
  salt: string;
  passwordHash: string;
}

interface StoredSession {
  profile: PartnerProfile;
  sessionToken: string | null;
}

export const ADMIN_PARTNER_ID = 'ADMIN';

/** 正規化夥伴編號 */
export const normalizePartnerId = (raw: string): string =>
  raw.trim().toUpperCase();

/** 判斷是否為系統管理者帳號（admin） */
export const isAdminPartner = (
  partnerOrId: Pick<PartnerProfile, 'partnerId'> | string | null | undefined
): boolean => {
  if (!partnerOrId) return false;
  const rawId =
    typeof partnerOrId === 'string' ? partnerOrId : partnerOrId.partnerId;
  return normalizePartnerId(rawId) === ADMIN_PARTNER_ID;
};

/** 驗證 LINE 加好友連結（僅允許 http/https，防範 javascript: XSS） */
export const sanitizeOptionalLineUrl = (raw: string): string | null => {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(
      'LINE 加好友連結格式不正確，請貼上完整網址（例如 https://line.me/ti/p/...）'
    );
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('LINE 連結僅支援 http 或 https 開頭的網址');
  }

  return parsed.toString();
};

const toHex = (buffer: ArrayBuffer): string =>
  Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

const generateSalt = (): string => {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return toHex(bytes.buffer);
};

const hashPassword = async (password: string, salt: string): Promise<string> => {
  const encoded = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await window.crypto.subtle.digest('SHA-256', encoded);
  return toHex(digest);
};

const readStoredPartners = (): StoredPartnerRecord[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PARTNERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredPartnerRecord[]) : [];
  } catch {
    return [];
  }
};

const writeStoredPartners = (records: StoredPartnerRecord[]): void => {
  window.localStorage.setItem(PARTNERS_STORAGE_KEY, JSON.stringify(records));
};

const toPublicProfile = (record: StoredPartnerRecord): PartnerProfile => ({
  partnerId: record.partnerId,
  name: record.name,
  lineUrl: record.lineUrl,
  createdAt: record.createdAt
});

const readStoredSession = (): StoredSession | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;

    if ('profile' in parsed && parsed.profile && typeof parsed.profile === 'object') {
      const candidate = parsed as StoredSession;
      if ('partnerId' in candidate.profile && 'name' in candidate.profile) {
        return candidate;
      }
    }

    // 相容舊版直接存 PartnerProfile 的格式
    if ('partnerId' in parsed && 'name' in parsed) {
      return { profile: parsed as PartnerProfile, sessionToken: null };
    }
  } catch {
    // 忽略損壞的 session 資料
  }
  return null;
};

const savePartnerSession = (
  profile: PartnerProfile | null,
  sessionToken: string | null = null
): void => {
  if (profile) {
    const payload: StoredSession = { profile, sessionToken };
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
  } else {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  }
};

export const hasAnyRegisteredPartner = (): boolean =>
  readStoredPartners().length > 0;

export const getCurrentPartnerSession = (): PartnerProfile | null =>
  readStoredSession()?.profile ?? null;

export const getCurrentSessionToken = (): string | null =>
  readStoredSession()?.sessionToken ?? null;

export const validateCloudSession = async (): Promise<PartnerProfile | null> => {
  const session = readStoredSession();
  if (!session) return null;
  if (!isSupabaseConfigured || !supabase || !session.sessionToken) {
    return session.profile;
  }

  const { data, error } = await supabase.rpc('get_partner_by_token', {
    p_token: session.sessionToken
  });

  if (error) {
    // 若尚未執行 schema.sql，保留目前本機狀態不強制登出
    return session.profile;
  }

  if (!data) {
    savePartnerSession(null);
    return null;
  }

  const profile = data as PartnerProfile;
  savePartnerSession(profile, session.sessionToken);
  return profile;
};

const validateRegisterInput = (input: RegisterPartnerInput) => {
  const name = input.name.trim();
  const partnerId = normalizePartnerId(input.partnerId);
  const inviteCode = normalizePartnerId(input.inviteCode);

  if (!inviteCode) {
    throw new Error('請輸入團隊邀請碼');
  }
  if (!/^[A-Z0-9_-]{2,32}$/.test(inviteCode)) {
    throw new Error('團隊邀請碼格式不正確');
  }
  if (!name) {
    throw new Error('請輸入夥伴姓名');
  }
  if (!/^[A-Z0-9_-]{2,32}$/.test(partnerId)) {
    throw new Error('夥伴編號請輸入 2～32 碼英數字（可含 - 或 _）');
  }
  if (input.password.length < 6) {
    throw new Error('密碼長度至少需 6 個字元');
  }
  if (input.password !== input.confirmPassword) {
    throw new Error('密碼與確認密碼不一致，請重新確認');
  }

  const lineUrl = sanitizeOptionalLineUrl(input.lineUrl);
  return { name, partnerId, inviteCode, lineUrl };
};

export const registerPartner = async (
  input: RegisterPartnerInput
): Promise<PartnerProfile> => {
  const { name, partnerId, inviteCode, lineUrl } = validateRegisterInput(input);

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('register_partner', {
      p_name: name,
      p_partner_id: partnerId,
      p_password: input.password,
      p_line_url: lineUrl,
      p_invite_code: inviteCode
    });

    if (error) {
      throw new Error(error.message || '雲端註冊失敗，請確認網路或資料表初始化');
    }

    const result = data as { profile: PartnerProfile; sessionToken: string };
    savePartnerSession(result.profile, result.sessionToken);
    return result.profile;
  }

  // 本機開發無 Supabase 環境時的備援實作
  const devInviteCode = (
    import.meta.env.VITE_DEV_INVITE_CODE as string | undefined
  )
    ?.trim()
    .toUpperCase();
  if (devInviteCode && inviteCode !== devInviteCode) {
    throw new Error('團隊邀請碼無效，請向推薦夥伴索取最新邀請碼');
  }

  const existing = readStoredPartners();
  if (existing.some((p) => p.partnerId === partnerId)) {
    throw new Error(`夥伴編號「${partnerId}」已被註冊，請直接登入或更換編號`);
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(input.password, salt);

  const newRecord: StoredPartnerRecord = {
    partnerId,
    name,
    lineUrl,
    createdAt: new Date().toISOString(),
    salt,
    passwordHash
  };

  writeStoredPartners([...existing, newRecord]);
  const profile = toPublicProfile(newRecord);
  savePartnerSession(profile, null);
  return profile;
};

export const loginPartner = async (
  input: LoginPartnerInput
): Promise<PartnerProfile> => {
  const partnerId = normalizePartnerId(input.partnerId);
  if (!partnerId || !input.password) {
    throw new Error('請輸入夥伴編號與密碼');
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('login_partner', {
      p_partner_id: partnerId,
      p_password: input.password
    });

    if (error) {
      throw new Error(error.message || '登入失敗，請確認夥伴編號與密碼');
    }

    const result = data as { profile: PartnerProfile; sessionToken: string };
    savePartnerSession(result.profile, result.sessionToken);
    return result.profile;
  }

  const existing = readStoredPartners();
  const matched = existing.find((p) => p.partnerId === partnerId);
  if (!matched) {
    throw new Error('查無此夥伴編號，請先註冊或確認編號是否正確');
  }

  const attemptHash = await hashPassword(input.password, matched.salt);
  if (attemptHash !== matched.passwordHash) {
    throw new Error('密碼不正確，請再試一次');
  }

  const profile = toPublicProfile(matched);
  savePartnerSession(profile, null);
  return profile;
};

export const logoutPartner = async (): Promise<void> => {
  const token = getCurrentSessionToken();
  savePartnerSession(null);

  if (isSupabaseConfigured && supabase && token) {
    try {
      await supabase.rpc('logout_partner', { p_token: token });
    } catch {
      // 忽略網路異常，本機已清除登入狀態
    }
  }
};

/** 依夥伴編號取得公開聯絡資訊（供分享連結顯示右下角 LINE 按鈕） */
export const fetchPartnerContact = async (
  rawPartnerId: string
): Promise<CaseReporter | null> => {
  const partnerId = normalizePartnerId(rawPartnerId);
  if (!partnerId) return null;

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('get_partner_contact', {
      p_partner_id: partnerId
    });
    if (error || !data) return null;
    const contact = data as CaseReporter;
    let safeLineUrl: string | null = null;
    if (contact.lineUrl) {
      try {
        safeLineUrl = sanitizeOptionalLineUrl(contact.lineUrl);
      } catch {
        safeLineUrl = null;
      }
    }
    return { ...contact, lineUrl: safeLineUrl };
  }

  const existing = readStoredPartners();
  const matched = existing.find((p) => p.partnerId === partnerId);
  if (!matched) return null;
  return {
    partnerId: matched.partnerId,
    name: matched.name,
    lineUrl: matched.lineUrl
  };
};

/** 已登入夥伴更新個人 LINE 加好友連結 */
export const updatePartnerLineUrl = async (
  rawLineUrl: string
): Promise<PartnerProfile> => {
  const safeLineUrl = sanitizeOptionalLineUrl(rawLineUrl);

  if (isSupabaseConfigured && supabase) {
    const token = getCurrentSessionToken();
    if (!token) {
      throw new Error('請先登入夥伴帳號');
    }

    const { data, error } = await supabase.rpc('update_partner_line_url', {
      p_token: token,
      p_line_url: safeLineUrl
    });

    if (error) {
      if (
        error.code === 'PGRST202' ||
        error.message.includes('update_partner_line_url')
      ) {
        throw new Error('Supabase 尚未部署 update_partner_line_url 函式');
      }
      throw new Error(error.message || '更新 LINE 連結失敗');
    }

    const updated = data as PartnerProfile;
    savePartnerSession(updated, token);
    return updated;
  }

  const session = readStoredSession();
  if (!session) {
    throw new Error('請先登入夥伴帳號');
  }

  const existing = readStoredPartners();
  const updatedRecords = existing.map((p) =>
    p.partnerId === session.profile.partnerId ? { ...p, lineUrl: safeLineUrl } : p
  );
  writeStoredPartners(updatedRecords);

  const updatedProfile: PartnerProfile = {
    ...session.profile,
    lineUrl: safeLineUrl
  };
  savePartnerSession(updatedProfile, null);
  return updatedProfile;
};

/** 系統管理員查詢團隊邀請碼列表 */
export const fetchAdminInviteCodes = async (): Promise<InviteCodeRecord[]> => {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }
  const token = getCurrentSessionToken();
  if (!token) {
    throw new Error('請先登入管理員帳號');
  }

  const { data, error } = await supabase.rpc('admin_list_invite_codes', {
    p_token: token
  });

  if (error) {
    throw new Error(error.message || '讀取邀請碼列表失敗');
  }

  return Array.isArray(data) ? (data as InviteCodeRecord[]) : [];
};

/** 系統管理員新增或切換邀請碼狀態 */
export const upsertAdminInviteCode = async (
  rawCode: string,
  isActive: boolean,
  label?: string
): Promise<InviteCodeRecord> => {
  const code = normalizePartnerId(rawCode);
  if (!/^[A-Z0-9_-]{2,32}$/.test(code)) {
    throw new Error('邀請碼請輸入 2～32 碼英數字（可含 - 或 _）');
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('僅 Supabase 雲端模式支援管理邀請碼');
  }
  const token = getCurrentSessionToken();
  if (!token) {
    throw new Error('請先登入管理員帳號');
  }

  const { data, error } = await supabase.rpc('admin_upsert_invite_code', {
    p_token: token,
    p_code: code,
    p_label: label?.trim() || null,
    p_is_active: isActive
  });

  if (error) {
    throw new Error(error.message || '儲存邀請碼失敗');
  }

  return data as InviteCodeRecord;
};
