import { Download } from 'lucide-react';
import { NavTab } from '../types/directbar';

interface TopBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onDownloadProject: () => void;
  isDownloading: boolean;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'simulator', label: 'Simulator' },
  { id: 'configure', label: 'Configure' },
  { id: 'history', label: 'History' },
  { id: 'project', label: 'Android Project' },
];

export function TopBar({ activeTab, onSelectTab, onDownloadProject, isDownloading }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E6EC]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('simulator')}
          className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          DirectBar
        </button>

        {/* Zone 2: 4 single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#0F766E]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0F766E]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <button
          type="button"
          onClick={onDownloadProject}
          disabled={isDownloading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[40px]"
        >
          <Download size={16} aria-hidden="true" />
          <span>{isDownloading ? 'Packaging…' : 'Download Project'}</span>
        </button>
      </div>

      {/* Compact mobile nav strip (keeps total sticky height <= 15% on mobile) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden flex items-center justify-between px-4 border-t border-[#E2E6EC] bg-white overflow-x-auto thin-scroll"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative py-2.5 px-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[44px] ${
                isActive ? 'text-[#0F766E]' : 'text-[#475569]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#0F766E]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
