import { ActionType, AppSettings, HistoryEntry, SimulatedDevice } from '../types/directbar';
import { DEFAULT_DEVICE, DEFAULT_SETTINGS, SEEDED_HISTORY, STORAGE_KEYS } from '../data/constants';

const VALID_ACTIONS: ActionType[] = ['call', 'contact', 'sms', 'whatsapp', 'whatsapp_business'];

function normalizeOrder(order: unknown): ActionType[] {
  if (!Array.isArray(order)) return [...DEFAULT_SETTINGS.iconOrder];
  const unique = order.filter((item): item is ActionType => VALID_ACTIONS.includes(item as ActionType));
  for (const fallback of VALID_ACTIONS) {
    if (!unique.includes(fallback)) unique.push(fallback);
  }
  return Array.from(new Set(unique));
}

function normalizeEnabled(enabled: unknown): ActionType[] {
  if (!Array.isArray(enabled)) return [...DEFAULT_SETTINGS.enabledActions];
  const unique = Array.from(
    new Set(enabled.filter((item): item is ActionType => VALID_ACTIONS.includes(item as ActionType)))
  );
  return unique.length > 0 ? unique : [...DEFAULT_SETTINGS.enabledActions];
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      iconOrder: normalizeOrder(parsed.iconOrder),
      enabledActions: normalizeEnabled(parsed.enabledActions),
      defaultCountryCode:
        typeof parsed.defaultCountryCode === 'string' && parsed.defaultCountryCode.replace(/\D/g, '')
          ? parsed.defaultCountryCode.replace(/\D/g, '').slice(0, 4)
          : DEFAULT_SETTINGS.defaultCountryCode,
      stripTrunkZero: typeof parsed.stripTrunkZero === 'boolean' ? parsed.stripTrunkZero : DEFAULT_SETTINGS.stripTrunkZero,
      starterMessage: typeof parsed.starterMessage === 'string' ? parsed.starterMessage : DEFAULT_SETTINGS.starterMessage,
      includeMessageInSms:
        typeof parsed.includeMessageInSms === 'boolean' ? parsed.includeMessageInSms : DEFAULT_SETTINGS.includeMessageInSms,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDevice(): SimulatedDevice {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.device);
    if (!raw) return DEFAULT_DEVICE;
    const parsed = JSON.parse(raw) as Partial<SimulatedDevice>;
    return {
      installedWhatsApp: typeof parsed.installedWhatsApp === 'boolean' ? parsed.installedWhatsApp : DEFAULT_DEVICE.installedWhatsApp,
      installedWhatsAppBusiness:
        typeof parsed.installedWhatsAppBusiness === 'boolean'
          ? parsed.installedWhatsAppBusiness
          : DEFAULT_DEVICE.installedWhatsAppBusiness,
      activeSampleApp:
        parsed.activeSampleApp === 'dialer' ||
        parsed.activeSampleApp === 'browser' ||
        parsed.activeSampleApp === 'email' ||
        parsed.activeSampleApp === 'notes' ||
        parsed.activeSampleApp === 'custom'
          ? parsed.activeSampleApp
          : DEFAULT_DEVICE.activeSampleApp,
      customText: typeof parsed.customText === 'string' ? parsed.customText : DEFAULT_DEVICE.customText,
    };
  } catch {
    return DEFAULT_DEVICE;
  }
}

export function saveDevice(device: SimulatedDevice): void {
  try {
    localStorage.setItem(STORAGE_KEYS.device, JSON.stringify(device));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.history);
    if (raw === null) return SEEDED_HISTORY;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : SEEDED_HISTORY;
  } catch {
    return SEEDED_HISTORY;
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(entries.slice(0, 100)));
  } catch {
    // Ignore storage quota errors
  }
}
