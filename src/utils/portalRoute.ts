import type { DatabaseModuleId } from '../constants/modules';
import { normalizePartnerId } from '../services/authService';

export interface PortalLocationState {
  moduleId: DatabaseModuleId | null;
  partnerId: string | null;
}

const VALID_MODULES = new Set<DatabaseModuleId>(['air', 'bp', 'weight']);
const PARTNER_ID_REGEX = /^[A-Za-z0-9_-]{2,32}$/;

const parseModuleSegment = (segment: string): DatabaseModuleId | null => {
  const lower = segment.trim().toLowerCase() as DatabaseModuleId;
  return VALID_MODULES.has(lower) ? lower : null;
};

const parsePartnerSegment = (raw: string | null): string | null => {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!PARTNER_ID_REGEX.test(trimmed)) return null;
  if (parseModuleSegment(trimmed)) return null;
  return normalizePartnerId(trimmed);
};

export const parsePortalLocation = (): PortalLocationState => {
  if (typeof window === 'undefined') {
    return { moduleId: null, partnerId: null };
  }

  const params = new URLSearchParams(window.location.search);
  const queryModule = params.get('m') ?? params.get('module');
  const queryPartner = params.get('id') ?? params.get('p');

  const segments = window.location.pathname.split('/').filter(Boolean);

  let moduleId: DatabaseModuleId | null = queryModule
    ? parseModuleSegment(queryModule)
    : null;
  let partnerId: string | null = parsePartnerSegment(queryPartner);

  if (segments.length >= 1) {
    const firstAsModule = parseModuleSegment(segments[0]);
    if (firstAsModule) {
      moduleId = firstAsModule;
      if (!partnerId && segments.length >= 2) {
        partnerId = parsePartnerSegment(segments[1]);
      }
    } else if (!partnerId && segments.length === 1) {
      partnerId = parsePartnerSegment(segments[0]);
    }
  }

  return { moduleId, partnerId };
};

export const buildPortalPath = (
  moduleId: DatabaseModuleId | null,
  partnerId: string | null
): string => {
  if (moduleId && partnerId) {
    return `/${moduleId}/${partnerId}`;
  }
  if (moduleId) {
    return `/${moduleId}`;
  }
  if (partnerId) {
    return `/${partnerId}`;
  }
  return '/';
};

export const syncBrowserPortalLocation = (
  moduleId: DatabaseModuleId | null,
  partnerId: string | null,
  mode: 'push' | 'replace' = 'replace'
): void => {
  if (typeof window === 'undefined') return;
  const targetPath = buildPortalPath(moduleId, partnerId);
  if (window.location.pathname !== targetPath || window.location.search) {
    if (mode === 'push') {
      window.history.pushState(null, '', targetPath);
    } else {
      window.history.replaceState(null, '', targetPath);
    }
  }
};
