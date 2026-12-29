export type ActionType = 'call' | 'contact' | 'sms' | 'whatsapp' | 'whatsapp_business';

export type NavTab = 'simulator' | 'configure' | 'history' | 'project';

export type SampleScreen = 'dialer' | 'browser' | 'email' | 'notes' | 'custom';

export interface AppSettings {
  iconOrder: ActionType[];
  enabledActions: ActionType[];
  defaultCountryCode: string; // digits only, e.g. "91"
  stripTrunkZero: boolean;
  starterMessage: string;
  includeMessageInSms: boolean;
}

export interface SimulatedDevice {
  installedWhatsApp: boolean;
  installedWhatsAppBusiness: boolean;
  activeSampleApp: SampleScreen;
  customText: string;
}

export interface HistoryEntry {
  id: string;
  rawText: string;
  normalizedNumber: string; // E.164 with leading +, e.g. "+919876543210"
  action: ActionType;
  targetPackage: string | null;
  intentUri: string;
  messageSent: string;
  timestamp: string; // ISO string
}

export interface ParsedPhoneResult {
  valid: boolean;
  rawText: string;
  digitsOnly: string;
  e164: string; // with leading +
  waDigits: string; // digits only without + for WhatsApp URL
  appliedDefaultCountryCode: boolean;
  strippedLeadingZero: boolean;
  error?: string;
}

export interface BuiltIntent {
  action: ActionType;
  intentAction: string;
  uri: string;
  targetPackage: string | null;
  displayLabel: string;
  messageText: string;
}

export interface ActionMeta {
  id: ActionType;
  label: string;
  shortLabel: string;
  description: string;
  androidPackage: string | null;
  color: string;
  bgTint: string;
  requiresInstallCheck: boolean;
}

export interface CountryOption {
  name: string;
  iso: string;
  dialCode: string; // digits only
}

export interface GeneratedFile {
  path: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'markdown' | 'properties';
  content: string;
  highlightsSettings?: boolean;
}
