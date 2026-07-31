import React from 'react';
import {
  Users,
  AlertTriangle,
  Hammer,
  Plus,
  ArrowRight,
  TrendingUp,
  DollarSign,
  Calendar,
  Layers,
  CheckCircle2,
  Clock,
  Download,
  FileText,
} from 'lucide-react';
import { AppState } from '../types';
import {
  formatCurrency,
  formatMonthDisplay,
  getLedgerMonthTotals,
} from '../lib/storage';

interface DashboardViewProps {
  state: AppState;
  onNavigate: (tab: 'attendance' | 'ledger' | 'production' | 'expenses' | 'reports') => void;
  onOpenQuickAttendance: () => void;
  onOpenQuickPurchase: () => void;
  onOpenQuickProduction: () => void;
  onOpenBackup: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onNavigate,
  onOpenQuickAttendance,
  onOpenQuickPurchase,
  onOpenQuickProduction,
  onOpenBackup,
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const currentMonthKey = todayStr.slice(0, 7);

  // 1. Worker KPIs
  const activeWorkers = state.workers.filter((w) => w.active);
  const todayLogs = state.attendanceLogs.filter((al) => al.date === todayStr);
  const presentTodayCount = todayLogs.length;

  // Current Month Wages Total (Daily + Contract)
  const currentMonthLogs = state.attendanceLogs.filter(
    (al) => al.date.slice(0, 7) === currentMonthKey
  );
  const currentMonthContractLogs = (state.contractWorkLogs || []).filter(
    (cl) => cl.date.slice(0, 7) === currentMonthKey
  );
  const totalMonthWages =
    currentMonthLogs.reduce((sum, log) => sum + (log.totalAmount || 0), 0) +
    currentMonthContractLogs.reduce((sum, cl) => sum + (cl.totalAmount || 0), 0);

  const currentMonthPayments = (state.workerPayments || []).filter(
    (p) => p.date.slice(0, 7) === currentMonthKey
  );
  const totalMonthPayments = currentMonthPayments.reduce(
    (sum, p) => sum + (p.amount || 0),
    0
  );
  const netLaborUnpaid = totalMonthWages - totalMonthPayments;

  // Workshop Expenses KPI
  const currentMonthExpenses = (state.workshopExpenses || []).filter(
    (e) => e.date.slice(0, 7) === currentMonthKey
  );
  const totalMonthExpenses = currentMonthExpenses.reduce(
    (sum, e) => sum + (e.amount || 0),
    0
  );

  // 2. Supplier Debt KPIs
  let totalSupplierDebt = 0;
  const suppliersWithDebt: { name: string; debt: number }[] = [];

  state.suppliers.forEach((sup) => {
    const totals = getLedgerMonthTotals(sup.id, currentMonthKey, state.ledgers);
    if (totals.newBalance > 0) {
      totalSupplierDebt += totals.newBalance;
      if (totals.newBalance >= state.settings.debtThreshold) {
        suppliersWithDebt.push({ name: sup.name, debt: totals.newBalance });
      }
    }
  });

  // 3. Production Pipeline KPIs
  const inProgressItems = state.productionItems.filter((item) => {
    const { carpentry, surfaceFinishing, polishFinish } = item.stages;
    return (
      carpentry.status !== 'completed' ||
      surfaceFinishing.status !== 'completed' ||
      polishFinish.status !== 'completed'
    );
  });

  const carpentryActive = state.productionItems.filter(
    (i) => i.stages.carpentry.status === 'in_progress'
  ).length;
  const finishingActive = state.productionItems.filter(
    (i) => i.stages.surfaceFinishing.status === 'in_progress'
  ).length;
  const polishActive = state.productionItems.filter(
    (i) => i.stages.polishFinish.status === 'in_progress'
  ).length;

  return (
    <div className="space-y-6 pb-20">
      {/* Month & Welcome Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Operations Summary
          </span>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
            {formatMonthDisplay(currentMonthKey)}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Today is {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-medium text-emerald-700">Local Storage Active</span>
          </div>
          <button
            onClick={onOpenBackup}
            className="flex items-center gap-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-1.5 rounded-md transition-colors border border-slate-200 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>JSON Export</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Workers Present */}
        <div
          onClick={() => onNavigate('attendance')}
          className="bg-white border border-slate-200 hover:border-indigo-500 rounded-xl p-4 shadow-xs transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Attendance
            </span>
            <div className="p-1.5 rounded-md bg-indigo-50 text-indigo-600 group-hover:scale-110 transition-transform">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold text-slate-900">
            {presentTodayCount} <span className="text-sm font-normal text-slate-400">/ {activeWorkers.length}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
            <span>Present Today</span>
            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-indigo-600" />
          </p>
        </div>

        {/* Monthly Wages */}
        <div
          onClick={() => onNavigate('attendance')}
          className="bg-white border border-slate-200 hover:border-indigo-500 rounded-xl p-4 shadow-xs transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Wages & Payouts
            </span>
            <div className="p-1.5 rounded-md bg-emerald-50 text-emerald-600 group-hover:scale-110 transition-transform">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold text-slate-900">
            {formatCurrency(totalMonthWages, state.settings.currencySymbol)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
            <span className="font-medium text-emerald-700">
              Paid: {formatCurrency(totalMonthPayments, state.settings.currencySymbol)}
            </span>
            <span className="font-semibold text-amber-700">
              Due: {formatCurrency(netLaborUnpaid > 0 ? netLaborUnpaid : 0, state.settings.currencySymbol)}
            </span>
          </p>
        </div>

        {/* Supplier Debt */}
        <div
          onClick={() => onNavigate('ledger')}
          className="bg-indigo-600 text-white rounded-xl p-4 shadow-xs transition-all cursor-pointer group hover:bg-indigo-700"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">
              Supplier Payable
            </span>
            <div className="p-1.5 rounded-md bg-white/10 text-white group-hover:scale-110 transition-transform">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold">
            {formatCurrency(totalSupplierDebt, state.settings.currencySymbol)}
          </div>
          <p className="text-[11px] opacity-80 mt-1 flex items-center justify-between">
            <span>New Balance</span>
            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-white" />
          </p>
        </div>

        {/* Active Production */}
        <div
          onClick={() => onNavigate('production')}
          className="bg-white border border-slate-200 hover:border-indigo-500 rounded-xl p-4 shadow-xs transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Production
            </span>
            <div className="p-1.5 rounded-md bg-slate-100 text-slate-700 group-hover:scale-110 transition-transform">
              <Hammer className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold text-slate-900">
            {inProgressItems.length} <span className="text-sm font-normal text-slate-400">Items</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
            <span>Active Pipeline</span>
            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-indigo-600" />
          </p>
        </div>
      </div>

      {/* Supplier Debt Alert Card if any supplier exceeds threshold */}
      {suppliersWithDebt.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-amber-100 text-amber-800 shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-amber-900 text-sm sm:text-base">
                  Alert: Supplier Debt (&gt; {formatCurrency(state.settings.debtThreshold, state.settings.currencySymbol)})
                </h3>
                <button
                  onClick={() => onNavigate('ledger')}
                  className="text-xs font-semibold text-amber-800 hover:underline cursor-pointer"
                >
                  View Ledger &rarr;
                </button>
              </div>
              <p className="text-xs text-amber-700 mt-1">
                The following suppliers require payment attention:
              </p>
              <div className="mt-2 space-y-1">
                {suppliersWithDebt.map((s, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs bg-white/90 rounded-md px-3 py-1.5 font-medium border border-amber-200/60"
                  >
                    <span className="text-slate-800">{s.name}</span>
                    <span className="font-semibold text-amber-900">
                      {formatCurrency(s.debt, state.settings.currencySymbol)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions Row */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Quick Operations
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <button
            onClick={onOpenQuickAttendance}
            id="btn-quick-attendance"
            className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition shadow-xs cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold">
                <Users className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-white">Log Attendance</div>
                <div className="text-[10px] text-slate-300">Daily wage & hours</div>
              </div>
            </div>
            <Plus className="w-4 h-4 text-indigo-400 group-hover:scale-125 transition-transform" />
          </button>

          <button
            onClick={onOpenQuickPurchase}
            id="btn-quick-purchase"
            className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-500 text-slate-900 transition shadow-xs cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <Layers className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-slate-900">Add Material Entry</div>
                <div className="text-[10px] text-slate-500">Supplier ledger items</div>
              </div>
            </div>
            <Plus className="w-4 h-4 text-indigo-600 group-hover:scale-125 transition-transform" />
          </button>

          <button
            onClick={onOpenQuickProduction}
            id="btn-quick-production"
            className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-500 text-slate-900 transition shadow-xs cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
                <Hammer className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-slate-900">New Furniture Job</div>
                <div className="text-[10px] text-slate-500">Start production card</div>
              </div>
            </div>
            <Plus className="w-4 h-4 text-slate-900 group-hover:scale-125 transition-transform" />
          </button>

          <button
            onClick={() => onNavigate('reports')}
            id="btn-quick-reports"
            className="flex items-center justify-between p-3.5 rounded-xl bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 hover:border-indigo-500 text-slate-900 transition shadow-xs cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs">
                <FileText className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-indigo-950">Generate Reports</div>
                <div className="text-[10px] text-indigo-700">Monthly/Weekly PDF & PNG</div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-indigo-600 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>

      {/* Production Stage Overview Breakdown */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Active Production Stages
          </h3>
          <button
            onClick={() => onNavigate('production')}
            className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
          >
            Full Pipeline <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              1. Carpentry
            </div>
            <div className="text-lg font-semibold text-slate-900 mt-0.5">
              {carpentryActive} <span className="text-xs text-slate-400 font-normal">Active</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              2. Surface Finish
            </div>
            <div className="text-lg font-semibold text-slate-900 mt-0.5">
              {finishingActive} <span className="text-xs text-slate-400 font-normal">Active</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              3. Polish Finish
            </div>
            <div className="text-lg font-semibold text-slate-900 mt-0.5">
              {polishActive} <span className="text-xs text-slate-400 font-normal">Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* Today's Attendance Snippet */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Today's Worker Attendance ({todayStr})
          </h3>
          <button
            onClick={() => onNavigate('attendance')}
            className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
          >
            Manage All <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {todayLogs.length === 0 ? (
          <div className="text-center py-6 bg-slate-50 rounded-lg border border-dashed border-slate-200">
            <p className="text-xs text-slate-500">
              No workers logged present for today yet.
            </p>
            <button
              onClick={onOpenQuickAttendance}
              className="mt-2 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              + Quick Log Attendance
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {todayLogs.map((log) => {
              const worker = state.workers.find((w) => w.id === log.workerId);
              return (
                <div key={log.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-slate-900 text-sm">
                      {worker?.name || 'Worker'}
                    </span>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                      <span>
                        Today: {log.entryTime} - {log.exitTime}
                      </span>
                      {log.breakMins > 0 && <span>· {log.breakMins}m break</span>}
                      {log.overtimeHrs > 0 && (
                        <span className="font-semibold text-indigo-600">
                          · OT {log.overtimeHrs}h
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-semibold text-sm text-slate-900">
                      {formatCurrency(log.totalAmount, state.settings.currencySymbol)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
