import React, { useRef, useState } from 'react';
import { Hammer, Download, Upload, Settings, ShieldCheck, Check, AlertTriangle, X } from 'lucide-react';
import { AppSettings, AppState } from '../types';
import { exportBackupJSON, parseAndValidateBackupJSON } from '../lib/storage';

interface NavbarProps {
  settings: AppSettings;
  state: AppState;
  onOpenBackup: () => void;
  onOpenSettings: () => void;
  onRestoreState: (newState: AppState) => void;
  activeTab: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  settings,
  state,
  onOpenBackup,
  onOpenSettings,
  onRestoreState,
  activeTab,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImportState, setPendingImportState] = useState<AppState | null>(null);
  const [importFileName, setImportFileName] = useState<string>('');
  const [importError, setImportError] = useState<string | null>(null);

  const handleDirectExport = () => {
    exportBackupJSON(state);
  };

  const handleDirectImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setImportError(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const validState = parseAndValidateBackupJSON(content);
        setPendingImportState(validState);
      } catch (err: any) {
        setImportError(
          err.message || 'Failed to parse JSON backup file. Please verify it is a valid workshop export.'
        );
      }
    };
    reader.onerror = () => {
      setImportError('Failed to read selected file.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmImport = () => {
    if (pendingImportState) {
      onRestoreState(pendingImportState);
      setPendingImportState(null);
      setImportFileName('');
      alert('Workshop database JSON imported successfully!');
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between shadow-2xs">
        <div className="max-w-6xl w-full mx-auto flex items-center justify-between">
          {/* Brand Mark & Title */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-md flex items-center justify-center text-white font-bold text-sm shadow-xs">
              <Hammer className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 leading-none">
                  {settings.shopName || 'Marhaba Workshop'}
                </h1>
                <span className="text-slate-400 font-normal text-xs hidden sm:inline">
                  / Operations Dashboard
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-normal mt-0.5">
                Local Storage Engine
              </p>
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:flex items-center gap-2 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
              <div className={`w-2 h-2 rounded-full ${settings.notificationsEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-emerald-400'}`} />
              <span className="text-xs font-medium text-emerald-700">Local Active</span>
            </div>

            {/* Quick One-Click JSON Export */}
            <button
              onClick={handleDirectExport}
              id="btn-nav-export"
              className="flex items-center gap-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 px-2.5 py-1.5 rounded-md transition-colors border border-slate-200 cursor-pointer"
              title="Export full app JSON backup"
            >
              <Download className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden xs:inline">JSON Export</span>
            </button>

            {/* Quick One-Click JSON Import */}
            <button
              onClick={() => fileInputRef.current?.click()}
              id="btn-nav-import"
              className="flex items-center gap-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1.5 rounded-md transition-colors border border-indigo-700 cursor-pointer shadow-xs"
              title="Import full app JSON backup file"
            >
              <Upload className="w-3.5 h-3.5 text-white" />
              <span className="hidden xs:inline">JSON Import</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleDirectImport}
              className="hidden"
            />

            <button
              onClick={onOpenBackup}
              id="btn-nav-backup"
              className="p-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors border border-slate-200 cursor-pointer"
              title="Database Backup & Sync Menu"
            >
              <ShieldCheck className="w-4 h-4 text-slate-600" />
            </button>

            <button
              onClick={onOpenSettings}
              id="btn-nav-settings"
              className="p-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors border border-slate-200 cursor-pointer"
              title="Workshop Settings"
            >
              <Settings className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>
      </header>

      {/* Direct Navbar JSON Import Confirmation Modal */}
      {(pendingImportState || importError) && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-base text-slate-900">
                  {importError ? 'JSON Import Error' : 'Confirm Workshop Data Import'}
                </h3>
              </div>
              <button
                onClick={() => {
                  setPendingImportState(null);
                  setImportError(null);
                }}
                className="p-1 rounded bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {importError ? (
              <div className="space-y-3">
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Parsing Failed</span>
                    <span>{importError}</span>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={() => setImportError(null)}
                    className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : pendingImportState ? (
              <div className="space-y-4">
                <p className="text-xs text-slate-600">
                  Found valid workshop backup in <span className="font-bold text-slate-900">{importFileName}</span>. Importing will replace current active local storage database state.
                </p>

                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Workers</span>
                    <span className="font-bold text-slate-900 text-sm">{pendingImportState.workers.length} registered</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Attendance Logs</span>
                    <span className="font-bold text-slate-900 text-sm">{pendingImportState.attendanceLogs.length} records</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Suppliers</span>
                    <span className="font-bold text-slate-900 text-sm">{pendingImportState.suppliers.length} vendors</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Expenses</span>
                    <span className="font-bold text-slate-900 text-sm">{(pendingImportState.workshopExpenses || []).length} logs</span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => setPendingImportState(null)}
                    className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmImport}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Confirm & Apply Import</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </>
  );
};

