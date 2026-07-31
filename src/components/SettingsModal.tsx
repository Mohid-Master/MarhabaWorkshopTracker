import React, { useState } from 'react';
import { Settings, Bell, X, Check, DollarSign, Clock, Shield } from 'lucide-react';
import { AppSettings } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSaveSettings: (newSettings: AppSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
}) => {
  const [formSettings, setFormSettings] = useState<AppSettings>(settings);
  const [notifStatus, setNotifStatus] = useState<string>('');

  if (!isOpen) return null;

  const handleToggleNotifications = async () => {
    if (!('Notification' in window)) {
      setNotifStatus('Web Notifications are not supported in this browser.');
      return;
    }

    if (Notification.permission === 'granted') {
      const next = !formSettings.notificationsEnabled;
      setFormSettings((prev) => ({ ...prev, notificationsEnabled: next }));
      if (next) {
        new Notification('Marhaba Workshop', {
          body: 'Local operational reminders are active.',
        });
        setNotifStatus('Notifications enabled!');
      } else {
        setNotifStatus('Notifications paused.');
      }
    } else {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        setFormSettings((prev) => ({ ...prev, notificationsEnabled: true }));
        new Notification('Marhaba Workshop', {
          body: 'Local operational reminders activated successfully!',
        });
        setNotifStatus('Notification permission granted.');
      } else {
        setFormSettings((prev) => ({ ...prev, notificationsEnabled: false }));
        setNotifStatus('Notification permission denied by browser.');
      }
    }
  };

  const handleSave = () => {
    onSaveSettings(formSettings);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl p-5 sm:p-6 shadow-xl space-y-4 relative animate-in fade-in zoom-in duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-md text-slate-400 hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-indigo-400 flex items-center justify-center font-bold">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-xl text-slate-900 tracking-tight">
              Workshop Operations Configuration
            </h3>
            <p className="text-xs text-slate-500">
              Tailor shop naming, currency symbols, debt limits, & reminders
            </p>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Workshop / Shop Title *
            </label>
            <input
              type="text"
              value={formSettings.shopName}
              onChange={(e) =>
                setFormSettings((prev) => ({ ...prev, shopName: e.target.value }))
              }
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900 focus:ring-1 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Currency Symbol
              </label>
              <input
                type="text"
                value={formSettings.currencySymbol}
                onChange={(e) =>
                  setFormSettings((prev) => ({
                    ...prev,
                    currencySymbol: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Supplier Debt Alert Threshold
              </label>
              <input
                type="number"
                value={formSettings.debtThreshold}
                onChange={(e) =>
                  setFormSettings((prev) => ({
                    ...prev,
                    debtThreshold: Number(e.target.value),
                  }))
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-rose-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              End-of-Day Attendance Reminder Time
            </label>
            <input
              type="time"
              value={formSettings.reminderTime}
              onChange={(e) =>
                setFormSettings((prev) => ({
                  ...prev,
                  reminderTime: e.target.value,
                }))
              }
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
            />
          </div>

          {/* Local Offline Notifications Section */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-semibold text-slate-900">
                  Local Offline Reminders
                </span>
              </div>

              <button
                type="button"
                onClick={handleToggleNotifications}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                  formSettings.notificationsEnabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                }`}
              >
                {formSettings.notificationsEnabled ? 'Active' : 'Enable'}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Triggers in-browser notifications for end-of-day attendance logging and alerts when supplier debts pass {formSettings.currencySymbol} {formSettings.debtThreshold.toLocaleString()}.
            </p>
            {notifStatus && (
              <div className="text-[10px] font-semibold text-indigo-600 italic">
                {notifStatus}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-3.5 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition shadow-xs cursor-pointer"
          >
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
};
