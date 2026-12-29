/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppSettings, HistoryEntry, NavTab, SimulatedDevice } from './types/directbar';
import {
  loadDevice,
  loadHistory,
  loadSettings,
  saveDevice,
  saveHistory,
  saveSettings,
} from './lib/storage';
import { downloadProjectZip } from './lib/androidProjectGenerator';
import { TopBar } from './components/TopBar';
import { SimulatorView } from './components/SimulatorView';
import { ConfigureView } from './components/ConfigureView';
import { HistoryView } from './components/HistoryView';
import { AndroidProjectView } from './components/AndroidProjectView';
import { Toast, ToastMessage } from './components/Toast';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('simulator');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [device, setDevice] = useState<SimulatedDevice>(() => loadDevice());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [pendingRelaunch, setPendingRelaunch] = useState<{ number: string; token: number } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveDevice(device);
  }, [device]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const notify = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const handleRecordHistory = useCallback((entry: HistoryEntry) => {
    setHistory((prev) => [entry, ...prev].slice(0, 100));
  }, []);

  const handleDeleteHistory = useCallback(
    (id: string) => {
      setHistory((prev) => prev.filter((item) => item.id !== id));
      notify('Removed history entry', 'info');
    },
    [notify]
  );

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    notify('Cleared recent history', 'info');
  }, [notify]);

  const handleRelaunch = useCallback((number: string) => {
    setActiveTab('simulator');
    setPendingRelaunch({ number, token: Date.now() });
  }, []);

  const handleDownloadProject = useCallback(async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const count = await downloadProjectZip(settings);
      notify(`Downloaded DirectBar-Android.zip (${count} files)`);
    } catch {
      notify('Unable to generate ZIP archive. Please try again.', 'info');
    } finally {
      setIsDownloading(false);
    }
  }, [isDownloading, notify, settings]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#0F172A]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onDownloadProject={handleDownloadProject}
        isDownloading={isDownloading}
      />

      <main className="flex-1">
        {activeTab === 'simulator' && (
          <SimulatorView
            settings={settings}
            device={device}
            onUpdateSettings={setSettings}
            onUpdateDevice={setDevice}
            onRecordHistory={handleRecordHistory}
            onNotify={notify}
            onOpenConfigure={() => setActiveTab('configure')}
            pendingRelaunch={pendingRelaunch}
          />
        )}

        {activeTab === 'configure' && (
          <ConfigureView
            settings={settings}
            device={device}
            onUpdateSettings={setSettings}
            onUpdateDevice={setDevice}
            onNotify={notify}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            entries={history}
            onRelaunch={handleRelaunch}
            onDelete={handleDeleteHistory}
            onClearAll={handleClearHistory}
            onNotify={notify}
            onGoToSimulator={() => setActiveTab('simulator')}
          />
        )}

        {activeTab === 'project' && (
          <AndroidProjectView
            settings={settings}
            onDownloadProject={handleDownloadProject}
            isDownloading={isDownloading}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E6EC] bg-white mt-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>DirectBar · Android 6.0+ text-selection action bar studio</span>
          <span>Local-only preferences &amp; history · Zero external tracking</span>
        </div>
      </footer>

      <Toast toast={toast} />
    </div>
  );
}
