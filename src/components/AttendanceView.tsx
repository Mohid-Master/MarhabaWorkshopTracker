import React, { useState, useMemo } from 'react';
import {
  Users,
  ChevronDown,
  ChevronUp,
  Plus,
  Calendar,
  Clock,
  Trash2,
  Edit2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  CreditCard,
  DollarSign,
  Wallet,
  Receipt,
  AlertCircle,
  ArrowUpRight,
  Filter,
  Search,
  Building,
  Hammer,
  PackageCheck,
  Tag,
} from 'lucide-react';
import {
  AppState,
  Worker,
  AttendanceLog,
  ContractWorkLog,
  WorkerPayment,
  PaymentMethod,
} from '../types';
import {
  formatCurrency,
  formatMonthDisplay,
  getPreviousMonthKeyString,
  getNextMonthKeyString,
  calculateDailyWageTotal,
  calculateAutoLaborWage,
} from '../lib/storage';

const PRESET_NOTE_OBJECTS = [
  'Advance Paid',
  'Overtime Approved',
  'Half Shift',
  'Late Arrival',
  'Teak Wood',
  'Sheesham Wood',
  'Carving Job',
  'Polish Finish',
  'Cash Outflow',
  'Material Expense',
  'Special Bonus',
];

const renderMultiObjectNotes = (notesStr?: string) => {
  if (!notesStr) return <span className="text-slate-400 italic text-[11px]">—</span>;

  const regex = /\[(.*?)\]/g;
  const matches = [...notesStr.matchAll(regex)];
  const cleanText = notesStr.replace(regex, '').trim();

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {matches.map((m, idx) => (
        <span
          key={idx}
          className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-950 border border-indigo-200/80 shadow-2xs"
        >
          {m[1]}
        </span>
      ))}
      {cleanText && <span className="text-slate-700 text-xs font-medium">{cleanText}</span>}
    </div>
  );
};

// ============================================================================
// REAL-TIME LEDGER ENGINE (Monday - Sunday grouped, synced balances)
// ============================================================================
const getWorkerRealTimeLedger = (workerId: string, monthKey: string, state: AppState) => {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = parseInt(yearStr, 10);
  const monthIndex = parseInt(monthStr, 10) - 1;

  const firstDayOfMonth = `${monthKey}-01`;
  let prevEarned = 0;
  let prevPaid = 0;

  // 1. All-Time Previous Balance (Before the 1st of selected month)
  state.attendanceLogs.forEach((l) => {
    if (l.workerId === workerId && l.date < firstDayOfMonth) prevEarned += (l.totalAmount || 0);
  });
  (state.contractWorkLogs || []).forEach((c) => {
    if (c.workerId === workerId && c.date < firstDayOfMonth) prevEarned += (c.totalAmount || 0);
  });
  (state.workerPayments || []).forEach((p) => {
    if (p.workerId === workerId && p.date < firstDayOfMonth) prevPaid += (p.amount || 0);
  });
  
  const startingBalance = prevEarned - prevPaid;

  // 2. Generate strictly Monday-Sunday Week Boundaries
  const weeks: any[] = [];
  let currentStart = new Date(year, monthIndex, 1);
  let currentEnd = new Date(year, monthIndex, 1);
  let weekNum = 1;

  const getDateStr = (d: Date) => 
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  while (currentStart.getMonth() === monthIndex) {
    while (currentEnd.getDay() !== 0 && currentEnd.getMonth() === monthIndex) {
      currentEnd.setDate(currentEnd.getDate() + 1);
    }
    if (currentEnd.getMonth() !== monthIndex) {
      currentEnd = new Date(year, monthIndex + 1, 0); // Cap at end of month
    }

    weeks.push({
      weekNum,
      label: `Week ${weekNum}`,
      startStr: getDateStr(currentStart),
      endStr: getDateStr(currentEnd),
      earned: 0,
      paid: 0,
      prevBalance: 0,
      weekNet: 0,
      totalNetDue: 0,
      daysArray: [] as string[],
    });

    currentStart = new Date(currentEnd);
    currentStart.setDate(currentStart.getDate() + 1);
    currentEnd = new Date(currentStart);
    weekNum++;
  }

  // 3. Populate Live Data into Weeks
  let runningBalance = startingBalance;
  let monthEarned = 0;
  let monthPaid = 0;

  weeks.forEach((w) => {
    w.prevBalance = runningBalance;

    const wLogs = state.attendanceLogs.filter((l) => l.workerId === workerId && l.date >= w.startStr && l.date <= w.endStr);
    const wContracts = (state.contractWorkLogs || []).filter((c) => c.workerId === workerId && c.date >= w.startStr && c.date <= w.endStr);
    const wPayments = (state.workerPayments || []).filter((p) => p.workerId === workerId && p.date >= w.startStr && p.date <= w.endStr);

    const wEarned = wLogs.reduce((s, l) => s + (l.totalAmount || 0), 0) + wContracts.reduce((s, c) => s + (c.totalAmount || 0), 0);
    const wPaid = wPayments.reduce((s, p) => s + (p.amount || 0), 0);

    w.earned = wEarned;
    w.paid = wPaid;
    w.weekNet = wEarned - wPaid;
    w.totalNetDue = w.prevBalance + w.weekNet;

    runningBalance = w.totalNetDue;
    monthEarned += wEarned;
    monthPaid += wPaid;

    // Collect dates with any activity (Logs OR Contracts)
    const activeDays = new Set<string>();
    wLogs.forEach((l) => activeDays.add(l.date));
    wContracts.forEach((c) => activeDays.add(c.date));
    w.daysArray = Array.from(activeDays).sort();
  });

  return {
    startingBalance,
    monthEarned,
    monthPaid,
    monthBalance: runningBalance,
    allBalance: runningBalance, // Absolute final running total due
    weeks,
  };
};

interface AttendanceViewProps {
  state: AppState;
  onSaveWorker: (worker: Partial<Worker>) => void;
  onDeleteWorker: (workerId: string) => void;
  onSaveLog: (log: Partial<AttendanceLog>) => void;
  onDeleteLog: (logId: string) => void;
  onSaveContractLog?: (contractLog: Partial<ContractWorkLog>) => void;
  onDeleteContractLog?: (contractLogId: string) => void;
  onSavePayment?: (payment: Partial<WorkerPayment>) => void;
  onDeletePayment?: (paymentId: string) => void;
  quickLogTriggerId?: string | null;
  onClearQuickLogTrigger?: () => void;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  state,
  onSaveWorker,
  onDeleteWorker,
  onSaveLog,
  onDeleteLog,
  onSaveContractLog,
  onDeleteContractLog,
  onSavePayment,
  onDeletePayment,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'attendance' | 'theka' | 'payments'>('attendance');

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [expandedWorkerIds, setExpandedWorkerIds] = useState<Record<string, boolean>>({});

  // Worker Modal
  const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState<Partial<Worker> | null>(null);

  // Attendance Log Modal
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<Partial<AttendanceLog> | null>(null);

  // Theka / Contract Work Modal
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [editingContractLog, setEditingContractLog] = useState<Partial<ContractWorkLog> | null>(null);
  const [contractWorkerFilter, setContractWorkerFilter] = useState<string>('all');
  const [contractSearch, setContractSearch] = useState<string>('');

  // Payment Settlement Modal
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Partial<WorkerPayment> | null>(null);
  const [paymentWorkerFilter, setPaymentWorkerFilter] = useState<string>('all');
  const [paymentSearch, setPaymentSearch] = useState<string>('');

  const activeWorkers = useMemo(() => state.workers.filter((w) => w.active), [state.workers]);
  const workerPaymentsList = state.workerPayments || [];
  const contractWorkLogsList = state.contractWorkLogs || [];

  const toggleExpand = (workerId: string) => {
    setExpandedWorkerIds((prev) => ({
      ...prev,
      [workerId]: !prev[workerId],
    }));
  };

  const handlePrevMonth = () => setSelectedMonthKey(getPreviousMonthKeyString(selectedMonthKey));
  const handleNextMonth = () => setSelectedMonthKey(getNextMonthKeyString(selectedMonthKey));

  const handleQuickMarkToday = (worker: Worker, e: React.MouseEvent) => {
    e.stopPropagation();
    const todayStr = new Date().toISOString().slice(0, 10);
    const dayName = new Date().toLocaleDateString('en-US', { weekday: 'short' });

    const existing = state.attendanceLogs.find(
      (l) => l.workerId === worker.id && l.date === todayStr
    );

    if (existing) {
      setEditingLog(existing);
      setIsLogModalOpen(true);
    } else {
      const newLog: Partial<AttendanceLog> = {
        workerId: worker.id,
        date: todayStr,
        day: dayName,
        entryTime: '08:30',
        exitTime: '18:00',
        breakMins: 60,
        overtimeHrs: 0,
        wageRate: worker.defaultWageRate || 1500,
        totalAmount: calculateDailyWageTotal(worker.defaultWageRate || 1500, 0),
      };
      onSaveLog(newLog);
    }
  };

  const openNewLogModal = (workerId: string) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const dayName = new Date(todayStr).toLocaleDateString('en-US', { weekday: 'short' });
    const worker = state.workers.find((w) => w.id === workerId);

    setEditingLog({
      workerId,
      date: todayStr,
      day: dayName,
      entryTime: '08:30',
      exitTime: '18:00',
      breakMins: 60,
      overtimeHrs: 0,
      wageRate: worker?.defaultWageRate || 1500,
      totalAmount: calculateDailyWageTotal(worker?.defaultWageRate || 1500, 0),
    });
    setIsLogModalOpen(true);
  };

  const openEditLogModal = (log: AttendanceLog, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingLog(log);
    setIsLogModalOpen(true);
  };

  const openNewPaymentModal = (workerId?: string, suggestedAmount?: number, suggestedWeekLabel?: string) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const targetWorkerId = workerId || (activeWorkers[0]?.id || '');
    
    setEditingPayment({
      workerId: targetWorkerId,
      amount: suggestedAmount && suggestedAmount > 0 ? suggestedAmount : 2000,
      date: todayStr,
      paymentMethod: 'Cash',
      referenceNumber: '',
      weekLabel: suggestedWeekLabel || '',
      notes: suggestedWeekLabel ? `${suggestedWeekLabel} payout` : 'Settlement payout',
    });
    setIsPaymentModalOpen(true);
  };

  const openEditPaymentModal = (p: WorkerPayment) => {
    setEditingPayment(p);
    setIsPaymentModalOpen(true);
  };

  const openNewContractModal = (workerId?: string) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const availableWorkers = activeWorkers.length > 0 ? activeWorkers : state.workers;
    const targetWorkerId = workerId || availableWorkers[0]?.id || '';
    setEditingContractLog({
      workerId: targetWorkerId,
      date: todayStr,
      itemName: '',
      qty: 1,
      ratePerItem: 0,
      totalAmount: 0,
      status: 'in_progress',
      timeSpentHours: 8,
      notes: '',
    });
    setIsContractModalOpen(true);
  };

  const openEditContractModal = (contractLog: ContractWorkLog) => {
    setEditingContractLog(contractLog);
    setIsContractModalOpen(true);
  };

  const handleFormWageChange = (field: 'wageRate' | 'overtimeHrs', value: number) => {
    if (!editingLog) return;
    const rate = field === 'wageRate' ? value : editingLog.wageRate || 0;
    const ot = field === 'overtimeHrs' ? value : editingLog.overtimeHrs || 0;
    const total = calculateDailyWageTotal(rate, ot);

    setEditingLog((prev) => ({
      ...prev,
      [field]: value,
      totalAmount: total,
    }));
  };

  // Month Isolations for Top Banner Summaries
  const monthLogs = state.attendanceLogs.filter((l) => l.date.slice(0, 7) === selectedMonthKey);
  const monthContractLogs = contractWorkLogsList.filter((c) => c.date.slice(0, 7) === selectedMonthKey);
  const monthPayments = workerPaymentsList.filter((p) => p.date.slice(0, 7) === selectedMonthKey);

  const totalMonthDailyWagesEarned = monthLogs.reduce((sum, l) => sum + (l.totalAmount || 0), 0);
  const totalMonthContractEarned = monthContractLogs.reduce((sum, c) => sum + (c.totalAmount || 0), 0);
  const totalMonthWagesEarned = totalMonthDailyWagesEarned + totalMonthContractEarned;
  const totalMonthWagesPaid = monthPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalMonthBalanceDue = totalMonthWagesEarned - totalMonthWagesPaid;

  // Filtered Results
  const filteredPayments = workerPaymentsList.filter((p) => {
    const matchesMonth = p.date.slice(0, 7) === selectedMonthKey;
    const matchesWorker = paymentWorkerFilter === 'all' || p.workerId === paymentWorkerFilter;
    const searchLower = paymentSearch.toLowerCase();
    const matchesSearch =
      !paymentSearch ||
      (p.notes || '').toLowerCase().includes(searchLower) ||
      (p.referenceNumber || '').toLowerCase().includes(searchLower) ||
      (p.paymentMethod || '').toLowerCase().includes(searchLower);
    return matchesMonth && matchesWorker && matchesSearch;
  }).sort((a, b) => b.date.localeCompare(a.date));

  const filteredContractLogs = monthContractLogs.filter((c) => {
    const matchesWorker = contractWorkerFilter === 'all' || c.workerId === contractWorkerFilter;
    const searchLower = contractSearch.toLowerCase();
    const matchesSearch =
      !contractSearch ||
      c.itemName.toLowerCase().includes(searchLower) ||
      (c.notes || '').toLowerCase().includes(searchLower);
    return matchesWorker && matchesSearch;
  }).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-5 pb-20">
      {/* View Switcher Sub-Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-1.5 shadow-xs flex items-center justify-between gap-1 overflow-x-auto">
        <button
          onClick={() => setActiveSubTab('attendance')}
          className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeSubTab === 'attendance'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Users className="w-3.5 h-3.5 text-indigo-400" />
          <span>Daily Attendance</span>
        </button>

        <button
          onClick={() => setActiveSubTab('theka')}
          className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeSubTab === 'theka'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Hammer className="w-3.5 h-3.5 text-amber-400" />
          <span>Theka / Item Contract</span>
          {monthContractLogs.length > 0 && (
            <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950">
              {monthContractLogs.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('payments')}
          className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeSubTab === 'payments'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Wallet className="w-3.5 h-3.5 text-emerald-400" />
          <span>Payouts & Settlements</span>
        </button>
      </div>

      {/* Month Selector Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
        <button
          onClick={handlePrevMonth}
          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
          title="Previous Month"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Selected Month
          </span>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            {formatMonthDisplay(selectedMonthKey)}
          </h2>
        </div>

        <button
          onClick={handleNextMonth}
          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
          title="Next Month"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* ==================== TAB 1: DAILY ATTENDANCE ==================== */}
      {activeSubTab === 'attendance' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Workshop Roster ({activeWorkers.length} Active Workers)
            </h3>
            <button
              onClick={() => {
                setEditingWorker({ name: '', defaultWageRate: 1800, active: true });
                setIsWorkerModalOpen(true);
              }}
              id="btn-add-worker"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold transition cursor-pointer shadow-xs"
            >
              <UserPlus className="w-3.5 h-3.5 text-indigo-400" />
              <span>Add Worker</span>
            </button>
          </div>

          {activeWorkers.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-semibold text-slate-900 text-base">
                No Active Workers Found
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Add your master carpenters, polishers, and finishers to start tracking daily attendance and wages.
              </p>
              <button
                onClick={() => {
                  setEditingWorker({ name: '', defaultWageRate: 1800, active: true });
                  setIsWorkerModalOpen(true);
                }}
                className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold text-xs hover:bg-indigo-700 transition cursor-pointer"
              >
                + Add First Worker
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {activeWorkers.map((worker) => {
                const ledger = getWorkerRealTimeLedger(worker.id, selectedMonthKey, state);
                const workerMonthLogs = monthLogs.filter((l) => l.workerId === worker.id).sort((a, b) => b.date.localeCompare(a.date));
                const isExpanded = !!expandedWorkerIds[worker.id];
                const todayStr = new Date().toISOString().slice(0, 10);
                const isLoggedToday = workerMonthLogs.some((l) => l.date === todayStr);

                // Find active visual week to display on pill
                const currentWeek = ledger.weeks.find((w) => w.startStr <= todayStr && w.endStr >= todayStr) || ledger.weeks[ledger.weeks.length - 1];

                return (
                  <div
                    key={worker.id}
                    className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden transition-all"
                  >
                    <div
                      onClick={() => toggleExpand(worker.id)}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 transition"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-slate-900 text-sm sm:text-base truncate">
                            {worker.name}
                          </h4>
                          {isLoggedToday && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                              Present Today
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Base Rate: {formatCurrency(worker.defaultWageRate, state.settings.currencySymbol)}/day · Logged: {workerMonthLogs.length} days
                        </p>

                        <div className="flex items-center gap-2 mt-2 flex-wrap text-[11px]">
                          <span className="bg-indigo-50 text-indigo-900 px-2 py-0.5 rounded-md font-semibold border border-indigo-200">
                            {currentWeek?.label} Earned: {formatCurrency(currentWeek?.earned || 0, state.settings.currencySymbol)}
                          </span>
                          <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md font-medium border border-emerald-100">
                            {currentWeek?.label} Paid: {formatCurrency(currentWeek?.paid || 0, state.settings.currencySymbol)}
                          </span>
                          <span className="bg-amber-50 text-amber-900 px-2 py-0.5 rounded-md font-bold border border-amber-200">
                            Week Net: {formatCurrency(currentWeek?.weekNet || 0, state.settings.currencySymbol)}
                          </span>
                          {currentWeek && currentWeek.prevBalance !== 0 && (
                            <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md font-bold border border-slate-300">
                              Prev. Balance: {formatCurrency(currentWeek.prevBalance, state.settings.currencySymbol)}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold border ${
                              (currentWeek?.totalNetDue || 0) > 0
                                ? 'bg-slate-900 text-amber-300 border-slate-800 shadow-2xs'
                                : (currentWeek?.totalNetDue || 0) < 0
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            Total Net Due: {formatCurrency(currentWeek?.totalNetDue || 0, state.settings.currencySymbol)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-slate-100">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const dueAmt = currentWeek?.totalNetDue || ledger.allBalance;
                            openNewPaymentModal(worker.id, dueAmt > 0 ? dueAmt : 0, currentWeek?.label);
                          }}
                          className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition flex items-center gap-1 shadow-xs cursor-pointer"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          <span>Pay Worker</span>
                        </button>

                        <button
                          onClick={(e) => handleQuickMarkToday(worker, e)}
                          id={`btn-quick-today-${worker.id}`}
                          className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-1 cursor-pointer ${
                            isLoggedToday
                              ? 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
                              : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isLoggedToday ? 'Edit Today' : '+ Today'}</span>
                        </button>

                        <button
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
                          aria-label="Expand worker logs"
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-slate-100 bg-slate-50/50 p-3 sm:p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500">
                            Daily Attendance Logs ({formatMonthDisplay(selectedMonthKey)})
                          </span>
                          <div className="flex items-center gap-3">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingWorker(worker);
                                setIsWorkerModalOpen(true);
                              }}
                              className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Edit2 className="w-3 h-3" /> Edit Profile
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`Remove worker "${worker.name}" from active workshop roster?`)) {
                                  onDeleteWorker(worker.id);
                                }
                              }}
                              className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3 text-rose-500" /> Remove Worker
                            </button>
                            <button
                              onClick={() => openNewLogModal(worker.id)}
                              className="px-2.5 py-1 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                            >
                              + Add Log
                            </button>
                          </div>
                        </div>

                        {workerMonthLogs.length === 0 ? (
                          <p className="text-xs text-slate-400 italic text-center py-4 bg-white rounded-lg border border-slate-200">
                            No attendance logs recorded for this worker in {formatMonthDisplay(selectedMonthKey)}.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {workerMonthLogs.map((log) => (
                              <div
                                key={log.id}
                                className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-12 h-10 rounded-md bg-slate-100 flex flex-col items-center justify-center shrink-0 border border-slate-200">
                                    <span className="text-xs font-bold text-slate-900">
                                      {log.date.slice(8)}
                                    </span>
                                    <span className="text-[9px] uppercase text-slate-400 font-semibold">
                                      {log.day || 'Day'}
                                    </span>
                                  </div>

                                  <div>
                                    <div className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                                      <span>
                                        {log.entryTime} - {log.exitTime}
                                      </span>
                                      {log.breakMins > 0 && (
                                        <span className="text-[10px] text-slate-400 font-normal">
                                          ({log.breakMins}m break)
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                                      <span>Rate: {formatCurrency(log.wageRate, state.settings.currencySymbol)}</span>
                                      {log.overtimeHrs > 0 && (
                                        <span className="font-semibold text-indigo-600">
                                          + OT {log.overtimeHrs} hrs
                                        </span>
                                      )}
                                      {log.notes && (
                                        <span className="italic text-slate-500">"{log.notes}"</span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-0 border-slate-100">
                                  <span className="font-semibold text-sm text-slate-900">
                                    {formatCurrency(log.totalAmount, state.settings.currencySymbol)}
                                  </span>

                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={(e) => openEditLogModal(log, e)}
                                      className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => onDeleteLog(log.id)}
                                      className="p-1.5 rounded-md text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: THEKA / ITEM CONTRACT WORK ==================== */}
      {activeSubTab === 'theka' && (
        <div className="space-y-6">
          <div className="bg-slate-900 text-white rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  Item-Based Contract Work (Theka)
                </span>
                <h3 className="text-xl font-semibold text-white mt-0.5">
                  {formatMonthDisplay(selectedMonthKey)} Production Ledger
                </h3>
              </div>

              <button
                onClick={() => openNewContractModal()}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-xs transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Record Contract Work</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-800/80 rounded-lg p-3 border border-slate-700/60">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Total Contract Earned
                </div>
                <div className="text-lg font-semibold text-white mt-1">
                  {formatCurrency(totalMonthContractEarned, state.settings.currencySymbol)}
                </div>
              </div>
              <div className="bg-slate-800/80 rounded-lg p-3 border border-slate-700/60">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Items Produced / Completed
                </div>
                <div className="text-lg font-semibold text-amber-300 mt-1">
                  {monthContractLogs.reduce((sum, c) => sum + (c.qty || 1), 0)} Items
                </div>
              </div>
              <div className="bg-slate-800/80 rounded-lg p-3 border border-slate-700/60">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Recorded Job Logs
                </div>
                <div className="text-lg font-semibold text-white mt-1">
                  {monthContractLogs.length} Entries
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto flex-1">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={contractSearch}
                  onChange={(e) => setContractSearch(e.target.value)}
                  placeholder="Search item, worker, or notes..."
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <select
                value={contractWorkerFilter}
                onChange={(e) => setContractWorkerFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-500"
              >
                <option value="all">All Workers</option>
                {activeWorkers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} {w.workType === 'theka' ? '(Theka)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredContractLogs.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
              <Hammer className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-semibold text-slate-900 text-base">
                No Contract Work Records Found
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Track piece-rate job logs for workers paid per carved piece, polished furniture item, or completed contract job.
              </p>
              <button
                onClick={() => openNewContractModal()}
                className="px-4 py-2 rounded-md bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-600 transition cursor-pointer"
              >
                + Record First Contract Job
              </button>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Worker</th>
                      <th className="py-3 px-4">Item Name & Details</th>
                      <th className="py-3 px-4 text-center">Qty</th>
                      <th className="py-3 px-4 text-right">Rate / Item</th>
                      <th className="py-3 px-4 text-right">Total Amount</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredContractLogs.map((log) => {
                      const worker = state.workers.find((w) => w.id === log.workerId);
                      return (
                        <tr key={log.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{log.date}</td>
                          <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">{worker?.name || 'Unknown Worker'}</td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">{log.itemName}</div>
                            {log.notes && <div className="text-[11px] text-slate-500 italic mt-0.5">"{log.notes}"</div>}
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-slate-800">{log.qty}</td>
                          <td className="py-3 px-4 text-right text-slate-600">{formatCurrency(log.ratePerItem, state.settings.currencySymbol)}</td>
                          <td className="py-3 px-4 text-right font-bold text-amber-900">{formatCurrency(log.totalAmount, state.settings.currencySymbol)}</td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => openEditContractModal(log)}
                                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              {onDeleteContractLog && (
                                <button
                                  onClick={() => {
                                    if (confirm('Delete this contract work log?')) onDeleteContractLog(log.id);
                                  }}
                                  className="p-1.5 rounded-md text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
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
      )}

      {/* ==================== TAB 3: PAYOUTS & WEEKLY SETTLEMENT ==================== */}
      {activeSubTab === 'payments' && (
        <div className="space-y-6">
          <div className="bg-slate-900 text-white rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                  Monthly Labor Wage Bill
                </span>
                <h3 className="text-xl font-semibold text-white mt-0.5">
                  {formatMonthDisplay(selectedMonthKey)} Settlement Overview
                </h3>
              </div>
              <button
                onClick={() => openNewPaymentModal()}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold text-xs transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Record New Payment</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-slate-800/80 rounded-lg p-3 border border-slate-700/60">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Earned</div>
                <div className="text-lg font-semibold text-white mt-1">
                  {formatCurrency(totalMonthWagesEarned, state.settings.currencySymbol)}
                </div>
              </div>
              <div className="bg-emerald-950/60 rounded-lg p-3 border border-emerald-800/60">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Total Paid Out</div>
                <div className="text-lg font-semibold text-emerald-300 mt-1">
                  {formatCurrency(totalMonthWagesPaid, state.settings.currencySymbol)}
                </div>
              </div>
              <div className="bg-amber-950/60 rounded-lg p-3 border border-amber-800/60">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Pending Balance</div>
                <div className="text-lg font-semibold text-amber-300 mt-1">
                  {formatCurrency(totalMonthBalanceDue, state.settings.currencySymbol)}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 border border-slate-200 rounded-xl shadow-xs">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600" />
                  Weekly Settlement Table ({formatMonthDisplay(selectedMonthKey)})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Full Monday-Sunday breakdown. Rolling ledger calculates true balances.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Filter Worker:</span>
                <select
                  value={paymentWorkerFilter}
                  onChange={(e) => setPaymentWorkerFilter(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">All Active Workers ({activeWorkers.length})</option>
                  {state.workers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(paymentWorkerFilter === 'all'
              ? activeWorkers
              : state.workers.filter((w) => w.id === paymentWorkerFilter)
            ).map((worker) => {
              // Connect to True Real-Time Ledger Engine
              const ledger = getWorkerRealTimeLedger(worker.id, selectedMonthKey, state);

              return (
                <div
                  key={worker.id}
                  className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden space-y-0"
                >
                  <div className="bg-slate-900 text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-base text-white">{worker.name}</h4>
                      <p className="text-xs text-slate-300">
                        Base Rate: {formatCurrency(worker.defaultWageRate, state.settings.currencySymbol)}/day
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="text-right mr-2">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Month Earned / Paid / All-Time Due</span>
                        <span className="text-xs font-bold text-amber-300">
                          {formatCurrency(ledger.monthEarned, state.settings.currencySymbol)} / {formatCurrency(ledger.monthPaid, state.settings.currencySymbol)} / {formatCurrency(ledger.allBalance, state.settings.currencySymbol)}
                        </span>
                      </div>
                      <button
                        onClick={() => openNewPaymentModal(worker.id, ledger.allBalance > 0 ? ledger.allBalance : 0)}
                        className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold rounded-lg transition cursor-pointer shadow-xs"
                      >
                        + Issue Payment
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                        <tr>
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Day</th>
                          <th className="py-2.5 px-3">Entry/Exit</th>
                          <th className="py-2.5 px-3">Shift / Break</th>
                          <th className="py-2.5 px-3 text-right">Paid Wage</th>
                          <th className="py-2.5 px-3 text-right">Overtime</th>
                          <th className="py-2.5 px-3 text-right">Theka (Contracts)</th>
                          <th className="py-2.5 px-3">Notes</th>
                          <th className="py-2.5 px-3 text-right">Day Total</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100 font-medium">
                        {ledger.weeks.map((week) => (
                          <React.Fragment key={week.weekNum}>
                            <tr className="bg-slate-50/90 border-t-2 border-slate-200">
                              <td colSpan={9} className="py-2 px-3 text-[11px] font-bold uppercase tracking-wider text-indigo-900 bg-indigo-50/60">
                                📌 {week.label} ({week.startStr} to {week.endStr}) — {week.daysArray.length} active days
                              </td>
                            </tr>

                            {week.daysArray.length === 0 ? (
                              <tr>
                                <td colSpan={9} className="py-2 px-3 text-center text-[11px] text-slate-400 italic bg-white">
                                  No activity recorded for {week.label}
                                </td>
                              </tr>
                            ) : (
                              week.daysArray.map((dateStr: string) => {
                                const log = state.attendanceLogs.find((l) => l.workerId === worker.id && l.date === dateStr);
                                const dateContracts = (state.contractWorkLogs || []).filter((c) => c.workerId === worker.id && c.date === dateStr);
                                const extraThekaAmt = dateContracts.reduce((sum, c) => sum + (c.totalAmount || 0), 0);
                                const otAmount = (log?.overtimeHrs || 0) * Math.round((log?.wageRate || worker.defaultWageRate || 1500) / 8);
                                const dayTotal = (log?.totalAmount || 0) + extraThekaAmt;
                                const dayName = log?.day || new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short' });
                                
                                const allNotes = [log?.notes, ...dateContracts.map(c => c.notes)].filter(Boolean).join(' | ');

                                return (
                                  <tr key={dateStr} className="hover:bg-slate-50 transition">
                                    <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">{dateStr}</td>
                                    <td className="py-2.5 px-3 text-slate-600 font-bold uppercase text-[10px]">{dayName}</td>
                                    <td className="py-2.5 px-3 text-slate-700 font-mono text-[11px]">
                                      {log ? `${log.entryTime} - ${log.exitTime}` : <span className="text-slate-400 italic">No Log</span>}
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                                      {log ? (
                                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 border border-slate-200">
                                          {log.shiftType === 'double' ? 'Double' : log.shiftType === 'one_and_half' ? '1.5 Shift' : 'Single'} ({log.breakMins || 60}m)
                                        </span>
                                      ) : <span className="text-slate-400">—</span>}
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                                      {log ? formatCurrency(log.wageRate, state.settings.currencySymbol) : '—'}
                                    </td>
                                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                      {(log?.overtimeHrs || 0) > 0 ? (
                                        <span className="font-semibold text-indigo-600">
                                          +{log!.overtimeHrs}h ({formatCurrency(otAmount, state.settings.currencySymbol)})
                                        </span>
                                      ) : <span className="text-slate-400">—</span>}
                                    </td>
                                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                      {extraThekaAmt > 0 ? (
                                        <span className="font-bold text-amber-700">+{formatCurrency(extraThekaAmt, state.settings.currencySymbol)}</span>
                                      ) : <span className="text-slate-400">—</span>}
                                    </td>
                                    <td className="py-2.5 px-3">{renderMultiObjectNotes(allNotes)}</td>
                                    <td className="py-2.5 px-3 text-right font-bold text-slate-950 text-sm">
                                      {formatCurrency(dayTotal, state.settings.currencySymbol)}
                                    </td>
                                  </tr>
                                );
                              })
                            )}

                            {/* WEEKLY BREAK SUBTOTAL ROW WITH SYNCED PREV BALANCE */}
                            <tr className="bg-indigo-100/80 border-y-2 border-indigo-200 font-bold text-xs">
                              <td colSpan={4} className="py-2.5 px-3 text-indigo-950 font-bold uppercase tracking-wide">
                                ⚡ {week.label} SUBTOTAL
                              </td>
                              <td colSpan={2} className="py-2.5 px-3 text-right text-indigo-900">
                                Earned: {formatCurrency(week.earned, state.settings.currencySymbol)}
                                <br/>
                                <span className="text-[10px] text-slate-600">Prev. Balance: {formatCurrency(week.prevBalance, state.settings.currencySymbol)}</span>
                              </td>
                              <td colSpan={2} className="py-2.5 px-3 text-right text-emerald-800">
                                Paid: -{formatCurrency(week.paid, state.settings.currencySymbol)}
                                <br/>
                                <span className="text-[10px] text-slate-600">Week Net: {formatCurrency(week.weekNet, state.settings.currencySymbol)}</span>
                              </td>
                              <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                <div className="flex flex-col items-end gap-1">
                                  <span className={week.totalNetDue > 0 ? 'text-amber-950 font-extrabold' : 'text-emerald-900'}>
                                    Total Net Due: {formatCurrency(week.totalNetDue > 0 ? week.totalNetDue : 0, state.settings.currencySymbol)}
                                  </span>
                                  {week.totalNetDue > 0 && (
                                    <button
                                      onClick={() => openNewPaymentModal(worker.id, week.totalNetDue, `${week.label} Net Due`)}
                                      className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold cursor-pointer"
                                    >
                                      Pay Week
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          </React.Fragment>
                        ))}
                      </tbody>

                      <tfoot className="bg-slate-900 text-white font-bold text-xs border-t-4 border-slate-950">
                        <tr>
                          <td colSpan={4} className="py-3 px-4 uppercase tracking-wider text-amber-400 font-black text-sm">
                            🏆 ALL-TIME BALANCE SHEET (Including {formatMonthDisplay(selectedMonthKey)})
                          </td>
                          <td colSpan={2} className="py-3 px-3 text-right text-white text-sm">
                            Month Earned: {formatCurrency(ledger.monthEarned, state.settings.currencySymbol)}
                          </td>
                          <td colSpan={2} className="py-3 px-3 text-right text-emerald-300 text-sm">
                            Month Paid: {formatCurrency(ledger.monthPaid, state.settings.currencySymbol)}
                          </td>
                          <td colSpan={1} className="py-3 px-4 text-right">
                            <div className="flex flex-col items-end gap-1">
                              <span className="text-base text-amber-300 font-black">
                                FINAL DUE: {formatCurrency(ledger.allBalance > 0 ? ledger.allBalance : 0, state.settings.currencySymbol)}
                              </span>
                              {ledger.allBalance > 0 && (
                                <button
                                  onClick={() => openNewPaymentModal(worker.id, ledger.allBalance, `Final Settlement`)}
                                  className="px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-[10px] rounded-md shadow-xs cursor-pointer"
                                >
                                  Settle Balance
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Historical Worker Payments Ledger Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-semibold text-slate-900 text-base flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-600" />
                  Worker Payment History Ledger
                </h3>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={paymentWorkerFilter}
                  onChange={(e) => setPaymentWorkerFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none"
                >
                  <option value="all">All Workers</option>
                  {state.workers.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={paymentSearch}
                    onChange={(e) => setPaymentSearch(e.target.value)}
                    placeholder="Search ref or notes..."
                    className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none w-36 sm:w-48"
                  />
                </div>
              </div>
            </div>

            {filteredPayments.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                <Receipt className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-slate-500 font-medium">No worker payments recorded for {formatMonthDisplay(selectedMonthKey)}.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 px-3 font-bold">Date</th>
                      <th className="py-2.5 px-3 font-bold">Worker</th>
                      <th className="py-2.5 px-3 font-bold">Method & Ref</th>
                      <th className="py-2.5 px-3 font-bold">Week Tag / Notes</th>
                      <th className="py-2.5 px-3 font-bold text-right">Amount</th>
                      <th className="py-2.5 px-3 font-bold text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredPayments.map((p) => {
                      const worker = state.workers.find((w) => w.id === p.workerId);
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-2.5 px-3 whitespace-nowrap text-slate-900 font-semibold">{p.date}</td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{worker?.name || 'Worker'}</td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">{p.paymentMethod || 'Cash'}</span>
                            {p.referenceNumber && <span className="ml-1.5 text-slate-500 text-[11px]">#{p.referenceNumber}</span>}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 max-w-xs truncate">
                            {p.weekLabel && <span className="font-semibold text-slate-800 mr-1">[{p.weekLabel}]</span>}
                            {p.notes || '-'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-emerald-700 whitespace-nowrap">{formatCurrency(p.amount, state.settings.currencySymbol)}</td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1">
                              <button onClick={() => openEditPaymentModal(p)} className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer">
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              {onDeletePayment && (
                                <button
                                  onClick={() => {
                                    if (confirm('Delete this payment record?')) onDeletePayment(p.id);
                                  }}
                                  className="p-1 rounded-md text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- MODAL: Add/Edit Worker --- */}
      {isWorkerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl p-5 shadow-xl space-y-4 animate-in fade-in zoom-in duration-200">
            <h3 className="font-semibold text-lg text-slate-900">{editingWorker?.id ? 'Edit Worker Profile' : 'Add New Worker'}</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Full Name & Role *</label>
                <input
                  type="text"
                  value={editingWorker?.name || ''}
                  onChange={(e) => setEditingWorker((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Imran Ali (Master Carpenter)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Work Payment Type *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingWorker((prev) => ({ ...prev, workType: 'daily' }))}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer text-center transition ${
                      (editingWorker?.workType || 'daily') === 'daily'
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-900 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Daily Wage Rate
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingWorker((prev) => ({ ...prev, workType: 'theka' }))}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer text-center transition ${
                      editingWorker?.workType === 'theka'
                        ? 'bg-amber-50 border-amber-500 text-amber-900 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Theka (Item Piece-Rate)
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Default Daily Wage Rate ({state.settings.currencySymbol}) *</label>
                <input
                  type="number"
                  value={editingWorker?.defaultWageRate || ''}
                  onChange={(e) => setEditingWorker((prev) => ({ ...prev, defaultWageRate: Number(e.target.value) }))}
                  placeholder="1800"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Phone Number (Optional)</label>
                <input
                  type="text"
                  value={editingWorker?.phone || ''}
                  onChange={(e) => setEditingWorker((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="+92 300 1234567"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              {editingWorker?.id ? (
                <button
                  onClick={() => {
                    if (confirm('Deactivate/Delete worker record?')) {
                      onDeleteWorker(editingWorker.id!);
                      setIsWorkerModalOpen(false);
                    }
                  }}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Remove Worker
                </button>
              ) : <div />}
              <div className="flex items-center gap-2">
                <button onClick={() => setIsWorkerModalOpen(false)} className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer">Cancel</button>
                <button
                  onClick={() => {
                    if (!editingWorker?.name) return alert('Please enter worker name.');
                    onSaveWorker(editingWorker);
                    setIsWorkerModalOpen(false);
                  }}
                  className="px-3.5 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer shadow-xs"
                >
                  Save Worker
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: Add/Edit Attendance Log --- */}
      {isLogModalOpen && editingLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl p-5 shadow-xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-semibold text-lg text-slate-900">{editingLog.id ? 'Edit Attendance Log' : 'Log Daily Attendance'}</h3>
              <span className="text-xs font-semibold text-indigo-600">{state.workers.find((w) => w.id === editingLog.workerId)?.name}</span>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Date *</label>
                  <input
                    type="date"
                    value={editingLog.date || ''}
                    onChange={(e) => {
                      const dt = e.target.value;
                      const dayStr = dt ? new Date(dt).toLocaleDateString('en-US', { weekday: 'short' }) : 'Day';
                      setEditingLog((prev) => ({ ...prev, date: dt, day: dayStr }));
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Daily Wage Rate ({state.settings.currencySymbol})</label>
                  <input
                    type="number"
                    value={editingLog.wageRate || 0}
                    onChange={(e) => handleFormWageChange('wageRate', Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Shift Presets & Timer Rail</label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const auto = calculateAutoLaborWage(editingLog.wageRate || 1500, '09:00', '17:00', 60);
                      setEditingLog((prev) => ({
                        ...prev, entryTime: '09:00', exitTime: '17:00', breakMins: 60, shiftType: 'single', totalAmount: auto.calculatedWage, isManualWageOverride: false,
                      }));
                    }}
                    className={`p-2 rounded-lg border text-left cursor-pointer transition ${editingLog.entryTime === '09:00' && editingLog.exitTime === '17:00' ? 'bg-indigo-50 border-indigo-500 text-indigo-900 shadow-xs' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'}`}
                  >
                    <div className="text-[11px] font-bold">Single Shift</div>
                    <div className="text-[10px] text-slate-500">9 AM - 5 PM (8h)</div>
                    <div className="text-[10px] font-semibold text-indigo-600 mt-0.5">~{formatCurrency(Math.round((editingLog.wageRate || 1500) / 1.5), state.settings.currencySymbol)}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const auto = calculateAutoLaborWage(editingLog.wageRate || 1500, '09:00', '20:00', 60);
                      setEditingLog((prev) => ({
                        ...prev, entryTime: '09:00', exitTime: '20:00', breakMins: 60, shiftType: 'one_and_half', totalAmount: auto.calculatedWage, isManualWageOverride: false,
                      }));
                    }}
                    className={`p-2 rounded-lg border text-left cursor-pointer transition ${editingLog.entryTime === '09:00' && editingLog.exitTime === '20:00' ? 'bg-amber-50 border-amber-500 text-amber-900 shadow-xs' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'}`}
                  >
                    <div className="text-[11px] font-bold">1.5 Shift</div>
                    <div className="text-[10px] text-slate-500">9 AM - 8 PM (11h)</div>
                    <div className="text-[10px] font-semibold text-amber-700 mt-0.5">~{formatCurrency(editingLog.wageRate || 1500, state.settings.currencySymbol)}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const auto = calculateAutoLaborWage(editingLog.wageRate || 1500, '09:00', '23:00', 60);
                      setEditingLog((prev) => ({
                        ...prev, entryTime: '09:00', exitTime: '23:00', breakMins: 60, shiftType: 'double', totalAmount: auto.calculatedWage, isManualWageOverride: false,
                      }));
                    }}
                    className={`p-2 rounded-lg border text-left cursor-pointer transition ${editingLog.entryTime === '09:00' && editingLog.exitTime === '23:00' ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-xs' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'}`}
                  >
                    <div className="text-[11px] font-bold">Double Shift</div>
                    <div className="text-[10px] text-slate-500">9 AM - 11 PM (14h)</div>
                    <div className="text-[10px] font-semibold text-emerald-700 mt-0.5">~{formatCurrency(Math.round((editingLog.wageRate || 1500) / 1.5) * 2, state.settings.currencySymbol)}</div>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Entry Time</label>
                  <input
                    type="time"
                    value={editingLog.entryTime || '09:00'}
                    onChange={(e) => {
                      const val = e.target.value;
                      const auto = calculateAutoLaborWage(editingLog.wageRate || 1500, val, editingLog.exitTime || '17:00', editingLog.breakMins ?? 60);
                      setEditingLog((prev) => ({
                        ...prev, entryTime: val, shiftType: auto.shiftType, totalAmount: prev?.isManualWageOverride ? prev.totalAmount : auto.calculatedWage,
                      }));
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Exit Time</label>
                  <input
                    type="time"
                    value={editingLog.exitTime || '17:00'}
                    onChange={(e) => {
                      const val = e.target.value;
                      const auto = calculateAutoLaborWage(editingLog.wageRate || 1500, editingLog.entryTime || '09:00', val, editingLog.breakMins ?? 60);
                      setEditingLog((prev) => ({
                        ...prev, exitTime: val, shiftType: auto.shiftType, totalAmount: prev?.isManualWageOverride ? prev.totalAmount : auto.calculatedWage,
                      }));
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Break (Mins)</label>
                  <input
                    type="number"
                    value={editingLog.breakMins ?? 60}
                    onChange={(e) => {
                      const bm = Number(e.target.value);
                      const auto = calculateAutoLaborWage(editingLog.wageRate || 1500, editingLog.entryTime || '09:00', editingLog.exitTime || '17:00', bm);
                      setEditingLog((prev) => ({
                        ...prev, breakMins: bm, totalAmount: prev?.isManualWageOverride ? prev.totalAmount : auto.calculatedWage,
                      }));
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Final Amount ({state.settings.currencySymbol}) *</label>
                  <input
                    type="number"
                    value={editingLog.totalAmount ?? 1000}
                    onChange={(e) => setEditingLog((prev) => ({ ...prev, totalAmount: Number(e.target.value), isManualWageOverride: true }))}
                    className="w-full px-3 py-2 bg-indigo-50/60 border border-indigo-300 rounded-md text-xs font-bold text-indigo-950 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center justify-between">
                  <span>Work Notes & Tags</span>
                  <span className="text-[10px] text-indigo-600 font-semibold">Click tag to add</span>
                </label>
                <div className="flex flex-wrap gap-1 mb-2">
                  {PRESET_NOTE_OBJECTS.map((tag) => {
                    const bracketed = `[${tag}]`;
                    const isSelected = (editingLog.notes || '').includes(bracketed);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          let current = editingLog.notes || '';
                          if (current.includes(bracketed)) {
                            current = current.replace(bracketed, '').replace(/\s+/g, ' ').trim();
                          } else {
                            current = current ? `${current} ${bracketed}` : bracketed;
                          }
                          setEditingLog((prev) => ({ ...prev, notes: current }));
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border transition cursor-pointer ${isSelected ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'}`}
                      >
                        {isSelected ? '✓ ' : '+ '}[{tag}]
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={editingLog.notes || ''}
                  onChange={(e) => setEditingLog((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="e.g. Carving Sheesham legs [Advance Paid]"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              {(() => {
                const auto = calculateAutoLaborWage(editingLog.wageRate || 1500, editingLog.entryTime || '09:00', editingLog.exitTime || '17:00', editingLog.breakMins ?? 60);
                return (
                  <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Auto Shift Calc ({auto.elapsedHours}h - {auto.netWorkHours}h net)</div>
                      <div className="text-[11px] text-indigo-600">Suggested: {formatCurrency(auto.calculatedWage, state.settings.currencySymbol)}{editingLog.isManualWageOverride ? ' (Manually Adjusted)' : ''}</div>
                    </div>
                    {editingLog.isManualWageOverride && (
                      <button
                        type="button"
                        onClick={() => setEditingLog((prev) => ({ ...prev, totalAmount: auto.calculatedWage, isManualWageOverride: false }))}
                        className="px-2.5 py-1 rounded bg-indigo-600 text-white text-[10px] font-semibold hover:bg-indigo-700 transition cursor-pointer"
                      >
                        Reset Amount
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button onClick={() => setIsLogModalOpen(false)} className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer">Cancel</button>
              <button
                onClick={() => {
                  if (!editingLog.workerId || !editingLog.date) return;
                  onSaveLog(editingLog);
                  setIsLogModalOpen(false);
                }}
                className="px-3.5 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer shadow-xs"
              >
                Save Log
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: Add / Edit Item Contract Work (Theka) --- */}
      {isContractModalOpen && editingContractLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl p-5 shadow-xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-semibold text-lg text-slate-900 flex items-center gap-2">
                <Hammer className="w-5 h-5 text-amber-600" />
                {editingContractLog.id ? 'Edit Item Contract Work' : 'Record Contract Work (Theka)'}
              </h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Contract Worker *</label>
                <select
                  value={editingContractLog.workerId || ''}
                  onChange={(e) => setEditingContractLog((prev) => ({ ...prev, workerId: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  <option value="" disabled>-- Select Worker --</option>
                  {(activeWorkers.length > 0 ? activeWorkers : state.workers).map((w) => (
                    <option key={w.id} value={w.id}>{w.name} {w.workType === 'theka' ? '(Theka Contract)' : '(Daily Wage)'}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Date Completed *</label>
                <input
                  type="date"
                  value={editingContractLog.date || ''}
                  onChange={(e) => setEditingContractLog((prev) => ({ ...prev, date: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Furniture Production Link *</label>
                <select
                  value={editingContractLog.linkedProductionItemId || 'new'}
                  onChange={(e) => setEditingContractLog((prev) => ({ ...prev, linkedProductionItemId: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  <option value="new">+ Auto-Create New Item</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Item Name *</label>
                  <input
                    type="text"
                    value={editingContractLog.itemName || ''}
                    onChange={(e) => setEditingContractLog((prev) => ({ ...prev, itemName: e.target.value }))}
                    placeholder="e.g. Carved Bed Board"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Quantity *</label>
                  <input
                    type="number"
                    min="1"
                    value={editingContractLog.qty ?? 1}
                    onChange={(e) => {
                      const qty = Number(e.target.value);
                      const rate = editingContractLog.ratePerItem || 0;
                      setEditingContractLog((prev) => ({ ...prev, qty, totalAmount: qty * rate }));
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Rate / Item ({state.settings.currencySymbol}) *</label>
                <input
                  type="number"
                  value={editingContractLog.ratePerItem ?? 0}
                  onChange={(e) => {
                    const rate = Number(e.target.value);
                    const qty = editingContractLog.qty || 1;
                    setEditingContractLog((prev) => ({ ...prev, ratePerItem: rate, totalAmount: qty * rate }));
                  }}
                  placeholder="1500"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Calculated Job Total</div>
                  <div className="text-[11px] text-amber-700">Qty ({editingContractLog.qty || 1}) × Rate ({formatCurrency(editingContractLog.ratePerItem || 0, state.settings.currencySymbol)})</div>
                </div>
                <div className="text-xl font-bold text-amber-950">{formatCurrency(editingContractLog.totalAmount || 0, state.settings.currencySymbol)}</div>
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              {editingContractLog.id && onDeleteContractLog ? (
                <button
                  onClick={() => {
                    if (confirm('Delete this contract log?')) {
                      onDeleteContractLog(editingContractLog.id!);
                      setIsContractModalOpen(false);
                    }
                  }}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Delete Log
                </button>
              ) : <div />}
              <div className="flex items-center gap-2">
                <button onClick={() => setIsContractModalOpen(false)} className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer">Cancel</button>
                <button
                  onClick={() => {
                    const available = activeWorkers.length > 0 ? activeWorkers : state.workers;
                    const workerId = editingContractLog.workerId || available[0]?.id;
                    if (!workerId) return alert('Please select a worker first.');
                    
                    const itemName = editingContractLog.itemName?.trim() || 'Furniture Contract Work';
                    const qty = Number(editingContractLog.qty) || 1;
                    const rate = Number(editingContractLog.ratePerItem) || 0;
                    const total = qty * rate;

                    const finalLog: Partial<ContractWorkLog> = {
                      ...editingContractLog, workerId, itemName, qty, ratePerItem: rate, totalAmount: total > 0 ? total : (editingContractLog.totalAmount || 0), date: editingContractLog.date || new Date().toISOString().slice(0, 10),
                    };

                    if (onSaveContractLog) onSaveContractLog(finalLog);
                    setIsContractModalOpen(false);
                  }}
                  className="px-3.5 py-1.5 rounded-md bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-600 transition cursor-pointer shadow-xs"
                >
                  Save Contract Log
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: Issue / Edit Worker Payment --- */}
      {isPaymentModalOpen && editingPayment && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl p-5 shadow-xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-semibold text-lg text-slate-900 flex items-center gap-2">
                <Wallet className="w-5 h-5 text-emerald-600" />
                {editingPayment.id ? 'Edit Worker Payment' : 'Issue Worker Payment'}
              </h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Worker *</label>
                <select
                  value={editingPayment.workerId || ''}
                  onChange={(e) => setEditingPayment((prev) => ({ ...prev, workerId: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  {activeWorkers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Payment Date *</label>
                  <input
                    type="date"
                    value={editingPayment.date || ''}
                    onChange={(e) => setEditingPayment((prev) => ({ ...prev, date: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Amount Paid ({state.settings.currencySymbol}) *</label>
                  <input
                    type="number"
                    value={editingPayment.amount || ''}
                    onChange={(e) => setEditingPayment((prev) => ({ ...prev, amount: Number(e.target.value) }))}
                    placeholder="5000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Payment Method</label>
                  <select
                    value={editingPayment.paymentMethod || 'Cash'}
                    onChange={(e) => setEditingPayment((prev) => ({ ...prev, paymentMethod: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="JazzCash">JazzCash</option>
                    <option value="EasyPaisa">EasyPaisa</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Ref # / ID</label>
                  <input
                    type="text"
                    value={editingPayment.referenceNumber || ''}
                    onChange={(e) => setEditingPayment((prev) => ({ ...prev, referenceNumber: e.target.value }))}
                    placeholder="e.g. TXN-88192"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Week Assignment Tag (Optional)</label>
                <input
                  type="text"
                  value={editingPayment.weekLabel || ''}
                  onChange={(e) => setEditingPayment((prev) => ({ ...prev, weekLabel: e.target.value }))}
                  placeholder="e.g. Week 1 (Jul 01 - Jul 07)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Notes / Description (Optional)</label>
                <input
                  type="text"
                  value={editingPayment.notes || ''}
                  onChange={(e) => setEditingPayment((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="e.g. Advance payment / Full week settlement"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              {editingPayment.id && onDeletePayment ? (
                <button
                  onClick={() => {
                    if (confirm('Delete this payment record?')) {
                      onDeletePayment(editingPayment.id!);
                      setIsPaymentModalOpen(false);
                    }
                  }}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Delete Payment
                </button>
              ) : <div />}
              <div className="flex items-center gap-2">
                <button onClick={() => setIsPaymentModalOpen(false)} className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer">Cancel</button>
                <button
                  onClick={() => {
                    if (!editingPayment.workerId || !editingPayment.amount) return alert('Please select a worker and enter payment amount.');
                    if (onSavePayment) onSavePayment(editingPayment);
                    setIsPaymentModalOpen(false);
                  }}
                  className="px-3.5 py-1.5 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition cursor-pointer shadow-xs"
                >
                  Confirm & Save Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};