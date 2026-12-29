import { useMemo, useState } from 'react';
import { Copy, Play, Search, Trash2 } from 'lucide-react';
import { ActionType, HistoryEntry } from '../types/directbar';
import { ACTION_META } from '../data/constants';
import { formatExactTimestamp, formatRelativeTime } from '../lib/phoneEngine';
import { ActionGlyph } from './ActionIcons';

interface HistoryViewProps {
  entries: HistoryEntry[];
  onRelaunch: (number: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onNotify: (text: string, tone?: 'success' | 'info') => void;
  onGoToSimulator: () => void;
}

const FILTER_OPTIONS: Array<{ id: 'all' | ActionType; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'call', label: 'Call' },
  { id: 'contact', label: 'Contact' },
  { id: 'sms', label: 'Message' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'whatsapp_business', label: 'Business' },
];

export function HistoryView({
  entries,
  onRelaunch,
  onDelete,
  onClearAll,
  onNotify,
  onGoToSimulator,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | ActionType>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filter !== 'all' && entry.action !== filter) return false;
      if (!q) return true;
      return (
        entry.normalizedNumber.toLowerCase().includes(q) ||
        entry.rawText.toLowerCase().includes(q) ||
        entry.messageSent.toLowerCase().includes(q) ||
        ACTION_META[entry.action].label.toLowerCase().includes(q)
      );
    });
  }, [entries, filter, query]);

  const handleCopy = async (num: string) => {
    try {
      await navigator.clipboard.writeText(num);
    } catch {
      // Ignore clipboard restriction
    }
    onNotify(`Copied ${num}`);
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            Recent direct chats
          </h1>
          <p className="mt-2 text-[15px] text-[#475569]">
            Stored locally on this device. Relaunch any number directly inside the simulator.
          </p>
        </div>

        {entries.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            {confirmClear ? (
              <>
                <span className="text-xs text-[#475569]">Clear all {entries.length} entries?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] cursor-pointer whitespace-nowrap min-h-[40px]"
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Clear history</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-[#E2E6EC] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search number or message"
            aria-label="Search recent direct chats"
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-sm text-[#0F172A]"
          />
        </div>

        <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-lg overflow-x-auto thin-scroll">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* History Table or Empty State */}
      {entries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E6EC] py-16 px-6 text-center">
          <h2 className="text-base font-semibold text-[#0F172A]">No recent direct chats yet</h2>
          <p className="mt-1.5 text-sm text-[#64748B] max-w-md mx-auto">
            Select any phone number in the Simulator and tap Call, SMS, WhatsApp, or WhatsApp Business to record it here.
          </p>
          <button
            type="button"
            onClick={onGoToSimulator}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-medium cursor-pointer"
          >
            Open Simulator
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E6EC] py-12 px-6 text-center">
          <p className="text-sm text-[#475569]">No history entries match your current filter.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
            className="mt-3 text-xs font-medium text-[#0F766E] hover:text-[#115E59] cursor-pointer"
          >
            Reset search &amp; filter
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E2E6EC] overflow-hidden">
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6EC] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                  <th className="py-3 px-4 whitespace-nowrap">Phone number</th>
                  <th className="py-3 px-4 whitespace-nowrap">Action</th>
                  <th className="py-3 px-4 whitespace-nowrap">Message / Target</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">When</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {filtered.map((entry) => {
                  const meta = ACTION_META[entry.action];
                  return (
                    <tr key={entry.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-medium text-[#0F172A] tabular-nums">
                          {entry.normalizedNumber}
                        </div>
                        {entry.rawText !== entry.normalizedNumber && (
                          <div className="text-xs font-mono text-[#64748B] tabular-nums">
                            Selected: {entry.rawText}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <span style={{ color: meta.color }}>
                            <ActionGlyph action={entry.action} size={16} />
                          </span>
                          <span className="text-[#0F172A] font-medium">{meta.label}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 max-w-[260px]">
                        <div className="text-xs text-[#475569] truncate">
                          {entry.messageSent
                            ? entry.messageSent
                            : entry.targetPackage
                            ? entry.targetPackage
                            : 'System default handler'}
                        </div>
                      </td>
                      <td
                        className="py-3.5 px-4 whitespace-nowrap text-right text-xs text-[#64748B] tabular-nums"
                        title={formatExactTimestamp(entry.timestamp)}
                      >
                        {formatRelativeTime(entry.timestamp)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onRelaunch(entry.normalizedNumber)}
                            title="Relaunch in simulator"
                            aria-label={`Relaunch ${entry.normalizedNumber} in simulator`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0F766E] hover:bg-[#F0FDFA] cursor-pointer"
                          >
                            <Play size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(entry.normalizedNumber)}
                            title="Copy number"
                            aria-label={`Copy ${entry.normalizedNumber}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#475569] hover:bg-slate-100 cursor-pointer"
                          >
                            <Copy size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(entry.id)}
                            title="Delete entry"
                            aria-label={`Delete ${entry.normalizedNumber}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
