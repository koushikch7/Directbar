import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileText } from 'lucide-react';
import { AppSettings } from '../types/directbar';
import { generateAndroidProjectFiles } from '../lib/androidProjectGenerator';

interface AndroidProjectViewProps {
  settings: AppSettings;
  onDownloadProject: () => void;
  isDownloading: boolean;
  onNotify: (text: string, tone?: 'success' | 'info') => void;
}

export function AndroidProjectView({
  settings,
  onDownloadProject,
  isDownloading,
  onNotify,
}: AndroidProjectViewProps) {
  const files = useMemo(() => generateAndroidProjectFiles(settings), [settings]);
  const [selectedPath, setSelectedPath] = useState<string>(
    'app/src/main/java/com/directbar/app/DirectBarAccessibilityService.kt'
  );
  const [copied, setCopied] = useState(false);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopyFile = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
    } catch {
      // Ignore clipboard restriction
    }
    setCopied(true);
    onNotify(`Copied ${activeFile.path}`);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            Android Studio project
          </h1>
          <p className="mt-2 text-[15px] text-[#475569] max-w-2xl leading-relaxed">
            Complete Kotlin project targeting Android 6.0 through Android 15 (API 23–35), pre-loaded with your current icon order ({settings.iconOrder.join(' · ')}), default code (+{settings.defaultCountryCode}), and starter message.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadProject}
          disabled={isDownloading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
        >
          <Download size={16} aria-hidden="true" />
          <span>{isDownloading ? 'Packaging ZIP…' : 'Download DirectBar-Android.zip'}</span>
        </button>
      </div>

      {/* File Explorer + Code Preview */}
      <div className="bg-white rounded-2xl border border-[#E2E6EC] overflow-hidden grid grid-cols-1 lg:grid-cols-[310px_1fr] min-h-[540px]">
        {/* File List Sidebar */}
        <aside className="border-b lg:border-b-0 lg:border-r border-[#E2E6EC] bg-[#F8FAFC] max-h-[300px] lg:max-h-[640px] overflow-y-auto thin-scroll">
          <div className="px-4 py-3 border-b border-[#E2E6EC] text-xs font-medium text-[#64748B]">
            Project files ({files.length})
          </div>
          <ul className="p-2 space-y-0.5">
            {files.map((file) => {
              const active = file.path === activeFile.path;
              const shortName = file.path.split('/').pop() ?? file.path;
              const dirPrefix = file.path.includes('/')
                ? file.path.slice(0, file.path.lastIndexOf('/'))
                : 'root';
              const Icon = file.language === 'markdown' ? FileText : FileCode2;

              return (
                <li key={file.path}>
                  <button
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`w-full text-left px-3 py-2 rounded-lg transition-colors cursor-pointer flex items-start gap-2.5 ${
                      active
                        ? 'bg-[#0F766E]/10 text-[#0F766E]'
                        : 'text-[#334155] hover:bg-white'
                    }`}
                  >
                    <Icon size={15} className="mt-0.5 shrink-0 opacity-80" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-medium truncate">{shortName}</span>
                        {file.highlightsSettings && (
                          <span className="text-[10px] text-[#0F766E] whitespace-nowrap shrink-0">
                            Synced
                          </span>
                        )}
                      </div>
                      <div className="text-[10.5px] font-mono text-[#64748B] truncate">{dirPrefix}</div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Code Viewer */}
        <div className="flex flex-col min-w-0">
          <div className="px-4 py-2.5 border-b border-[#E2E6EC] bg-white flex items-center justify-between gap-3">
            <span className="font-mono text-xs text-[#0F172A] truncate">{activeFile.path}</span>
            <button
              type="button"
              onClick={handleCopyFile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E6EC] hover:bg-slate-50 text-xs font-medium text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check size={14} className="text-[#0F766E]" /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy file'}</span>
            </button>
          </div>
          <pre className="flex-1 p-5 bg-[#0F172A] text-slate-100 font-mono text-xs leading-relaxed overflow-auto max-h-[580px] thin-scroll">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>

      {/* Concise 3-Step APK Guide */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-[#E2E6EC] p-5">
          <div className="text-xs font-semibold text-[#0F766E]">Step 1 · Fastest APK</div>
          <h2 className="mt-1 text-sm font-semibold text-[#0F172A]">Build APK in the cloud (no Studio needed)</h2>
          <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">
            Upload the extracted ZIP (including <span className="font-mono">.github/workflows/build-apk.yml</span>) to a GitHub repo. The <span className="font-medium">Actions</span> tab automatically builds and lets you download <span className="font-mono">app-debug.apk</span>.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E6EC] p-5">
          <div className="text-xs font-semibold text-[#0F766E]">Step 2 · Or Local Build</div>
          <h2 className="mt-1 text-sm font-semibold text-[#0F172A]">Open in Android Studio</h2>
          <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">
            Unzip <span className="font-mono">DirectBar-Android.zip</span>, open it in Android Studio, let Gradle sync, then run on your phone via USB Debugging or choose <span className="font-medium">Build &gt; Build APK(s)</span>.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E6EC] p-5">
          <div className="text-xs font-semibold text-[#0F766E]">Step 3 · Install &amp; Test</div>
          <h2 className="mt-1 text-sm font-semibold text-[#0F172A]">Highlight any number anywhere</h2>
          <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">
            Install <span className="font-mono">app-debug.apk</span> on any Android 6.0+ device. Select a phone number in Chrome, Gmail, or Notes and tap <span className="font-medium">DirectBar</span> in the floating selection menu.
          </p>
        </div>
      </section>
    </div>
  );
}
