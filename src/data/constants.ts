import { ActionMeta, ActionType, AppSettings, CountryOption, HistoryEntry, SimulatedDevice } from '../types/directbar';

export const ACTION_META: Record<ActionType, ActionMeta> = {
  call: {
    id: 'call',
    label: 'Call',
    shortLabel: 'Call',
    description: 'Opens the system dialer pre-filled with the number.',
    androidPackage: null,
    color: '#16A34A',
    bgTint: '#F0FDF4',
    requiresInstallCheck: false,
  },
  contact: {
    id: 'contact',
    label: 'Contact',
    shortLabel: 'Contact',
    description: 'Opens Add to Contacts with the number pre-filled.',
    androidPackage: null,
    color: '#0284C7',
    bgTint: '#F0F9FF',
    requiresInstallCheck: false,
  },
  sms: {
    id: 'sms',
    label: 'Message',
    shortLabel: 'SMS',
    description: 'Opens the default messaging app for a text message.',
    androidPackage: null,
    color: '#2563EB',
    bgTint: '#EFF6FF',
    requiresInstallCheck: false,
  },
  whatsapp: {
    id: 'whatsapp',
    label: 'WhatsApp',
    shortLabel: 'WhatsApp',
    description: 'Starts a direct chat without saving the contact.',
    androidPackage: 'com.whatsapp',
    color: '#16A34A',
    bgTint: '#F0FDF4',
    requiresInstallCheck: true,
  },
  whatsapp_business: {
    id: 'whatsapp_business',
    label: 'WhatsApp Business',
    shortLabel: 'Business',
    description: 'Starts a direct chat inside WhatsApp Business.',
    androidPackage: 'com.whatsapp.w4b',
    color: '#0D9488',
    bgTint: '#F0FDFA',
    requiresInstallCheck: true,
  },
};

export const DEFAULT_SETTINGS: AppSettings = {
  iconOrder: ['call', 'contact', 'sms', 'whatsapp', 'whatsapp_business'],
  enabledActions: ['call', 'contact', 'sms', 'whatsapp', 'whatsapp_business'],
  defaultCountryCode: '91',
  stripTrunkZero: true,
  starterMessage: 'Hi, I am reaching out regarding your inquiry.',
  includeMessageInSms: false,
};

export const DEFAULT_DEVICE: SimulatedDevice = {
  installedWhatsApp: true,
  installedWhatsAppBusiness: true,
  activeSampleApp: 'dialer',
  customText:
    'Delivery partner Rajesh: 098765 43210\nInternational desk: +1 (415) 555-0194\nNot a phone number: Order #88412',
};

export const SEEDED_HISTORY: HistoryEntry[] = [
  {
    id: 'seed-1',
    rawText: '98765 43210',
    normalizedNumber: '+919876543210',
    action: 'whatsapp',
    targetPackage: 'com.whatsapp',
    intentUri:
      'https://api.whatsapp.com/send?phone=919876543210&text=Hi%2C%20I%20am%20reaching%20out%20regarding%20your%20inquiry.',
    messageSent: 'Hi, I am reaching out regarding your inquiry.',
    timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
  },
  {
    id: 'seed-2',
    rawText: '+1 (415) 555-0194',
    normalizedNumber: '+14155550194',
    action: 'whatsapp_business',
    targetPackage: 'com.whatsapp.w4b',
    intentUri:
      'https://api.whatsapp.com/send?phone=14155550194&text=Hi%2C%20I%20am%20reaching%20out%20regarding%20your%20inquiry.',
    messageSent: 'Hi, I am reaching out regarding your inquiry.',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
  },
  {
    id: 'seed-3',
    rawText: '+44 7700 900123',
    normalizedNumber: '+447700900123',
    action: 'call',
    targetPackage: null,
    intentUri: 'tel:+447700900123',
    messageSent: '',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];

export const COUNTRIES: CountryOption[] = [
  { name: 'India', iso: 'IN', dialCode: '91' },
  { name: 'United States / Canada', iso: 'US', dialCode: '1' },
  { name: 'United Kingdom', iso: 'GB', dialCode: '44' },
  { name: 'United Arab Emirates', iso: 'AE', dialCode: '971' },
  { name: 'Singapore', iso: 'SG', dialCode: '65' },
  { name: 'Australia', iso: 'AU', dialCode: '61' },
  { name: 'Germany', iso: 'DE', dialCode: '49' },
  { name: 'France', iso: 'FR', dialCode: '33' },
  { name: 'Brazil', iso: 'BR', dialCode: '55' },
  { name: 'Indonesia', iso: 'ID', dialCode: '62' },
  { name: 'Malaysia', iso: 'MY', dialCode: '60' },
  { name: 'Saudi Arabia', iso: 'SA', dialCode: '966' },
  { name: 'South Africa', iso: 'ZA', dialCode: '27' },
  { name: 'Japan', iso: 'JP', dialCode: '81' },
  { name: 'Philippines', iso: 'PH', dialCode: '63' },
  { name: 'Nigeria', iso: 'NG', dialCode: '234' },
  { name: 'Mexico', iso: 'MX', dialCode: '52' },
  { name: 'Netherlands', iso: 'NL', dialCode: '31' },
  { name: 'Spain', iso: 'ES', dialCode: '34' },
  { name: 'Italy', iso: 'IT', dialCode: '39' },
];

export const MESSAGE_PRESETS: Array<{ label: string; text: string }> = [
  { label: 'No template', text: '' },
  { label: 'General hello', text: 'Hi, I am reaching out regarding your inquiry.' },
  { label: 'Callback note', text: 'Hello, I just saw your number ({number}). Are you free to chat?' },
  { label: 'Delivery update', text: 'Hi, I am calling about your scheduled delivery today.' },
];

export const QUICK_TEST_NUMBERS: Array<{ label: string; value: string; hint: string }> = [
  { label: 'No country code', value: '98765 43210', hint: 'Uses default country code' },
  { label: 'Leading zero', value: '098450 12345', hint: 'Tests trunk-zero stripping' },
  { label: 'International (+1)', value: '+1 (415) 555-0194', hint: 'Keeps explicit prefix' },
  { label: 'Invalid text', value: 'Invoice #4021', hint: 'Triggers short-number warning' },
];

export const STORAGE_KEYS = {
  settings: 'directbar_settings_v1',
  device: 'directbar_device_v1',
  history: 'directbar_history_v1',
};
