import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Battery,
  Check,
  Copy,
  Globe,
  Mail,
  PenLine,
  Phone,
  Signal,
  SlidersHorizontal,
  StickyNote,
  Wifi,
  X,
} from 'lucide-react';
import {
  ActionType,
  AppSettings,
  BuiltIntent,
  HistoryEntry,
  ParsedPhoneResult,
  SampleScreen,
  SimulatedDevice,
} from '../types/directbar';
import { ACTION_META, QUICK_TEST_NUMBERS } from '../data/constants';
import {
  buildAndroidIntent,
  getVisibleActions,
  parsePhoneNumber,
} from '../lib/phoneEngine';
import { ActionGlyph } from './ActionIcons';

interface SimulatorViewProps {
  settings: AppSettings;
  device: SimulatedDevice;
  onUpdateSettings: (next: AppSettings) => void;
  onUpdateDevice: (next: SimulatedDevice) => void;
  onRecordHistory: (entry: HistoryEntry) => void;
  onNotify: (text: string, tone?: 'success' | 'info') => void;
  onOpenConfigure: () => void;
  pendingRelaunch: { number: string; token: number } | null;
}

const SAMPLE_TABS: Array<{ id: SampleScreen; label: string; icon: typeof Globe }> = [
  { id: 'dialer', label: 'Dialer', icon: Phone },
  { id: 'browser', label: 'Browser', icon: Globe },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'notes', label: 'Notes', icon: StickyNote },
  { id: 'custom', label: 'Custom', icon: PenLine },
];

export function SimulatorView({
  settings,
  device,
  onUpdateSettings,
  onUpdateDevice,
  onRecordHistory,
  onNotify,
  onOpenConfigure,
  pendingRelaunch,
}: SimulatorViewProps) {
  const [selectedRaw, setSelectedRaw] = useState<string>('98765 43210');
  const [launchedIntent, setLaunchedIntent] = useState<BuiltIntent | null>(null);
  const [lastCopied, setLastCopied] = useState<string | null>(null);
  const customTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const parsed: ParsedPhoneResult = parsePhoneNumber(selectedRaw, settings);
  const visibleActions = getVisibleActions(settings.iconOrder, device, settings.enabledActions);
  const hiddenApps: string[] = [];
  if (settings.enabledActions.includes('whatsapp') && !device.installedWhatsApp) hiddenApps.push('WhatsApp');
  if (settings.enabledActions.includes('whatsapp_business') && !device.installedWhatsAppBusiness) {
    hiddenApps.push('WhatsApp Business');
  }

  useEffect(() => {
    if (!pendingRelaunch) return;
    setSelectedRaw(pendingRelaunch.number);
    setLaunchedIntent(null);
  }, [pendingRelaunch]);

  const handleSelectText = (raw: string) => {
    setSelectedRaw(raw);
    setLaunchedIntent(null);
  };

  const handleProcessCustomSelection = () => {
    const el = customTextareaRef.current;
    if (el && el.selectionStart !== el.selectionEnd) {
      const snippet = el.value.slice(el.selectionStart, el.selectionEnd).trim();
      if (snippet) {
        handleSelectText(snippet);
        return;
      }
    }
    const phoneMatch = device.customText.match(/(\+?\d[\d\s\-()]{6,}\d)/);
    if (phoneMatch) {
      handleSelectText(phoneMatch[1].trim());
    } else {
      handleSelectText(device.customText.trim() || '');
    }
  };

  const handleTriggerAction = (action: ActionType) => {
    if (!parsed.valid) return;
    const intent = buildAndroidIntent(action, parsed, settings);
    setLaunchedIntent(intent);

    onRecordHistory({
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      rawText: parsed.rawText,
      normalizedNumber: parsed.e164,
      action,
      targetPackage: intent.targetPackage,
      intentUri: intent.uri,
      messageSent: intent.messageText,
      timestamp: new Date().toISOString(),
    });
    onNotify(`Launched ${intent.displayLabel} directly (${parsed.e164})`);
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback silently ignored in restricted iframes
    }
    setLastCopied(label);
    onNotify(`Copied ${label}`);
    setTimeout(() => setLastCopied(null), 1600);
  };

  const moveOrder = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= settings.iconOrder.length) return;
    const next = [...settings.iconOrder];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onUpdateSettings({ ...settings, iconOrder: next });
  };

  const toggleAction = (action: ActionType) => {
    const isEnabled = settings.enabledActions.includes(action);
    if (isEnabled && settings.enabledActions.length <= 1) {
      onNotify('Keep at least 1 action enabled.', 'info');
      return;
    }
    const nextEnabled = isEnabled
      ? settings.enabledActions.filter((a) => a !== action)
      : [...settings.enabledActions, action];
    onUpdateSettings({ ...settings, enabledActions: nextEnabled });
  };

  const renderClickableToken = (value: string, label?: string) => {
    const isSelected = selectedRaw === value;
    return (
      <button
        type="button"
        onClick={() => handleSelectText(value)}
        className={`inline font-mono tabular-nums px-1 py-0.5 rounded transition-colors cursor-pointer text-left ${
          isSelected
            ? 'bg-[#0F766E]/18 text-[#0F172A] ring-1 ring-[#0F766E]/40'
            : 'bg-sky-50 text-[#0F766E] hover:bg-[#0F766E]/12'
        }`}
        title={label ? `Select ${label}` : 'Select text'}
      >
        {value}
      </button>
    );
  };

  const isDarkScreen = device.activeSampleApp === 'dialer';

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
      {/* Crisp Page Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] text-balance">
            Inline floating bar simulator
          </h1>
          <p className="mt-2 text-[15px] text-[#475569] max-w-2xl leading-relaxed">
            See your custom-ordered Call, Contact, Message, WhatsApp, and WhatsApp Business icons together in a single floating pill — no separate menu or popup required.
          </p>
        </div>
        <div className="text-xs text-[#64748B] flex items-center gap-2 whitespace-nowrap shrink-0 tabular-nums">
          <span>Default +{settings.defaultCountryCode}</span>
          <span aria-hidden="true">·</span>
          <span>{visibleActions.length} of {settings.iconOrder.length} icons visible</span>
        </div>
      </div>

      {/* Balanced 2-Column Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-8 items-start">
        {/* LEFT FOCAL ANCHOR: Realistic Android Handset Frame */}
        <div className="flex flex-col items-center">
          <div className="w-full max-w-[376px] rounded-[40px] bg-[#0F172A] p-3 shadow-xl shadow-slate-900/15">
            <div
              className={`relative rounded-[30px] overflow-hidden flex flex-col min-h-[630px] ${
                isDarkScreen ? 'bg-[#090B0E] text-white' : 'bg-[#F8FAFC] text-[#0F172A]'
              }`}
            >
              {/* Android Status Bar */}
              <div
                className={`px-6 pt-3 pb-2 flex items-center justify-between text-[12px] font-medium ${
                  isDarkScreen ? 'bg-[#090B0E] text-white' : 'bg-white text-[#0F172A]'
                }`}
              >
                <span className="tabular-nums font-semibold">23:40</span>
                <div className="w-16 h-4 rounded-full bg-black" aria-hidden="true" />
                <div className={`flex items-center gap-1.5 ${isDarkScreen ? 'text-slate-200' : 'text-[#334155]'}`}>
                  <Signal size={13} aria-hidden="true" />
                  <Wifi size={13} aria-hidden="true" />
                  <Battery size={14} aria-hidden="true" />
                </div>
              </div>

              {/* Sample App Switcher */}
              <div
                className={`px-2.5 py-2 border-b ${
                  isDarkScreen ? 'bg-[#090B0E] border-white/10' : 'bg-white border-[#E2E6EC]'
                }`}
              >
                <div
                  className={`grid grid-cols-5 gap-0.5 p-1 rounded-lg ${
                    isDarkScreen ? 'bg-white/10' : 'bg-[#F1F5F9]'
                  }`}
                >
                  {SAMPLE_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = device.activeSampleApp === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          onUpdateDevice({ ...device, activeSampleApp: tab.id });
                          setLaunchedIntent(null);
                        }}
                        className={`flex flex-col items-center justify-center py-1 px-1 rounded-md text-[10px] font-medium whitespace-nowrap transition-colors cursor-pointer min-h-[36px] ${
                          active
                            ? isDarkScreen
                              ? 'bg-white text-[#0F172A] shadow-sm'
                              : 'bg-white text-[#0F172A] shadow-sm'
                            : isDarkScreen
                            ? 'text-slate-300 hover:text-white'
                            : 'text-[#64748B] hover:text-[#0F172A]'
                        }`}
                      >
                        <Icon size={12} aria-hidden="true" />
                        <span className="mt-0.5">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Simulated Screen Content */}
              <div className="relative flex-1 p-4 flex flex-col">
                {/* Inline Floating Pill Toolbar — All visible reorderable icons together in 1 row! */}
                {parsed.valid && visibleActions.length > 0 && (
                  <div className="mb-3 animate-bar-enter">
                    <div
                      role="toolbar"
                      aria-label="DirectBar inline floating icon bar"
                      className="mx-auto flex items-center justify-between gap-1 bg-[#1E232B] border border-white/10 text-white rounded-full shadow-xl shadow-black/35 px-2.5 py-2"
                    >
                      <div className="flex items-center gap-1.5">
                        {visibleActions.map((action) => {
                          const meta = ACTION_META[action];
                          return (
                            <button
                              key={action}
                              type="button"
                              onClick={() => handleTriggerAction(action)}
                              title={`Open ${meta.label} (${parsed.e164})`}
                              aria-label={`${meta.label} ${parsed.e164}`}
                              className="w-9 h-9 rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer shrink-0"
                              style={{ backgroundColor: meta.color, color: '#FFFFFF' }}
                            >
                              <ActionGlyph action={action} size={17} />
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-1 pl-2 ml-0.5 border-l border-white/15 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(selectedRaw, 'selected text')}
                          className="px-2 py-1.5 text-[11px] font-medium text-slate-200 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Copy
                        </button>
                      </div>
                    </div>
                    {hiddenApps.length > 0 && (
                      <div
                        className={`mt-1.5 text-center text-[10.5px] ${
                          isDarkScreen ? 'text-slate-400' : 'text-[#64748B]'
                        }`}
                      >
                        Hidden (not installed): {hiddenApps.join(', ')}
                      </div>
                    )}
                  </div>
                )}

                {parsed.valid && visibleActions.length === 0 && (
                  <div className="mb-3 rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900">
                    No actions visible. Enable another icon or turn on WhatsApp in Simulated installed apps.
                  </div>
                )}

                {!parsed.valid && (
                  <div className="mb-3 rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900">
                    {parsed.error}
                  </div>
                )}

                {/* Sample Screen 0: Dialer (Matches user's real screenshot!) */}
                {device.activeSampleApp === 'dialer' && (
                  <div className="flex-1 flex flex-col justify-between pt-2">
                    <div className="space-y-2.5 text-[13px] font-medium text-sky-400 px-1">
                      <button
                        type="button"
                        onClick={() => handleTriggerAction('contact')}
                        className="block hover:underline cursor-pointer text-left"
                      >
                        New contact
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTriggerAction('sms')}
                        className="block hover:underline cursor-pointer text-left"
                      >
                        Send message
                      </button>
                    </div>

                    <div className="my-4 text-center">
                      <div className="inline-flex flex-col items-center">
                        <span className="font-mono text-2xl font-medium tracking-wide text-emerald-400 bg-sky-900/55 px-3 py-1 rounded-lg tabular-nums">
                          {selectedRaw}
                        </span>
                        <span className="mt-1 text-[11px] text-slate-400">
                          {parsed.valid ? `Normalized: ${parsed.e164}` : 'Not a valid phone number'}
                        </span>
                      </div>
                    </div>

                    {/* Minimal Dialer Keypad */}
                    <div className="grid grid-cols-3 gap-y-2.5 text-center pb-2">
                      {[
                        ['1', ''],
                        ['2', 'ABC'],
                        ['3', 'DEF'],
                        ['4', 'GHI'],
                        ['5', 'JKL'],
                        ['6', 'MNO'],
                        ['7', 'PQRS'],
                        ['8', 'TUV'],
                        ['9', 'WXYZ'],
                        ['*', ''],
                        ['0', '+'],
                        ['#', ''],
                      ].map(([digit, letters]) => (
                        <div key={digit} className="py-1">
                          <div className="text-xl font-normal text-white leading-tight">{digit}</div>
                          <div className="text-[9px] text-slate-400 h-3">{letters}</div>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-1 pt-2 pb-1">
                      <button
                        type="button"
                        onClick={() => handleTriggerAction('call')}
                        className="py-2.5 rounded-l-full bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Phone size={13} aria-hidden="true" />
                        <span>SIM 1</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTriggerAction('call')}
                        className="py-2.5 rounded-r-full bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Phone size={13} aria-hidden="true" />
                        <span>SIM 2</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Sample Screen 1: Browser */}
                {device.activeSampleApp === 'browser' && (
                  <div className="bg-white rounded-2xl border border-[#E2E6EC] p-4 space-y-4">
                    <div className="pb-3 border-b border-[#F1F5F9]">
                      <div className="text-[11px] text-[#64748B] font-mono truncate">
                        cityservices.example/listings/ac-repair
                      </div>
                      <h2 className="mt-1.5 text-base font-bold text-[#0F172A]">
                        Metro Cooling &amp; Appliance Repair
                      </h2>
                      <p className="mt-1 text-xs text-[#64748B]">
                        Open daily 8:00 AM – 9:00 PM · Verified listing
                      </p>
                    </div>

                    <div className="space-y-3 text-[13px] leading-relaxed text-[#334155]">
                      <p>
                        Call our dispatch desk directly at{' '}
                        {renderClickableToken('98765 43210', 'Local mobile without country code')} for same-day service slots.
                      </p>
                      <p>
                        Regional support line (with trunk zero):{' '}
                        {renderClickableToken('098450 12345', 'Mobile with leading zero')}.
                      </p>
                      <p>
                        Corporate billing (US desk):{' '}
                        {renderClickableToken('+1 (415) 555-0194', 'US international number')}.
                      </p>
                      <p className="pt-2 border-t border-[#F1F5F9] text-xs text-[#64748B]">
                        Reference code: {renderClickableToken('Invoice #4021', 'Non-phone sample text')} (tap to test validation).
                      </p>
                    </div>
                  </div>
                )}

                {/* Sample Screen 2: Email */}
                {device.activeSampleApp === 'email' && (
                  <div className="bg-white rounded-2xl border border-[#E2E6EC] p-4 space-y-3">
                    <div className="pb-3 border-b border-[#F1F5F9]">
                      <div className="text-sm font-semibold text-[#0F172A]">
                        Re: Updated vendor pickup schedule
                      </div>
                      <div className="mt-1 text-xs text-[#64748B]">
                        From: ananya.verma@harborfreight.example
                      </div>
                    </div>
                    <div className="space-y-3 text-[13px] leading-relaxed text-[#334155]">
                      <p>Hi team,</p>
                      <p>
                        Our coordinator will be at Gate 4 by 2:30 PM. You can reach him on{' '}
                        {renderClickableToken('91234 56789', 'Coordinator mobile')} before arrival.
                      </p>
                      <p>
                        For UK customs confirmation, please message{' '}
                        {renderClickableToken('+44 7700 900123', 'UK phone number')}.
                      </p>
                    </div>
                  </div>
                )}

                {/* Sample Screen 3: Notes */}
                {device.activeSampleApp === 'notes' && (
                  <div className="bg-[#FFFDF5] rounded-2xl border border-[#EDE5CC] p-4 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-[#EDE5CC]">
                      <span className="text-sm font-semibold text-[#0F172A]">Weekend Errands</span>
                      <span className="text-[11px] text-[#64748B]">Saved today</span>
                    </div>
                    <ul className="space-y-3 text-[13px] text-[#334155]">
                      <li className="flex items-center justify-between gap-2">
                        <span>Electrician (Karthik)</span>
                        {renderClickableToken('98450 88210')}
                      </li>
                      <li className="flex items-center justify-between gap-2">
                        <span>Veterinary Clinic</span>
                        {renderClickableToken('099001 44556')}
                      </li>
                      <li className="flex items-center justify-between gap-2">
                        <span>Airport Shuttle</span>
                        {renderClickableToken('+971 50 123 4567')}
                      </li>
                      <li className="flex items-center justify-between gap-2">
                        <span>Order Ref (invalid)</span>
                        {renderClickableToken('ORD-918')}
                      </li>
                    </ul>
                  </div>
                )}

                {/* Sample Screen 4: Custom Text */}
                {device.activeSampleApp === 'custom' && (
                  <div className="bg-white rounded-2xl border border-[#E2E6EC] p-4 space-y-3">
                    <label htmlFor="custom-phone-input" className="block text-xs font-medium text-[#475569]">
                      Paste any message or phone number, highlight it, and update the floating pill
                    </label>
                    <textarea
                      id="custom-phone-input"
                      ref={customTextareaRef}
                      rows={5}
                      value={device.customText}
                      onChange={(e) => onUpdateDevice({ ...device, customText: e.target.value })}
                      className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 text-[13px] font-mono text-[#0F172A] leading-relaxed resize-none"
                    />
                    <button
                      type="button"
                      onClick={handleProcessCustomSelection}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold transition-colors cursor-pointer min-h-[44px]"
                    >
                      Select number
                    </button>
                  </div>
                )}

                {/* Intent Launch Confirmation Sheet */}
                {launchedIntent && (
                  <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[1px] flex items-end">
                    <div
                      role="dialog"
                      aria-modal="true"
                      aria-label="Simulated Android intent launched"
                      className="w-full bg-white text-[#0F172A] rounded-t-3xl p-5 shadow-2xl animate-sheet-enter space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-9 h-9 rounded-xl flex items-center justify-center"
                            style={{
                              backgroundColor: ACTION_META[launchedIntent.action].bgTint,
                              color: ACTION_META[launchedIntent.action].color,
                            }}
                          >
                            <ActionGlyph action={launchedIntent.action} size={18} />
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-[#0F172A]">
                              Opening {launchedIntent.displayLabel} directly
                            </div>
                            <div className="text-[11px] text-[#64748B]">
                              Single-tap launch · Logged to recent history
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setLaunchedIntent(null)}
                          aria-label="Close intent preview"
                          className="p-2 rounded-full text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 cursor-pointer"
                        >
                          <X size={16} />
                        </button>
                      </div>

                      <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E6EC] p-3 space-y-2 text-[11px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#64748B]">Action</span>
                          <span className="font-mono font-medium text-[#0F172A]">{launchedIntent.intentAction}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#64748B]">Target package</span>
                          <span className="font-mono font-medium text-[#0F172A]">
                            {launchedIntent.targetPackage ?? 'System default'}
                          </span>
                        </div>
                        <div className="pt-2 border-t border-[#E2E6EC]">
                          <div className="text-[#64748B] mb-1">Resolved URI</div>
                          <div className="font-mono text-[10.5px] text-[#0F766E] break-all leading-relaxed">
                            {launchedIntent.uri}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(launchedIntent.uri, 'Android URI')}
                          className="py-2.5 px-3 rounded-xl border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px]"
                        >
                          {lastCopied === 'Android URI' ? <Check size={14} /> : <Copy size={14} />}
                          <span>{lastCopied === 'Android URI' ? 'Copied' : 'Copy URI'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setLaunchedIntent(null)}
                          className="py-2.5 px-3 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-xs font-medium text-white cursor-pointer min-h-[44px]"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Android Navigation Gesture Bar */}
              <div
                className={`py-2.5 flex items-center justify-center border-t ${
                  isDarkScreen ? 'bg-[#090B0E] border-white/10' : 'bg-white border-[#F1F5F9]'
                }`}
              >
                <div
                  className={`w-28 h-1 rounded-full ${isDarkScreen ? 'bg-slate-600' : 'bg-slate-300'}`}
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Live Device & Quick Controls */}
        <div className="space-y-6">
          {/* Technical Reality Callout */}
          <section className="bg-white rounded-2xl border border-[#E2E6EC] p-5">
            <h2 className="text-sm font-semibold text-[#0F172A]">How this works on real Android phones</h2>
            <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
              Android locks down its built-in <span className="font-mono text-xs">FloatingToolbar</span> so third-party apps cannot reorder or inject colored icons directly beside the OS Call, Contact, and Message buttons. DirectBar solves this with a compact <strong>Inline Floating Bar</strong> (via Android Accessibility) that puts all 5 icons together in your exact order — plus one-tap <strong>WhatsApp</strong> and <strong>WhatsApp Business</strong> shortcuts in the overflow menu with zero popup.
            </p>
          </section>

          {/* Card 1: Simulated Installed Apps */}
          <section className="bg-white rounded-2xl border border-[#E2E6EC] p-6">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-[#0F172A]">Simulated installed apps</h2>
              <p className="mt-1 text-sm text-[#475569]">
                Uninstalled apps are automatically hidden from the floating pill and overflow menu. Call, Contact, and Message stay available.
              </p>
            </div>

            <div className="divide-y divide-[#F1F5F9]">
              <div className="py-3.5 flex items-center justify-between gap-4 first:pt-0">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: ACTION_META.whatsapp.bgTint, color: ACTION_META.whatsapp.color }}
                  >
                    <ActionGlyph action="whatsapp" size={20} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#0F172A]">WhatsApp</div>
                    <div className="text-xs font-mono text-[#64748B] truncate">com.whatsapp</div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={device.installedWhatsApp}
                  onClick={() => onUpdateDevice({ ...device, installedWhatsApp: !device.installedWhatsApp })}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                    device.installedWhatsApp ? 'bg-[#0F766E]' : 'bg-slate-300'
                  }`}
                >
                  <span className="sr-only">Toggle WhatsApp installed state</span>
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      device.installedWhatsApp ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4 last:pb-0">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: ACTION_META.whatsapp_business.bgTint,
                      color: ACTION_META.whatsapp_business.color,
                    }}
                  >
                    <ActionGlyph action="whatsapp_business" size={20} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#0F172A]">WhatsApp Business</div>
                    <div className="text-xs font-mono text-[#64748B] truncate">com.whatsapp.w4b</div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={device.installedWhatsAppBusiness}
                  onClick={() =>
                    onUpdateDevice({ ...device, installedWhatsAppBusiness: !device.installedWhatsAppBusiness })
                  }
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                    device.installedWhatsAppBusiness ? 'bg-[#0F766E]' : 'bg-slate-300'
                  }`}
                >
                  <span className="sr-only">Toggle WhatsApp Business installed state</span>
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      device.installedWhatsAppBusiness ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </section>

          {/* Card 2: Quick Action Icon Order & Visibility */}
          <section className="bg-white rounded-2xl border border-[#E2E6EC] p-6">
            <div className="flex items-center justify-between gap-4 mb-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Action icons &amp; order</h2>
                <p className="mt-1 text-sm text-[#475569]">
                  Show, hide, or reorder Call, Contact, Message, WhatsApp, and WhatsApp Business.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenConfigure}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] hover:text-[#115E59] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span>Full settings</span>
              </button>
            </div>

            <div className="mb-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onUpdateSettings({ ...settings, enabledActions: ['whatsapp'] });
                  onNotify('Showing WhatsApp only');
                }}
                className="px-2.5 py-1 rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] hover:border-[#0F766E]/40 text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
              >
                WhatsApp only
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateSettings({ ...settings, enabledActions: ['whatsapp', 'whatsapp_business'] });
                  onNotify('Showing WhatsApp & Business only');
                }}
                className="px-2.5 py-1 rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] hover:border-[#0F766E]/40 text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
              >
                WhatsApp + Business
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateSettings({
                    ...settings,
                    enabledActions: ['call', 'contact', 'sms', 'whatsapp', 'whatsapp_business'],
                  });
                  onNotify('Showing all 5 actions');
                }}
                className="px-2.5 py-1 rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] hover:border-[#0F766E]/40 text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
              >
                Show all
              </button>
            </div>

            <ol className="divide-y divide-[#F1F5F9]">
              {settings.iconOrder.map((action, index) => {
                const meta = ACTION_META[action];
                const isEnabled = settings.enabledActions.includes(action);
                const isVisible = visibleActions.includes(action);
                return (
                  <li
                    key={action}
                    className="py-2.5 flex items-center justify-between gap-3 first:pt-1 last:pb-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={() => toggleAction(action)}
                        aria-label={`Show ${meta.label}`}
                        className="h-4 w-4 accent-[#0F766E] cursor-pointer shrink-0"
                      />
                      <span className="text-xs font-mono text-[#64748B] w-4 tabular-nums">{index + 1}</span>
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: isVisible ? meta.bgTint : '#F1F5F9',
                          color: isVisible ? meta.color : '#94A3B8',
                        }}
                      >
                        <ActionGlyph action={action} size={16} />
                      </span>
                      <div className="min-w-0 flex items-center gap-2">
                        <span className={`text-sm font-medium truncate ${isVisible ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                          {meta.label}
                        </span>
                        {!isEnabled ? (
                          <span className="text-[11px] text-[#64748B] whitespace-nowrap">· Off</span>
                        ) : !isVisible ? (
                          <span className="text-[11px] text-[#64748B] whitespace-nowrap">· Not installed</span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveOrder(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${meta.label} up`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#475569] hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveOrder(index, 1)}
                        disabled={index === settings.iconOrder.length - 1}
                        aria-label={`Move ${meta.label} down`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#475569] hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowDown size={15} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Card 3: Quick Test Numbers */}
          <section className="bg-white rounded-2xl border border-[#E2E6EC] p-6">
            <h2 className="text-base font-semibold text-[#0F172A]">Quick test scenarios</h2>
            <p className="mt-1 text-sm text-[#475569]">
              Test how the inline pill handles local, zero-prefixed, international, and invalid text.
            </p>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {QUICK_TEST_NUMBERS.map((sample) => (
                <button
                  key={sample.value}
                  type="button"
                  onClick={() => handleSelectText(sample.value)}
                  className="text-left rounded-xl border border-[#E2E6EC] hover:border-[#0F766E]/40 hover:bg-[#F8FAFC] px-3.5 py-2.5 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-medium text-[#0F172A]">{sample.label}</div>
                  <div className="mt-0.5 font-mono text-xs text-[#0F766E] tabular-nums">{sample.value}</div>
                  <div className="mt-0.5 text-[11px] text-[#64748B]">{sample.hint}</div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
