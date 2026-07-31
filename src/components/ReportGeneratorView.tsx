import React, { useState } from 'react';
import { toPng } from 'html-to-image';
import {
  FileText,
  Printer,
  Download,
  Copy,
  Check,
  Calendar,
  Users,
  Hammer,
  DollarSign,
  Coffee,
  ShoppingCart,
  Vault,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Sliders,
  Upload,
  RefreshCw,
  Clock,
  Briefcase,
  Layers,
  Sparkles,
} from 'lucide-react';
import { AppState, ReportOptions } from '../types';
import {
  formatCurrency,
  formatMonthDisplay,
  getPreviousMonthKeyString,
  getNextMonthKeyString,
  getWorkerPaymentTotals,
  getWorkerWeeklyBreakdown,
} from '../lib/storage';

interface ReportGeneratorViewProps {
  state: AppState;
  onImportState?: (importedState: AppState) => void;
}

export type ReportCategoryMode =
  | 'payroll'
  | 'attendance'
  | 'expenses'
  | 'ledger'
  | 'all';

export const ReportGeneratorView: React.FC<ReportGeneratorViewProps> = ({
  state: liveState,
  onImportState,
}) => {
  const [activeState, setActiveState] = useState<AppState>(liveState);
  const [isUsingCustomJson, setIsUsingCustomJson] = useState(false);
  const [copiedSuccess, setCopiedSuccess] = useState(false);
  const [isGeneratingPng, setIsGeneratingPng] = useState(false);

  // Dedicated Category Mode (User requested separate options for Worker/Payments, Attendance, Expenses, Ledger)
  const [categoryMode, setCategoryMode] = useState<ReportCategoryMode>('payroll');

  const [options, setOptions] = useState<ReportOptions>({
    periodType: 'monthly',
    monthKey: new Date().toISOString().slice(0, 7),
    startDate: new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    includeKpiSummary: true,
    includeAttendance: true,
    includeContractLogs: true,
    includeWorkerPayments: true,
    includeExpenses: true,
    includePettyCashVault: true,
    includeSupplierLedgers: true,
    includeProductionItems: true,
  });

  const handleResetToLive = () => {
    setActiveState(liveState);
    setIsUsingCustomJson(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && typeof parsed === 'object') {
          setActiveState(parsed);
          setIsUsingCustomJson(true);
        } else {
          alert('Invalid JSON structure.');
        }
      } catch (err) {
        alert('Failed to parse JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePrevMonth = () => {
    setOptions((prev) => ({
      ...prev,
      monthKey: getPreviousMonthKeyString(prev.monthKey),
    }));
  };

  const handleNextMonth = () => {
    setOptions((prev) => ({
      ...prev,
      monthKey: getNextMonthKeyString(prev.monthKey),
    }));
  };

  const isDateInRange = (dateStr: string) => {
    if (!dateStr) return false;
    if (options.periodType === 'monthly') {
      return dateStr.slice(0, 7) === options.monthKey;
    } else {
      return (
        (!options.startDate || dateStr >= options.startDate) &&
        (!options.endDate || dateStr <= options.endDate)
      );
    }
  };

  // Filter Datasets
  const filteredAttendance = activeState.attendanceLogs.filter((al) => isDateInRange(al.date));
  const filteredContracts = (activeState.contractWorkLogs || []).filter((cl) => isDateInRange(cl.date));
  const filteredPayments = activeState.workerPayments.filter((wp) => isDateInRange(wp.date));
  const filteredExpenses = (activeState.workshopExpenses || []).filter((e) => isDateInRange(e.date));
  const filteredDeposits = (activeState.pettyCashDeposits || []).filter((d) => isDateInRange(d.date));
  const filteredLedgers = activeState.ledgers.filter((l) => {
    if (options.periodType === 'monthly') {
      return l.monthKey === options.monthKey;
    }
    return true;
  });
  const filteredProduction = activeState.productionItems.filter((p) => isDateInRange(p.createdAt));

  // Calculations
  const totalWageEarned = filteredAttendance.reduce((sum, al) => sum + (al.totalAmount || 0), 0);
  const totalContractEarned = filteredContracts.reduce((sum, cl) => sum + (cl.totalAmount || 0), 0);
  const totalLaborEarned = totalWageEarned + totalContractEarned;
  const totalWorkerPayouts = filteredPayments.reduce((sum, wp) => sum + (wp.amount || 0), 0);
  const netWorkerBalanceDue = totalLaborEarned - totalWorkerPayouts;

  const totalWorkshopExpenses = filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalVaultDeposited = filteredDeposits.reduce((sum, d) => sum + (d.amount || 0), 0);
  const vaultCurrentBalance = totalVaultDeposited - totalWorkshopExpenses;

  let totalMaterialPurchases = 0;
  filteredLedgers.forEach((l) => {
    const monthItemsTotal = (l.items || []).reduce((sum, item) => sum + (item.amount || 0), 0);
    totalMaterialPurchases += monthItemsTotal;
  });

  const totalOperationalCost = totalLaborEarned + totalWorkshopExpenses + totalMaterialPurchases;

  // Worker Map & Supplier Map
  const workerMap: Record<string, { name: string; type: string }> = {};
  activeState.workers.forEach((w) => {
    workerMap[w.id] = { name: w.name, type: w.workType === 'theka' ? 'Theka' : 'Daily' };
  });

  const supplierMap: Record<string, string> = {};
  activeState.suppliers.forEach((s) => {
    supplierMap[s.id] = s.name;
  });

  // Role/Paid-By breakdown for Expenses
  const expensesByPaidBy: Record<string, number> = {};
  filteredExpenses.forEach((e) => {
    const key = e.paidBy || 'Uncategorized';
    expensesByPaidBy[key] = (expensesByPaidBy[key] || 0) + (e.amount || 0);
  });

  // Short Summary Text Generator
  const generateShortSummaryText = () => {
    const periodLabel =
      options.periodType === 'monthly'
        ? formatMonthDisplay(options.monthKey)
        : `${options.startDate} to ${options.endDate}`;

    const timestamp = new Date().toLocaleString();

    if (categoryMode === 'payroll') {
      return `
*${activeState.settings.shopName.toUpperCase()} - WORKER PAYROLL & PAYOUTS*
📅 Period: ${periodLabel} | 🕒 Timestamp: ${timestamp}
• Total Labor Earned: ${formatCurrency(totalLaborEarned, activeState.settings.currencySymbol)}
  └ Daily Wage: ${formatCurrency(totalWageEarned, activeState.settings.currencySymbol)} | Theka: ${formatCurrency(totalContractEarned, activeState.settings.currencySymbol)}
• Disbursed Payouts: ${formatCurrency(totalWorkerPayouts, activeState.settings.currencySymbol)}
• Net Remaining Due: ${formatCurrency(netWorkerBalanceDue, activeState.settings.currencySymbol)}
• Active Workers Tracked: ${activeState.workers.length}
      `.trim();
    } else if (categoryMode === 'attendance') {
      const totalOvertime = filteredAttendance.reduce((sum, a) => sum + (a.overtimeHrs || 0), 0);
      return `
*${activeState.settings.shopName.toUpperCase()} - ATTENDANCE & TIMINGS*
📅 Period: ${periodLabel} | 🕒 Timestamp: ${timestamp}
• Attendance Logs Count: ${filteredAttendance.length} records
• Total Overtime Hours Logged: ${totalOvertime} hrs
• Total Daily Wage Value: ${formatCurrency(totalWageEarned, activeState.settings.currencySymbol)}
• Active Workforce: ${activeState.workers.length} workers
      `.trim();
    } else if (categoryMode === 'expenses') {
      return `
*${activeState.settings.shopName.toUpperCase()} - EXPENSES & ROLE SUMMARY*
📅 Period: ${periodLabel} | 🕒 Timestamp: ${timestamp}
• Workshop Operating Expenses: ${formatCurrency(totalWorkshopExpenses, activeState.settings.currencySymbol)}
• Petty Cash Vault Deposited: ${formatCurrency(totalVaultDeposited, activeState.settings.currencySymbol)}
• Net Vault Cash Balance: ${formatCurrency(vaultCurrentBalance, activeState.settings.currencySymbol)}
• Paid By Breakdown:
${Object.entries(expensesByPaidBy)
  .map(([role, amt]) => `  - ${role}: ${formatCurrency(amt, activeState.settings.currencySymbol)}`)
  .join('\n')}
      `.trim();
    } else if (categoryMode === 'ledger') {
      return `
*${activeState.settings.shopName.toUpperCase()} - SUPPLIER LEDGERS*
📅 Period: ${periodLabel} | 🕒 Timestamp: ${timestamp}
• Total Raw Material Purchases: ${formatCurrency(totalMaterialPurchases, activeState.settings.currencySymbol)}
• Active Suppliers: ${activeState.suppliers.length} vendors
• Ledger Records Monitored: ${filteredLedgers.length} monthly files
      `.trim();
    } else {
      return `
*${activeState.settings.shopName.toUpperCase()} - CONSOLIDATED WORKSHOP AUDIT*
📅 Period: ${periodLabel} | 🕒 Timestamp: ${timestamp}
• Total Labor Earned: ${formatCurrency(totalLaborEarned, activeState.settings.currencySymbol)}
• Worker Disbursed Cash: ${formatCurrency(totalWorkerPayouts, activeState.settings.currencySymbol)}
• Operating Expenses: ${formatCurrency(totalWorkshopExpenses, activeState.settings.currencySymbol)}
• Supplier Material Purchases: ${formatCurrency(totalMaterialPurchases, activeState.settings.currencySymbol)}
• TOTAL ESTIMATED OUTFLOW: ${formatCurrency(totalOperationalCost, activeState.settings.currencySymbol)}
      `.trim();
    }
  };

  const copyWhatsAppSummary = () => {
    const text = generateShortSummaryText();
    navigator.clipboard.writeText(text);
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 2500);
  };

  const handleDownloadCsv = () => {
    let csvLines: string[] = [];
    csvLines.push(`Report Title: ${activeState.settings.shopName} Workshop Report (${categoryMode.toUpperCase()})`);
    csvLines.push(`Period: ${options.periodType === 'monthly' ? options.monthKey : `${options.startDate} to ${options.endDate}`}`);
    csvLines.push(`Generated: ${new Date().toLocaleString()}`);
    csvLines.push('');

    if (categoryMode === 'payroll' || categoryMode === 'all') {
      csvLines.push('--- WORKER PAYOUTS & PAYROLL ---');
      csvLines.push('Date,Worker Name,Amount Paid,Payment Method,Notes');
      filteredPayments.forEach((p) => {
        const wName = workerMap[p.workerId]?.name || p.workerId;
        csvLines.push(`"${p.date}","${wName.replace(/"/g, '""')}",${p.amount},"${p.paymentMethod}","${(p.notes || '').replace(/"/g, '""')}"`);
      });
      csvLines.push('');
    }

    if (categoryMode === 'attendance' || categoryMode === 'all') {
      csvLines.push('--- ATTENDANCE & TIMINGS ---');
      csvLines.push('Date,Worker Name,Entry Time,Exit Time,Overtime Hrs,Wage Rate,Total Amount,Notes');
      filteredAttendance.forEach((al) => {
        const wName = workerMap[al.workerId]?.name || al.workerId;
        csvLines.push(`"${al.date}","${wName.replace(/"/g, '""')}","${al.entryTime}","${al.exitTime}",${al.overtimeHrs || 0},${al.wageRate},${al.totalAmount},"${(al.notes || '').replace(/"/g, '""')}"`);
      });
      csvLines.push('');
    }

    if (categoryMode === 'expenses' || categoryMode === 'all') {
      csvLines.push('--- WORKSHOP OPERATING EXPENSES ---');
      csvLines.push('Date,Category,Title,Paid By,Amount,Notes');
      filteredExpenses.forEach((e) => {
        csvLines.push(`"${e.date}","${e.category}","${(e.title || '').replace(/"/g, '""')}","${e.paidBy || ''}",${e.amount},"${(e.notes || '').replace(/"/g, '""')}"`);
      });
      csvLines.push('');
    }

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workshop_${categoryMode}_report_${options.monthKey || 'export'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = async () => {
    const element = document.getElementById('printable-report');
    if (!element) return;
    try {
      setIsGeneratingPng(true);
      const dataUrl = await toPng(element, {
        cacheBust: true,
        backgroundColor: '#ffffff',
        pixelRatio: 2,
      });
      const link = document.createElement('a');
      link.download = `marhaba_${categoryMode}_report_${options.monthKey || 'summary'}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to generate PNG report:', err);
      alert('Failed to generate PNG image. Please use Print / Export PDF.');
    } finally {
      setIsGeneratingPng(false);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Control Panel Header (Non-printable) */}
      <div className="no-print bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-bold uppercase tracking-wider">
                Live Data Connected
              </span>
              {isUsingCustomJson && (
                <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                  External JSON Loaded
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600" />
              Automated Workshop Report Generator
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select dedicated report domain, timestamp timeframe, view big & short summaries, and export.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isUsingCustomJson && (
              <button
                onClick={handleResetToLive}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Switch to Live Data</span>
              </button>
            )}

            <label className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              <span>Load JSON File</span>
              <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
            </label>

            <button
              onClick={handleDownloadCsv}
              className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
              title="Download selected data in CSV format"
            >
              <Download className="w-3.5 h-3.5 text-emerald-200" />
              <span>CSV Export</span>
            </button>

            <button
              onClick={copyWhatsAppSummary}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              {copiedSuccess ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedSuccess ? 'Copied Summary!' : 'WhatsApp Text'}</span>
            </button>

            <button
              onClick={handleDownloadPng}
              disabled={isGeneratingPng}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-indigo-200" />
              <span>{isGeneratingPng ? 'Generating...' : 'Download PNG'}</span>
            </button>

            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>Print / Export PDF</span>
            </button>
          </div>
        </div>

        {/* 1. SEPARATED REPORT MODULE CATEGORY SELECTOR */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-indigo-600" />
            <span>Select Report Module Category</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <button
              onClick={() => setCategoryMode('payroll')}
              className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                categoryMode === 'payroll'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-xs">
                <Briefcase className={`w-3.5 h-3.5 ${categoryMode === 'payroll' ? 'text-amber-400' : 'text-slate-600'}`} />
                <span>Worker & Payments</span>
              </div>
              <span className={`text-[10px] mt-1 ${categoryMode === 'payroll' ? 'text-slate-300' : 'text-slate-500'}`}>
                Payouts, Wages & Net Dues
              </span>
            </button>

            <button
              onClick={() => setCategoryMode('attendance')}
              className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                categoryMode === 'attendance'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-xs">
                <Clock className={`w-3.5 h-3.5 ${categoryMode === 'attendance' ? 'text-amber-400' : 'text-slate-600'}`} />
                <span>Attendance & Timings</span>
              </div>
              <span className={`text-[10px] mt-1 ${categoryMode === 'attendance' ? 'text-slate-300' : 'text-slate-500'}`}>
                Logs, Shift Times & Overtime
              </span>
            </button>

            <button
              onClick={() => setCategoryMode('expenses')}
              className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                categoryMode === 'expenses'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-xs">
                <Coffee className={`w-3.5 h-3.5 ${categoryMode === 'expenses' ? 'text-amber-400' : 'text-slate-600'}`} />
                <span>Expenses & Roles</span>
              </div>
              <span className={`text-[10px] mt-1 ${categoryMode === 'expenses' ? 'text-slate-300' : 'text-slate-500'}`}>
                Paid-by roles & Petty Vault
              </span>
            </button>

            <button
              onClick={() => setCategoryMode('ledger')}
              className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                categoryMode === 'ledger'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-xs">
                <ShoppingCart className={`w-3.5 h-3.5 ${categoryMode === 'ledger' ? 'text-amber-400' : 'text-slate-600'}`} />
                <span>Supplier Ledgers</span>
              </div>
              <span className={`text-[10px] mt-1 ${categoryMode === 'ledger' ? 'text-slate-300' : 'text-slate-500'}`}>
                Material Purchases & Credits
              </span>
            </button>

            <button
              onClick={() => setCategoryMode('all')}
              className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                categoryMode === 'all'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-xs">
                <Sparkles className={`w-3.5 h-3.5 ${categoryMode === 'all' ? 'text-amber-400' : 'text-slate-600'}`} />
                <span>Full Master Report</span>
              </div>
              <span className={`text-[10px] mt-1 ${categoryMode === 'all' ? 'text-slate-300' : 'text-slate-500'}`}>
                Consolidated All Modules
              </span>
            </button>
          </div>
        </div>

        {/* 2. TIME PERIOD & TIMESTAMP SELECTOR */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
              <span>Designate Time Period</span>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setOptions((p) => ({ ...p, periodType: 'monthly' }))}
                className={`py-1.5 px-3 rounded-lg text-xs font-semibold border cursor-pointer text-center transition ${
                  options.periodType === 'monthly'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Monthly Timeframe
              </button>
              <button
                onClick={() => setOptions((p) => ({ ...p, periodType: 'weekly' }))}
                className={`py-1.5 px-3 rounded-lg text-xs font-semibold border cursor-pointer text-center transition ${
                  options.periodType === 'weekly'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Custom Date Range
              </button>
            </div>

            {options.periodType === 'monthly' ? (
              <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-2">
                <button
                  onClick={handlePrevMonth}
                  className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-900">
                  {formatMonthDisplay(options.monthKey)}
                </span>
                <button
                  onClick={handleNextMonth}
                  className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-slate-500 font-medium">From Date</span>
                  <input
                    type="date"
                    value={options.startDate || ''}
                    onChange={(e) =>
                      setOptions((p) => ({ ...p, startDate: e.target.value }))
                    }
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-xs text-slate-900"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-medium">To Date</span>
                  <input
                    type="date"
                    value={options.endDate || ''}
                    onChange={(e) =>
                      setOptions((p) => ({ ...p, endDate: e.target.value }))
                    }
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-xs text-slate-900"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between">
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-1">
                <Clock className="w-3.5 h-3.5 text-indigo-600" />
                <span>Active Report Audit Stamp</span>
              </span>
              <p className="text-xs font-semibold text-slate-900">
                {categoryMode === 'payroll' && 'Worker Payroll, Weekly Net Dues & Disbursed Cash'}
                {categoryMode === 'attendance' && 'Worker Attendance Logs, Entry/Exit Times & Overtime'}
                {categoryMode === 'expenses' && 'Operating Expenses, Role Breakdown & Petty Cash Drawer'}
                {categoryMode === 'ledger' && 'Supplier Raw Material Purchases & Credit Ledgers'}
                {categoryMode === 'all' && 'Full Consolidated Master Workshop Financial Audit'}
              </p>
            </div>
            <div className="text-[11px] text-slate-500 border-t border-slate-200 pt-2 mt-2">
              <span className="font-semibold text-slate-700">Timestamp: </span>
              {new Date().toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })} @ {new Date().toLocaleTimeString()}
            </div>
          </div>
        </div>
      </div>

      {/* --- PRINTABLE REPORT DOCUMENT --- */}
      <div
        id="printable-report"
        className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-lg space-y-6 text-slate-900"
      >
        {/* Document Header */}
        <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-indigo-600">
              OFFICIAL WORKSHOP PERFORMANCE REPORT
            </span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              {activeState.settings.shopName.toUpperCase()}
            </h1>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              Category: <span className="font-bold text-slate-900 uppercase">{categoryMode.replace('_', ' ')}</span> | Period: {' '}
              {options.periodType === 'monthly'
                ? formatMonthDisplay(options.monthKey)
                : `${options.startDate} to ${options.endDate}`}
            </p>
          </div>

          <div className="text-right sm:text-right">
            <div className="inline-block px-3 py-1 bg-slate-900 text-amber-300 text-xs font-bold rounded-lg uppercase tracking-wider">
              {categoryMode.toUpperCase()} REPORT
            </div>
            <div className="text-[10px] text-slate-500 mt-1 font-mono">
              Stamp: {new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}
            </div>
          </div>
        </div>

        {/* ========================================== */}
        {/* FIRST: BIG EXECUTIVE SUMMARY ("Big Summary") */}
        {/* ========================================== */}
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              1. Big Executive Financial & Operational Summary
            </h3>
            <span className="text-[10px] bg-indigo-50 text-indigo-800 font-bold px-2 py-0.5 rounded border border-indigo-200">
              High-Level Overview
            </span>
          </div>

          {/* Category-specific Big KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {(categoryMode === 'payroll' || categoryMode === 'all') && (
              <>
                <div className="p-3.5 bg-indigo-50/80 border border-indigo-200 rounded-xl">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                    Total Labor Earned
                  </div>
                  <div className="text-lg font-bold text-indigo-950 mt-1">
                    {formatCurrency(totalLaborEarned, activeState.settings.currencySymbol)}
                  </div>
                  <p className="text-[10px] text-indigo-700 mt-0.5">
                    Wage ({formatCurrency(totalWageEarned, activeState.settings.currencySymbol)}) + Theka ({formatCurrency(totalContractEarned, activeState.settings.currencySymbol)})
                  </p>
                </div>

                <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    Disbursed Worker Payouts
                  </div>
                  <div className="text-lg font-bold text-emerald-950 mt-1">
                    {formatCurrency(totalWorkerPayouts, activeState.settings.currencySymbol)}
                  </div>
                  <p className="text-[10px] text-emerald-700 mt-0.5">
                    Actual cash/bank paid
                  </p>
                </div>

                <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-xl">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                    Net Outstanding Dues
                  </div>
                  <div className="text-lg font-bold text-amber-950 mt-1">
                    {formatCurrency(netWorkerBalanceDue, activeState.settings.currencySymbol)}
                  </div>
                  <p className="text-[10px] text-amber-700 mt-0.5">
                    Pending worker balances
                  </p>
                </div>
              </>
            )}

            {(categoryMode === 'expenses' || categoryMode === 'all') && (
              <>
                <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-xl">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                    Operating Expenses
                  </div>
                  <div className="text-lg font-bold text-amber-950 mt-1">
                    {formatCurrency(totalWorkshopExpenses, activeState.settings.currencySymbol)}
                  </div>
                  <p className="text-[10px] text-amber-700 mt-0.5">
                    Tea, water, tools & bills
                  </p>
                </div>

                <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    Petty Cash Vault Net
                  </div>
                  <div className="text-lg font-bold text-emerald-950 mt-1">
                    {formatCurrency(vaultCurrentBalance, activeState.settings.currencySymbol)}
                  </div>
                  <p className="text-[10px] text-emerald-700 mt-0.5">
                    Vault Deposits ({formatCurrency(totalVaultDeposited, activeState.settings.currencySymbol)})
                  </p>
                </div>
              </>
            )}

            {(categoryMode === 'ledger' || categoryMode === 'all') && (
              <div className="p-3.5 bg-rose-50/80 border border-rose-200 rounded-xl">
                <div className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                  Supplier Raw Materials
                </div>
                <div className="text-lg font-bold text-rose-950 mt-1">
                  {formatCurrency(totalMaterialPurchases, activeState.settings.currencySymbol)}
                </div>
                <p className="text-[10px] text-rose-700 mt-0.5">
                  Timber, plywood, polish & hardware
                </p>
              </div>
            )}

            {(categoryMode === 'attendance' || categoryMode === 'all') && (
              <div className="p-3.5 bg-indigo-50/80 border border-indigo-200 rounded-xl">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                  Logged Attendance Days
                </div>
                <div className="text-lg font-bold text-indigo-950 mt-1">
                  {filteredAttendance.length} records
                </div>
                <p className="text-[10px] text-indigo-700 mt-0.5">
                  Active staff: {activeState.workers.length} workers
                </p>
              </div>
            )}

            {categoryMode === 'all' && (
              <div className="p-3.5 bg-slate-900 text-white rounded-xl">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Total Outflow Cost
                </div>
                <div className="text-lg font-bold mt-1">
                  {formatCurrency(totalOperationalCost, activeState.settings.currencySymbol)}
                </div>
                <p className="text-[10px] text-slate-300 mt-0.5">
                  Labor + Expenses + Materials
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ============================================ */}
        {/* SECOND: SHORT CONCISE SUMMARY ("Short Summary") */}
        {/* ============================================ */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 rounded-2xl shadow-sm space-y-2 border border-slate-800">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              2. Short Executive Summary (WhatsApp / Director Brief)
            </h3>
            <button
              onClick={copyWhatsAppSummary}
              className="no-print px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-semibold transition cursor-pointer flex items-center gap-1"
            >
              {copiedSuccess ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedSuccess ? 'Copied Text' : 'Copy Text'}</span>
            </button>
          </div>

          <pre className="text-xs font-mono whitespace-pre-wrap leading-relaxed text-slate-200">
            {generateShortSummaryText()}
          </pre>
        </div>

        {/* =========================================== */}
        {/* THIRD: DETAILED ITEMIZED BREAKDOWN TABLES */}
        {/* =========================================== */}

        {/* A. WORKER & PAYMENTS REPORT BREAKDOWN */}
        {(categoryMode === 'payroll' || categoryMode === 'all') && (
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2 border-b border-slate-100 pb-1">
              <Users className="w-4 h-4 text-indigo-600" />
              3. Itemized Worker Accounts & Payout Ledger
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-lg">
                <thead className="bg-slate-100 text-slate-700 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-2 px-3 border-b">Worker Name</th>
                    <th className="py-2 px-3 border-b">Type</th>
                    <th className="py-2 px-3 border-b text-right">Daily Wage Earned</th>
                    <th className="py-2 px-3 border-b text-right">Theka Contract</th>
                    <th className="py-2 px-3 border-b text-right">Disbursed Cash</th>
                    <th className="py-2 px-3 border-b text-right">Net Remaining Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-medium">
                  {activeState.workers.map((w) => {
                    const totals = getWorkerPaymentTotals(
                      w.id,
                      options.monthKey,
                      activeState.attendanceLogs,
                      activeState.workerPayments,
                      activeState.contractWorkLogs || []
                    );

                    return (
                      <tr key={w.id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-semibold text-slate-900">{w.name}</td>
                        <td className="py-2 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              w.workType === 'theka'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-indigo-100 text-indigo-900'
                            }`}
                          >
                            {w.workType === 'theka' ? 'Theka' : 'Daily'}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right">
                          {formatCurrency(totals.monthWageEarned, activeState.settings.currencySymbol)}
                        </td>
                        <td className="py-2 px-3 text-right">
                          {formatCurrency(totals.monthContractEarned, activeState.settings.currencySymbol)}
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-emerald-700">
                          {formatCurrency(totals.monthPaid, activeState.settings.currencySymbol)}
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-indigo-900">
                          {formatCurrency(totals.allBalance, activeState.settings.currencySymbol)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* B. ATTENDANCE & TIMINGS BREAKDOWN */}
        {(categoryMode === 'attendance' || categoryMode === 'all') && (
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2 border-b border-slate-100 pb-1">
              <Clock className="w-4 h-4 text-indigo-600" />
              Itemized Worker Attendance & Timings Records ({filteredAttendance.length})
            </h3>

            {filteredAttendance.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No attendance records logged for this period.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border border-slate-200 rounded-lg">
                  <thead className="bg-slate-100 text-slate-700 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2 px-3 border-b">Date</th>
                      <th className="py-2 px-3 border-b">Worker</th>
                      <th className="py-2 px-3 border-b">Entry / Exit</th>
                      <th className="py-2 px-3 border-b text-center">Overtime</th>
                      <th className="py-2 px-3 border-b text-right">Wage Rate</th>
                      <th className="py-2 px-3 border-b text-right">Earned Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium">
                    {filteredAttendance.slice(0, 50).map((al) => {
                      const wName = workerMap[al.workerId]?.name || al.workerId;
                      return (
                        <tr key={al.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-mono text-slate-600">{al.date}</td>
                          <td className="py-2 px-3 font-semibold text-slate-900">{wName}</td>
                          <td className="py-2 px-3 font-mono text-slate-600">
                            {al.entryTime} - {al.exitTime}
                          </td>
                          <td className="py-2 px-3 text-center">
                            {al.overtimeHrs ? (
                              <span className="px-1.5 py-0.5 bg-amber-100 text-amber-900 rounded font-bold text-[10px]">
                                +{al.overtimeHrs} hrs
                              </span>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right">
                            {formatCurrency(al.wageRate, activeState.settings.currencySymbol)}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-slate-900">
                            {formatCurrency(al.totalAmount, activeState.settings.currencySymbol)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* C. EXPENSES & ROLES BREAKDOWN */}
        {(categoryMode === 'expenses' || categoryMode === 'all') && (
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2 border-b border-slate-100 pb-1">
              <Coffee className="w-4 h-4 text-indigo-600" />
              Workshop Operating Expenses & Role Breakdown
            </h3>

            {filteredExpenses.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No workshop expenses logged for this period.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border border-slate-200 rounded-lg">
                  <thead className="bg-slate-100 text-slate-700 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2 px-3 border-b">Date / Time</th>
                      <th className="py-2 px-3 border-b">Category</th>
                      <th className="py-2 px-3 border-b">Title / Notes</th>
                      <th className="py-2 px-3 border-b">Paid By (Role)</th>
                      <th className="py-2 px-3 border-b text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium">
                    {filteredExpenses.map((e) => (
                      <tr key={e.id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-mono text-slate-600">
                          {e.date} {e.time ? `(${e.time})` : ''}
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-800">{e.category}</td>
                        <td className="py-2 px-3 text-slate-700">{e.title} {e.notes ? ` - ${e.notes}` : ''}</td>
                        <td className="py-2 px-3">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[10px] font-bold border border-slate-200">
                            {e.paidBy || 'Petty Cash'}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-amber-900">
                          {formatCurrency(e.amount, activeState.settings.currencySymbol)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* D. SUPPLIER LEDGER BREAKDOWN */}
        {(categoryMode === 'ledger' || categoryMode === 'all') && (
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2 border-b border-slate-100 pb-1">
              <ShoppingCart className="w-4 h-4 text-indigo-600" />
              Supplier Material Purchases & Credit Ledgers
            </h3>

            {filteredLedgers.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No supplier ledger entries for this period.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border border-slate-200 rounded-lg">
                  <thead className="bg-slate-100 text-slate-700 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2 px-3 border-b">Supplier Name</th>
                      <th className="py-2 px-3 border-b">Month Key</th>
                      <th className="py-2 px-3 border-b text-center">Purchases Count</th>
                      <th className="py-2 px-3 border-b text-right">Items Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium">
                    {filteredLedgers.map((l) => {
                      const supName = supplierMap[l.supplierId] || l.supplierId;
                      const subtotal = (l.items || []).reduce((sum, item) => sum + (item.amount || 0), 0);
                      return (
                        <tr key={l.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-semibold text-slate-900">{supName}</td>
                          <td className="py-2 px-3 font-mono text-slate-600">{l.monthKey}</td>
                          <td className="py-2 px-3 text-center font-bold text-indigo-700">{l.items?.length || 0} items</td>
                          <td className="py-2 px-3 text-right font-bold text-rose-800">
                            {formatCurrency(subtotal, activeState.settings.currencySymbol)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Official Report Signoff Footer */}
        <div className="pt-6 border-t-2 border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <p className="font-bold text-slate-800">{activeState.settings.shopName} Operations Audit</p>
            <p className="text-[10px] text-slate-400">Generated automatically from Local Storage Engine</p>
          </div>
          <div className="flex gap-8 text-center pt-2 sm:pt-0">
            <div>
              <div className="w-28 border-b border-slate-400 mb-1"></div>
              <span className="text-[10px] uppercase font-bold text-slate-600">Supervisor Sign</span>
            </div>
            <div>
              <div className="w-28 border-b border-slate-400 mb-1"></div>
              <span className="text-[10px] uppercase font-bold text-slate-600">Owner Signature</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
