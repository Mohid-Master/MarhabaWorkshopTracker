import React from 'react';
import { LayoutDashboard, Users, Receipt, Layers, Hammer, FileText } from 'lucide-react';

export type TabType = 'dashboard' | 'attendance' | 'expenses' | 'ledger' | 'production' | 'reports' | 'notes';

interface BottomNavProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  debtAlertCount?: number;
  inProgressItemsCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onTabChange,
  debtAlertCount = 0,
  inProgressItemsCount = 0,
}) => {
  const tabs = [
    { id: 'dashboard' as TabType, label: 'Dash', icon: LayoutDashboard },
    { id: 'attendance' as TabType, label: 'Workers', icon: Users },
    { id: 'expenses' as TabType, label: 'Expenses', icon: Receipt },
    {
      id: 'ledger' as TabType,
      label: 'Ledger',
      icon: Layers,
      badge: debtAlertCount > 0 ? debtAlertCount : undefined,
      badgeColor: 'bg-rose-500',
    },
    {
      id: 'production' as TabType,
      label: 'Prod',
      icon: Hammer,
      badge: inProgressItemsCount > 0 ? inProgressItemsCount : undefined,
      badgeColor: 'bg-indigo-600',
    },
    { id: 'reports' as TabType, label: 'Reports', icon: FileText },
    { id: 'notes' as TabType, label: 'Notes', icon: FileText },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-sm px-2 py-2">
      <div className="max-w-md mx-auto flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex-1 flex flex-col items-center justify-center py-1 px-2 rounded-lg transition-colors cursor-pointer ${
                isActive
                  ? 'text-indigo-600 font-bold bg-indigo-50/70'
                  : 'text-slate-400 hover:text-slate-700 font-medium'
              }`}
            >
              <div className="relative">
                <Icon
                  className={`w-4 h-4 transition-transform ${
                    isActive ? 'scale-110' : ''
                  }`}
                />
                {tab.badge !== undefined && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center ${tab.badgeColor}`}
                  >
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] uppercase font-bold tracking-wider mt-1 leading-none">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
