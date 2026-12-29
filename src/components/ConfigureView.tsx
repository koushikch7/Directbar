import { useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical, RotateCcw } from 'lucide-react';
import { ActionType, AppSettings, SimulatedDevice } from '../types/directbar';
import { ACTION_META, COUNTRIES, DEFAULT_SETTINGS, MESSAGE_PRESETS } from '../data/constants';
import {
  buildAndroidIntent,
  cleanCountryCode,
  getVisibleActions,
  parsePhoneNumber,
} from '../lib/phoneEngine';
import { ActionGlyph } from './ActionIcons';

interface ConfigureViewProps {
  settings: AppSettings;
  device: SimulatedDevice;
  onUpdateSettings: (next: AppSettings) => void;
  onUpdateDevice: (next: SimulatedDevice) => void;
  onNotify: (text: string, tone?: 'success' | 'info') => void;
}

export function ConfigureView({
  settings,
  device,
  onUpdateSettings,
  onUpdateDevice,
  onNotify,
}: ConfigureViewProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [testerInput, setTesterInput] = useState<string>('098765 43210');

  const visibleActions = getVisibleActions(settings.iconOrder, device);
  const testerResult = parsePhoneNumber(testerInput, settings);
  const sampleWaIntent = testerResult.valid
    ? buildAndroidIntent(
        device.installedWhatsApp ? 'whatsapp' : 'whatsapp_business',
        testerResult,
        settings
      )
    : null;

  const reorder = (from: number, to: number) => {
    if (from === to || to < 0 || to >= settings.iconOrder.length) return;
    const next = [...settings.iconOrder];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onUpdateSettings({ ...settings, iconOrder: next });
  };

  const handleDrop = (targetIdx: number) => {
    if (dragIndex !== null && dragIndex !== targetIdx) {
      reorder(dragIndex, targetIdx);
      onNotify('Updated action icon order');
    }
    setDragIndex(null);
    setDropIndex(null);
  };

  const handleCountrySelect = (dialCode: string) => {
    onUpdateSettings({ ...settings, defaultCountryCode: cleanCountryCode(dialCode) || '91' });
  };

  const handleInsertNumberToken = () => {
    const nextMsg = settings.starterMessage
      ? `${settings.starterMessage.trim()} {number}`
      : 'Hi, I am reaching out regarding {number}.';
    onUpdateSettings({ ...settings, starterMessage: nextMsg });
  };

  const matchingCountry = COUNTRIES.find((c) => c.dialCode === settings.defaultCountryCode);

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] text-balance">
            Configure DirectBar
          </h1>
          <p className="mt-2 text-[15px] text-[#475569] max-w-2xl leading-relaxed">
            Every change saves automatically in your browser and is pre-loaded into your downloadable Android Studio project.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onUpdateSettings(DEFAULT_SETTINGS);
            onNotify('Reset configuration to defaults');
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>Reset defaults</span>
        </button>
      </div>

      {/* Live Preview Bar */}
      <section className="bg-white rounded-2xl border border-[#E2E6EC] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Live floating bar preview</h2>
            <p className="mt-0.5 text-sm text-[#475569]">
              Matches what appears on Android when you highlight a number and tap DirectBar.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => onUpdateDevice({ ...device, installedWhatsApp: !device.installedWhatsApp })}
              className={`px-3 py-1.5 rounded-lg border font-medium whitespace-nowrap transition-colors cursor-pointer ${
                device.installedWhatsApp
                  ? 'border-[#0F766E]/40 bg-[#F0FDFA] text-[#0F766E]'
                  : 'border-[#E2E6EC] bg-[#F8FAFC] text-[#64748B]'
              }`}
            >
              WhatsApp: {device.installedWhatsApp ? 'Installed' : 'Hidden'}
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateDevice({ ...device, installedWhatsAppBusiness: !device.installedWhatsAppBusiness })
              }
              className={`px-3 py-1.5 rounded-lg border font-medium whitespace-nowrap transition-colors cursor-pointer ${
                device.installedWhatsAppBusiness
                  ? 'border-[#0F766E]/40 bg-[#F0FDFA] text-[#0F766E]'
                  : 'border-[#E2E6EC] bg-[#F8FAFC] text-[#64748B]'
              }`}
            >
              Business: {device.installedWhatsAppBusiness ? 'Installed' : 'Hidden'}
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F6F7F9] border border-[#E2E6EC] p-6 flex flex-col items-center">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-md shadow-slate-900/5 border border-[#E2E6EC] p-5">
            <div className="text-center font-mono text-sm font-semibold text-[#0F172A] tabular-nums mb-4">
              {testerResult.valid ? testerResult.e164 : '+919876543210'}
            </div>
            <div
              className="grid gap-2"
              style={{ gridTemplateColumns: `repeat(${visibleActions.length}, minmax(0, 1fr))` }}
            >
              {visibleActions.map((action) => {
                const meta = ACTION_META[action];
                return (
                  <div key={action} className="flex flex-col items-center py-2">
                    <span
                      className="w-12 h-12 rounded-2xl flex items-center justify-center"
                      style={{ backgroundColor: meta.bgTint, color: meta.color }}
                    >
                      <ActionGlyph action={action} size={22} />
                    </span>
                    <span className="mt-2 text-xs font-medium text-[#0F172A] whitespace-nowrap">
                      {meta.shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Drag & Drop Icon Order */}
      <section className="bg-white rounded-2xl border border-[#E2E6EC] p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[#0F172A]">Action icon order</h2>
          <p className="mt-1 text-sm text-[#475569]">
            Drag rows or use the arrow buttons to set your preferred display sequence from left to right.
          </p>
        </div>

        <ul className="space-y-2">
          {settings.iconOrder.map((action: ActionType, index: number) => {
            const meta = ACTION_META[action];
            const isDragging = dragIndex === index;
            const isDropTarget = dropIndex === index && dragIndex !== index;
            const isInstalled = visibleActions.includes(action);

            return (
              <li
                key={action}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropIndex(index);
                }}
                onDragLeave={() => setDropIndex(null)}
                onDrop={() => handleDrop(index)}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDropIndex(null);
                }}
                className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 transition-all cursor-grab active:cursor-grabbing ${
                  isDragging
                    ? 'opacity-50 border-[#0F766E] bg-[#F0FDFA]'
                    : isDropTarget
                    ? 'border-[#0F766E] bg-[#F8FAFC]'
                    : 'border-[#E2E6EC] bg-white hover:border-[#CBD5E1]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GripVertical size={18} className="text-[#94A3B8] shrink-0" aria-hidden="true" />
                  <span className="font-mono text-xs text-[#64748B] w-5 tabular-nums">
                    {index + 1}.
                  </span>
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isInstalled ? meta.bgTint : '#F1F5F9',
                      color: isInstalled ? meta.color : '#94A3B8',
                    }}
                  >
                    <ActionGlyph action={action} size={18} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                      <span>{meta.label}</span>
                      {meta.requiresInstallCheck && (
                        <span className="text-xs font-normal text-[#64748B]">
                          · {isInstalled ? 'Installed' : 'Hidden (not installed)'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#64748B] truncate">
                      {meta.description}
                      {meta.androidPackage ? ` (${meta.androidPackage})` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => reorder(index, index - 1)}
                    disabled={index === 0}
                    aria-label={`Move ${meta.label} earlier`}
                    className="w-9 h-9 rounded-lg border border-[#E2E6EC] flex items-center justify-center text-[#475569] hover:bg-slate-50 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => reorder(index, index + 1)}
                    disabled={index === settings.iconOrder.length - 1}
                    aria-label={`Move ${meta.label} later`}
                    className="w-9 h-9 rounded-lg border border-[#E2E6EC] flex items-center justify-center text-[#475569] hover:bg-slate-50 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowDown size={15} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Country Code & Normalization Rules */}
      <section className="bg-white rounded-2xl border border-[#E2E6EC] p-6 space-y-6">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">Default country code &amp; number cleanup</h2>
          <p className="mt-1 text-sm text-[#475569]">
            Applied automatically whenever a highlighted mobile number does not already include a leading <span className="font-mono">+</span> or <span className="font-mono">00</span> international prefix.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="country-preset" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              Country preset
            </label>
            <select
              id="country-preset"
              value={matchingCountry?.dialCode ?? ''}
              onChange={(e) => {
                if (e.target.value) handleCountrySelect(e.target.value);
              }}
              className="w-full h-11 rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
            >
              <option value="">Custom code (+{settings.defaultCountryCode})</option>
              {COUNTRIES.map((country) => (
                <option key={country.iso} value={country.dialCode}>
                  {country.name} (+{country.dialCode})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="custom-dial-code" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              Dial code (digits only)
            </label>
            <div className="flex items-center h-11 rounded-xl border border-[#CBD5E1] bg-white overflow-hidden">
              <span className="px-3.5 text-sm font-mono font-medium text-[#64748B] bg-[#F8FAFC] h-full flex items-center border-r border-[#E2E6EC]">
                +
              </span>
              <input
                id="custom-dial-code"
                type="text"
                inputMode="numeric"
                value={settings.defaultCountryCode}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    defaultCountryCode: cleanCountryCode(e.target.value),
                  })
                }
                placeholder="91"
                className="flex-1 h-full px-3 text-sm font-mono text-[#0F172A] outline-none tabular-nums"
              />
            </div>
          </div>
        </div>

        <label className="flex items-start justify-between gap-4 pt-4 border-t border-[#F1F5F9] cursor-pointer">
          <div>
            <div className="text-sm font-medium text-[#0F172A]">Strip leading trunk zero</div>
            <div className="text-xs text-[#64748B] mt-0.5">
              Converts local numbers like <span className="font-mono">098765 43210</span> into <span className="font-mono">+{settings.defaultCountryCode || '91'}9876543210</span>.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.stripTrunkZero}
            onChange={(e) => onUpdateSettings({ ...settings, stripTrunkZero: e.target.checked })}
            className="mt-1 h-4 w-4 accent-[#0F766E] cursor-pointer"
          />
        </label>

        {/* Live Normalization Tester */}
        <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E6EC] p-4 space-y-3">
          <label htmlFor="normalization-tester" className="block text-xs font-medium text-[#475569]">
            Test phone number normalization
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
            <input
              id="normalization-tester"
              type="text"
              value={testerInput}
              onChange={(e) => setTesterInput(e.target.value)}
              placeholder="Paste any raw phone number"
              className="h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm font-mono text-[#0F172A] tabular-nums"
            />
            <div className="text-sm">
              <span className="text-xs text-[#64748B] mr-2">Result:</span>
              {testerResult.valid ? (
                <span className="font-mono font-semibold text-[#0F766E] tabular-nums">{testerResult.e164}</span>
              ) : (
                <span className="text-xs font-medium text-amber-700">{testerResult.error}</span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Starter Message Template */}
      <section className="bg-white rounded-2xl border border-[#E2E6EC] p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">Starter message template</h2>
          <p className="mt-1 text-sm text-[#475569]">
            Optional pre-filled greeting included when opening WhatsApp or WhatsApp Business direct chats. Leave blank to open an empty chat box.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {MESSAGE_PRESETS.map((preset) => {
            const active = settings.starterMessage === preset.text;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, starterMessage: preset.text })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                    : 'border-[#E2E6EC] bg-white text-[#475569] hover:bg-slate-50'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="starter-message" className="text-sm font-medium text-[#0F172A]">
              Message text
            </label>
            <button
              type="button"
              onClick={handleInsertNumberToken}
              className="text-xs font-medium text-[#0F766E] hover:text-[#115E59] cursor-pointer"
            >
              Insert {'{number}'}
            </button>
          </div>
          <textarea
            id="starter-message"
            rows={3}
            value={settings.starterMessage}
            onChange={(e) => onUpdateSettings({ ...settings, starterMessage: e.target.value })}
            placeholder="Hi, I am reaching out regarding..."
            className="w-full rounded-xl border border-[#CBD5E1] bg-white p-3 text-sm text-[#0F172A] leading-relaxed"
          />
        </div>

        <label className="flex items-start justify-between gap-4 pt-3 border-t border-[#F1F5F9] cursor-pointer">
          <div>
            <div className="text-sm font-medium text-[#0F172A]">Also pre-fill starter message in SMS</div>
            <div className="text-xs text-[#64748B] mt-0.5">
              Passes the resolved message as the SMS body extra when launching the messaging app.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.includeMessageInSms}
            onChange={(e) => onUpdateSettings({ ...settings, includeMessageInSms: e.target.checked })}
            className="mt-1 h-4 w-4 accent-[#0F766E] cursor-pointer"
          />
        </label>

        {sampleWaIntent && (
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E6EC] p-3.5">
            <div className="text-xs text-[#64748B] mb-1">Preview direct-chat URI</div>
            <div className="font-mono text-xs text-[#0F766E] break-all leading-relaxed">
              {sampleWaIntent.uri}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
