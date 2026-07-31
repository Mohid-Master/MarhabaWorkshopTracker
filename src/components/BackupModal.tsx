import React, { useState } from 'react';
import { Download, Upload, RefreshCw, AlertTriangle, X, CheckCircle2, ShieldCheck } from 'lucide-react';
import { AppState } from '../types';
import { exportBackupJSON, parseAndValidateBackupJSON } from '../lib/storage';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: AppState;
  onRestoreState: (newState: AppState) => void;
  onResetDemoData: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  onClose,
  state,
  onRestoreState,
  onResetDemoData,
}) => {
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleExport = () => {
    exportBackupJSON(state);
    setImportSuccess('JSON Backup file downloaded successfully.');
    setTimeout(() => setImportSuccess(null), 3500);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportSuccess(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const validState = parseAndValidateBackupJSON(content);
        
        if (
          confirm(
            `Import backup file containing ${validState.workers.length} workers, ${validState.suppliers.length} suppliers, and ${validState.productionItems.length} production items? This will replace current device data.`
          )
        ) {
          onRestoreState(validState);
          setImportSuccess('Workshop database imported successfully!');
          setTimeout(() => {
            setImportSuccess(null);
            onClose();
          }, 1500);
        }
      } catch (err: any) {
        setImportError(
          err.message || 'Failed to parse JSON file. Please ensure it is a valid Marhaba Workshop backup.'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 w-full max-w-lg rounded-2xl p-5 sm:p-6 shadow-xl space-y-5 animate-in fade-in zoom-in duration-200 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-md text-slate-400 hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-indigo-400 flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-xl text-slate-900 tracking-tight">
              Offline JSON Backup & Device Transfer
            </h3>
            <p className="text-xs text-slate-500">
              Seamless 100% offline database export and device-to-device migration
            </p>
          </div>
        </div>

        {/* Status Banners */}
        {importError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{importError}</span>
          </div>
        )}

        {importSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{importSuccess}</span>
          </div>
        )}

        {/* Database Stats Snippet */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1 text-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Current Local Device Storage Overview
          </div>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-2 pt-1 text-slate-900">
            <div>
              <span className="font-bold">{state.workers.length}</span> Workers
            </div>
            <div>
              <span className="font-bold">{state.suppliers.length}</span> Suppliers
            </div>
            <div>
              <span className="font-bold">{state.attendanceLogs.length}</span> Logs
            </div>
            <div>
              <span className="font-bold">{state.workerPayments?.length || 0}</span> Payouts
            </div>
            <div>
              <span className="font-bold">{state.productionItems.length}</span> Jobs
            </div>
            <div>
              <span className="font-bold">{state.notes?.length || 0}</span> Notes
            </div>
          </div>
        </div>

        {/* Main Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Export Button */}
          <button
            onClick={handleExport}
            id="btn-export-backup"
            className="p-4 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition shadow-xs flex flex-col items-start justify-between gap-3 text-left cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white group-hover:text-indigo-300 transition-colors">
                Export One-Click Backup
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Save `.json` snapshot file to your device or flash drive.
              </div>
            </div>
          </button>

          {/* Import File Button */}
          <label
            htmlFor="backup-file-upload"
            className="p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition shadow-xs flex flex-col items-start justify-between gap-3 text-left cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                Import JSON Backup
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Restore data from a saved `.json` file on a new device.
              </div>
            </div>
            <input
              id="backup-file-upload"
              type="file"
              accept=".json,application/json"
              onChange={handleFileImport}
              className="hidden"
            />
          </label>
        </div>

        {/* Reset / Demo Data Footer */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <button
            onClick={() => {
              if (confirm('Reset workshop database to factory sample demo state? All custom records will be replaced.')) {
                onResetDemoData();
                setImportSuccess('Loaded default demo sample data.');
                setTimeout(() => {
                  setImportSuccess(null);
                  onClose();
                }, 1200);
              }
            }}
            className="text-xs font-semibold text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reload Demo Sample Data
          </button>

          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
