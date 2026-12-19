import { AuditHistoryItem, PrototypeUser, UserSettings } from '../types/audit';

const KEYS = {
  HISTORY: 'billshield_audit_history_v1',
  SETTINGS: 'billshield_user_settings_v1',
  USER: 'billshield_prototype_user_v1',
};

export const DEFAULT_SETTINGS: UserSettings = {
  currency: 'INR',
  dateFormat: 'DD MMM YYYY',
  miscChargeThreshold: 1500,
  confidenceDisplay: 'percentage',
  darkMode: false,
  hideSensitiveByDefault: true,
};

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues safely without logging patient data
  }
}

export function loadAuditHistory(): AuditHistoryItem[] {
  try {
    const raw = localStorage.getItem(KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AuditHistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function saveAuditHistory(items: AuditHistoryItem[]): void {
  try {
    localStorage.setItem(KEYS.HISTORY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function upsertHistoryItem(item: AuditHistoryItem): AuditHistoryItem[] {
  const existing = loadAuditHistory();
  const idx = existing.findIndex((x) => x.reportId === item.reportId);
  const next = idx >= 0 ? existing.map((x, i) => (i === idx ? item : x)) : [item, ...existing];
  saveAuditHistory(next);
  return next;
}

export function loadPrototypeUser(): PrototypeUser | null {
  try {
    const raw = localStorage.getItem(KEYS.USER);
    if (!raw) return null;
    return JSON.parse(raw) as PrototypeUser;
  } catch {
    return null;
  }
}

export function savePrototypeUser(user: PrototypeUser | null): void {
  try {
    if (!user) {
      localStorage.removeItem(KEYS.USER);
    } else {
      localStorage.setItem(KEYS.USER, JSON.stringify(user));
    }
  } catch {
    // Safe fallback
  }
}

export function clearAllLocalData(): void {
  try {
    localStorage.removeItem(KEYS.HISTORY);
    localStorage.removeItem(KEYS.SETTINGS);
    localStorage.removeItem(KEYS.USER);
  } catch {
    // Safe fallback
  }
}
