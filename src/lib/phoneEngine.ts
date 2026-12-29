import { ActionType, AppSettings, BuiltIntent, ParsedPhoneResult, SimulatedDevice } from '../types/directbar';
import { ACTION_META } from '../data/constants';

export function cleanCountryCode(raw: string): string {
  return raw.replace(/[^0-9]/g, '').slice(0, 4);
}

export function parsePhoneNumber(rawInput: string, settings: Pick<AppSettings, 'defaultCountryCode' | 'stripTrunkZero'>): ParsedPhoneResult {
  const rawText = rawInput.trim();
  const hasPlusPrefix = /^\s*\+/.test(rawText);
  const hasDoubleZeroPrefix = /^\s*00\d/.test(rawText);
  const digitsRaw = rawText.replace(/[^0-9]/g, '');

  if (digitsRaw.length < 7) {
    return {
      valid: false,
      rawText,
      digitsOnly: digitsRaw,
      e164: '',
      waDigits: '',
      appliedDefaultCountryCode: false,
      strippedLeadingZero: false,
      error: digitsRaw.length === 0 ? 'Select text containing a phone number.' : 'Need at least 7 digits to launch a call or chat.',
    };
  }

  let normalized = digitsRaw;
  let appliedDefaultCountryCode = false;
  let strippedLeadingZero = false;

  if (hasPlusPrefix) {
    // Explicit international prefix (+...)
    normalized = digitsRaw;
  } else if (hasDoubleZeroPrefix) {
    // International dialing exit code (00...)
    normalized = digitsRaw.slice(2);
  } else {
    const defaultCc = cleanCountryCode(settings.defaultCountryCode);
    if (defaultCc) {
      if (normalized.startsWith('0') && settings.stripTrunkZero) {
        normalized = normalized.replace(/^0+/, '');
        strippedLeadingZero = true;
      }

      const shouldApplyDefault = normalized.startsWith('0') || normalized.length <= 10;

      if (shouldApplyDefault) {
        normalized = `${defaultCc}${normalized}`;
        appliedDefaultCountryCode = true;
      }
    }
  }

  if (normalized.length < 7 || normalized.length > 15) {
    return {
      valid: false,
      rawText,
      digitsOnly: digitsRaw,
      e164: '',
      waDigits: '',
      appliedDefaultCountryCode,
      strippedLeadingZero,
      error: 'Phone number length must be between 7 and 15 digits.',
    };
  }

  return {
    valid: true,
    rawText,
    digitsOnly: digitsRaw,
    e164: `+${normalized}`,
    waDigits: normalized,
    appliedDefaultCountryCode,
    strippedLeadingZero,
  };
}

export function resolveMessageTemplate(template: string, e164: string): string {
  const trimmed = template.trim();
  if (!trimmed) return '';
  return trimmed.replace(/\{number\}/gi, e164);
}

export function getVisibleActions(
  iconOrder: ActionType[],
  device: Pick<SimulatedDevice, 'installedWhatsApp' | 'installedWhatsAppBusiness'>,
  enabledActions?: ActionType[]
): ActionType[] {
  const allowed = enabledActions ? new Set(enabledActions) : null;
  return iconOrder.filter((action) => {
    if (allowed && !allowed.has(action)) return false;
    if (action === 'whatsapp') return device.installedWhatsApp;
    if (action === 'whatsapp_business') return device.installedWhatsAppBusiness;
    return true;
  });
}

export function buildAndroidIntent(
  action: ActionType,
  parsed: ParsedPhoneResult,
  settings: Pick<AppSettings, 'starterMessage' | 'includeMessageInSms'>
): BuiltIntent {
  const meta = ACTION_META[action];
  const resolvedMessage = resolveMessageTemplate(settings.starterMessage, parsed.e164);

  if (action === 'call') {
    return {
      action,
      intentAction: 'Intent.ACTION_DIAL',
      uri: `tel:${parsed.e164}`,
      targetPackage: null,
      displayLabel: meta.label,
      messageText: '',
    };
  }

  if (action === 'contact') {
    return {
      action,
      intentAction: 'Intent.ACTION_INSERT',
      uri: `content://com.android.contacts/contacts?phone=${encodeURIComponent(parsed.e164)}`,
      targetPackage: null,
      displayLabel: meta.label,
      messageText: '',
    };
  }

  if (action === 'sms') {
    const body = settings.includeMessageInSms ? resolvedMessage : '';
    const encoded = body ? `?body=${encodeURIComponent(body)}` : '';
    return {
      action,
      intentAction: 'Intent.ACTION_SENDTO',
      uri: `smsto:${parsed.e164}${encoded}`,
      targetPackage: null,
      displayLabel: meta.label,
      messageText: body,
    };
  }

  const textParam = resolvedMessage ? `&text=${encodeURIComponent(resolvedMessage)}` : '';
  const pkg = action === 'whatsapp' ? 'com.whatsapp' : 'com.whatsapp.w4b';

  return {
    action,
    intentAction: 'Intent.ACTION_VIEW',
    uri: `https://api.whatsapp.com/send?phone=${parsed.waDigits}${textParam}`,
    targetPackage: pkg,
    displayLabel: meta.label,
    messageText: resolvedMessage,
  };
}

export function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (Number.isNaN(diffSec) || diffSec < 0) return 'Just now';
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) {
    const m = Math.floor(diffSec / 60);
    return `${m}m ago`;
  }
  if (diffSec < 86400) {
    const h = Math.floor(diffSec / 3600);
    return `${h}h ago`;
  }
  const d = Math.floor(diffSec / 86400);
  if (d === 1) return 'Yesterday';
  if (d < 7) return `${d}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatExactTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
