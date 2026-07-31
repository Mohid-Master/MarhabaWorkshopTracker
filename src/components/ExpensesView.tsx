import React, { useState } from 'react';
import {
  Coffee,
  Droplets,
  Wrench,
  Zap,
  Package,
  Plus,
  Search,
  Calendar,
  Clock,
  Trash2,
  Edit2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Folder,
  FolderOpen,
  TrendingUp,
  Receipt,
  DollarSign,
  PieChart,
  Tag,
  Vault,
  ArrowDownRight,
  ArrowUpRight,
  History,
  Filter,
} from 'lucide-react';
import { AppState, WorkshopExpense, ExpenseCategory, PettyCashDeposit } from '../types';
import {
  formatCurrency,
  formatMonthDisplay,
  getPreviousMonthKeyString,
  getNextMonthKeyString,
  getWorkshopExpenseTotals,
  getPettyCashVaultTotals,
} from '../lib/storage';

interface ExpensesViewProps {
  state: AppState;
  onSaveExpense: (expense: Partial<WorkshopExpense>) => void;
  onDeleteExpense: (expenseId: string) => void;
  onSavePettyDeposit?: (deposit: Partial<PettyCashDeposit>) => void;
  onSaveDeposit?: (deposit: Partial<PettyCashDeposit>) => void;
  onDeleteDeposit?: (depositId: string) => void;
  onDeletePettyDeposit?: (depositId: string) => void;
}

const CATEGORIES: { name: ExpenseCategory; icon: any; color: string; bgColor: string }[] = [
  { name: 'Tea & Refreshments', icon: Coffee, color: 'text-amber-600', bgColor: 'bg-amber-50 border-amber-200' },
  { name: 'Water & Ice', icon: Droplets, color: 'text-blue-600', bgColor: 'bg-blue-50 border-blue-200' },
  { name: 'Workshop Supplies', icon: Package, color: 'text-indigo-600', bgColor: 'bg-indigo-50 border-indigo-200' },
  { name: 'Maintenance & Repairs', icon: Wrench, color: 'text-rose-600', bgColor: 'bg-rose-50 border-rose-200' },
  { name: 'Fuel & Transport', icon: Zap, color: 'text-purple-600', bgColor: 'bg-purple-50 border-purple-200' },
  { name: 'Utilities & Bills', icon: Tag, color: 'text-emerald-600', bgColor: 'bg-emerald-50 border-emerald-200' },
  { name: 'Miscellaneous', icon: Receipt, color: 'text-slate-600', bgColor: 'bg-slate-50 border-slate-200' },
];

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  state,
  onSaveExpense,
  onDeleteExpense,
  onSavePettyDeposit,
  onSaveDeposit,
  onDeleteDeposit,
  onDeletePettyDeposit,
}) => {
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(() =>
    new Date().toISOString().slice(0, 7)
  );

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [paidByFilter, setPaidByFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  // Layout View Mode & Daily Date Folding state
  const [viewLayout, setViewLayout] = useState<'grouped' | 'table'>('grouped');
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({});

  const toggleDateFold = (dateStr: string) => {
    setExpandedDates((prev) => ({
      ...prev,
      [dateStr]: prev[dateStr] === false ? true : false, // default true if undefined
    }));
  };

  const expandAllDates = () => {
    const next: Record<string, boolean> = {};
    Object.keys(dateGroupsMap).forEach((d) => { next[d] = true; });
    setExpandedDates(next);
  };

  const collapseAllDates = () => {
    const next: Record<string, boolean> = {};
    Object.keys(dateGroupsMap).forEach((d) => { next[d] = false; });
    setExpandedDates(next);
  };

  const formatDateGroupLabel = (dateStr: string) => {
    if (!dateStr || dateStr === 'Undated') return 'Undated Expenses';
    const todayStr = new Date().toISOString().slice(0, 10);
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    try {
      const dateObj = new Date(dateStr + 'T00:00:00');
      const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

      if (dateStr === todayStr) {
        return `Today — ${dayName}`;
      } else if (dateStr === yesterdayStr) {
        return `Yesterday — ${dayName}`;
      }
      return dayName;
    } catch (e) {
      return dateStr;
    }
  };

  const handleDeleteDepositItem = (depositId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (confirm('Are you sure you want to delete this petty cash deposit entry?')) {
      const delFn = onDeleteDeposit || onDeletePettyDeposit;
      if (delFn) {
        delFn(depositId);
      } else {
        alert('Delete handler not available.');
      }
    }
  };

  // Modals
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Partial<WorkshopExpense> | null>(null);

  const [isVaultModalOpen, setIsVaultModalOpen] = useState(false);
  const [editingDeposit, setEditingDeposit] = useState<Partial<PettyCashDeposit> | null>(null);
  const [showVaultHistory, setShowVaultHistory] = useState(false);

  const expensesList = state.workshopExpenses || [];
  const depositsList = state.pettyCashDeposits || [];

  const totals = getWorkshopExpenseTotals(expensesList, selectedMonthKey);
  const vaultTotals = getPettyCashVaultTotals(depositsList, expensesList);

  const handlePrevMonth = () => setSelectedMonthKey(getPreviousMonthKeyString(selectedMonthKey));
  const handleNextMonth = () => setSelectedMonthKey(getNextMonthKeyString(selectedMonthKey));

  const getCurrentTimeStr = () => {
    const d = new Date();
    const hrs = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    return `${hrs}:${mins}`;
  };

  const openNewExpenseModal = (presetCategory?: ExpenseCategory, presetTitle?: string, presetAmount?: number) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    setEditingExpense({
      date: todayStr,
      time: getCurrentTimeStr(),
      category: presetCategory || 'Tea & Refreshments',
      title: presetTitle || '',
      amount: presetAmount || undefined,
      paidBy: 'Petty Cash Vault',
      notes: '',
    });
    setIsExpenseModalOpen(true);
  };

  const openEditExpenseModal = (exp: WorkshopExpense) => {
    setEditingExpense(exp);
    setIsExpenseModalOpen(true);
  };

  const openNewVaultModal = () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    setEditingDeposit({
      date: todayStr,
      time: getCurrentTimeStr(),
      amount: 5000,
      addedBy: 'Shop Owner',
      notes: 'Petty cash fund allocation',
    });
    setIsVaultModalOpen(true);
  };

  // Filtered Expenses
  const filteredExpenses = expensesList.filter((e) => {
    const matchesMonth = e.date.slice(0, 7) === selectedMonthKey;
    const matchesCat = categoryFilter === 'all' || e.category === categoryFilter;
    const matchesPaid =
      paidByFilter === 'all' ||
      (paidByFilter === 'vault' && (e.paidBy === 'Petty Cash Vault' || e.paidBy === 'Cash' || !e.paidBy)) ||
      (paidByFilter === 'owner' && e.paidBy === 'Shop Owner');

    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      !searchQuery ||
      e.title.toLowerCase().includes(searchLower) ||
      (e.notes || '').toLowerCase().includes(searchLower) ||
      (e.paidBy || '').toLowerCase().includes(searchLower);

    return matchesMonth && matchesCat && matchesPaid && matchesSearch;
  });

  filteredExpenses.sort((a, b) => {
    const timeA = `${a.date}T${a.time || '00:00'}`;
    const timeB = `${b.date}T${b.time || '00:00'}`;
    return sortOrder === 'newest' ? timeB.localeCompare(timeA) : timeA.localeCompare(timeB);
  });

  // Group filtered expenses daily date-wise
  const dateGroupsMap: Record<string, WorkshopExpense[]> = {};
  filteredExpenses.forEach((exp) => {
    const d = exp.date || 'Undated';
    if (!dateGroupsMap[d]) dateGroupsMap[d] = [];
    dateGroupsMap[d].push(exp);
  });

  const sortedDates = Object.keys(dateGroupsMap).sort((a, b) => {
    return sortOrder === 'newest' ? b.localeCompare(a) : a.localeCompare(b);
  });

  return (
    <div className="space-y-5 pb-20">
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
            Workshop Expenses & Petty Cash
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

      {/* Petty Cash Vault Hero Card */}
      <div className="bg-linear-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-2xl p-5 shadow-md border border-slate-700/60 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-700/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Vault className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                Workshop Petty Cash Vault Fund
              </span>
              <h3 className="text-xl font-bold text-white mt-0.5 flex items-center gap-2">
                <span>Current Cash In Drawer:</span>
                <span className={vaultTotals.currentVaultBalance < 2000 ? 'text-amber-400' : 'text-emerald-400'}>
                  {formatCurrency(vaultTotals.currentVaultBalance, state.settings.currencySymbol)}
                </span>
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowVaultHistory(!showVaultHistory)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition flex items-center gap-1.5 cursor-pointer border border-slate-600"
            >
              <History className="w-3.5 h-3.5 text-indigo-400" />
              <span>{showVaultHistory ? 'Hide Vault History' : 'Vault History'}</span>
            </button>

            <button
              onClick={openNewVaultModal}
              className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Deposit Cash Funds</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700/60 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total Funds Added
              </div>
              <div className="text-lg font-bold text-emerald-400 mt-0.5">
                {formatCurrency(vaultTotals.totalDeposits, state.settings.currencySymbol)}
              </div>
            </div>
            <ArrowUpRight className="w-5 h-5 text-emerald-400" />
          </div>

          <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700/60 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Spent From Vault
              </div>
              <div className="text-lg font-bold text-rose-400 mt-0.5">
                {formatCurrency(vaultTotals.totalSpentFromVault, state.settings.currencySymbol)}
              </div>
            </div>
            <ArrowDownRight className="w-5 h-5 text-rose-400" />
          </div>

          <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700/60 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Vault Cash Status
              </div>
              <div className="text-xs font-semibold text-slate-200 mt-1">
                {vaultTotals.currentVaultBalance > 5000
                  ? 'Healthy Fund Balance'
                  : vaultTotals.currentVaultBalance > 0
                  ? 'Low Petty Cash Warning'
                  : 'Vault Depleted (Replenish)'}
              </div>
            </div>
          </div>
        </div>

        {/* Expandable Vault Deposit Logs */}
        {showVaultHistory && (
          <div className="bg-slate-950/80 rounded-xl p-4 border border-slate-800 space-y-3 animate-in fade-in duration-200">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Vault className="w-3.5 h-3.5" />
                Petty Cash Fund Deposits Log ({depositsList.length} Entries)
              </span>
              <span className="text-[10px] text-slate-400 font-normal">
                Click pencil to edit or trash to delete deposits
              </span>
            </h4>

            {depositsList.length === 0 ? (
              <p className="text-xs text-slate-400">No cash deposits recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-800/80 text-xs">
                {depositsList.map((dep) => (
                  <div key={dep.id} className="py-2 flex items-center justify-between hover:bg-slate-900/60 rounded px-2 transition">
                    <div>
                      <span className="font-semibold text-slate-200">{dep.date}</span>
                      {dep.time && <span className="ml-2 text-[10px] text-slate-400">@{dep.time}</span>}
                      <span className="ml-2 text-slate-400">by {dep.addedBy}</span>
                      {dep.notes && <span className="ml-2 italic text-slate-500">({dep.notes})</span>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-emerald-400">
                        +{formatCurrency(dep.amount, state.settings.currencySymbol)}
                      </span>
                      <button
                        onClick={() => {
                          setEditingDeposit(dep);
                          setIsVaultModalOpen(true);
                        }}
                        className="p-1 rounded text-slate-400 hover:text-white transition cursor-pointer"
                        title="Edit Deposit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => handleDeleteDepositItem(dep.id, e)}
                        className="p-1 rounded text-rose-400 hover:text-rose-300 hover:bg-slate-800 transition cursor-pointer"
                        title="Delete Deposit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Today Spending */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Today's Spending
            </span>
            <div className="p-1.5 rounded-md bg-amber-50 text-amber-600">
              <Coffee className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold text-slate-900">
              {formatCurrency(totals.todaySpent, state.settings.currencySymbol)}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Daily tea, water & minor shop needs
            </p>
          </div>
        </div>

        {/* 7-Day Spending */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Last 7 Days (Weekly)
            </span>
            <div className="p-1.5 rounded-md bg-blue-50 text-blue-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold text-slate-900">
              {formatCurrency(totals.weekSpent, state.settings.currencySymbol)}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Weekly operational expenses
            </p>
          </div>
        </div>

        {/* Monthly Total */}
        <div className="bg-slate-900 text-white rounded-xl p-4 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
              {formatMonthDisplay(selectedMonthKey)} Total
            </span>
            <div className="p-1.5 rounded-md bg-slate-800 text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold text-white">
              {formatCurrency(totals.monthTotal, state.settings.currencySymbol)}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Total {totals.expensesCount} petty entries logged
            </p>
          </div>
        </div>
      </div>

      {/* Quick Action Shortcuts Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Quick Log Frequent Daily Necessities
          </span>
          <button
            onClick={() => openNewExpenseModal()}
            className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            <span>Custom Expense</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            onClick={() => openNewExpenseModal('Tea & Refreshments', 'Daily Tea', 200)}
            className="p-2.5 bg-amber-50/70 hover:bg-amber-100 border border-amber-200 rounded-lg text-left transition cursor-pointer group"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
              <Coffee className="w-3.5 h-3.5 text-amber-600" />
              <span>+ Tea Only</span>
            </div>
            <p className="text-[10px] text-amber-700 mt-0.5">Pre-filled Rs 200</p>
          </button>

          <button
            onClick={() => openNewExpenseModal('Water & Ice', 'Drinking Water Bottle / Can', 100)}
            className="p-2.5 bg-blue-50/70 hover:bg-blue-100 border border-blue-200 rounded-lg text-left transition cursor-pointer group"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-900">
              <Droplets className="w-3.5 h-3.5 text-blue-600" />
              <span>+ Water</span>
            </div>
            <p className="text-[10px] text-blue-700 mt-0.5">Pre-filled Rs 100</p>
          </button>

          <button
            onClick={() => openNewExpenseModal('Workshop Supplies', 'Sandpaper, Glue or Tape Consumable', 500)}
            className="p-2.5 bg-indigo-50/70 hover:bg-indigo-100 border border-indigo-200 rounded-lg text-left transition cursor-pointer group"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
              <Package className="w-3.5 h-3.5 text-indigo-600" />
              <span>+ Minor Supply</span>
            </div>
            <p className="text-[10px] text-indigo-700 mt-0.5">Pre-filled Rs 500</p>
          </button>

          <button
            onClick={() => openNewExpenseModal('Maintenance & Repairs', 'Minor Tool / Generator Service', 1500)}
            className="p-2.5 bg-rose-50/70 hover:bg-rose-100 border border-rose-200 rounded-lg text-left transition cursor-pointer group"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-900">
              <Wrench className="w-3.5 h-3.5 text-rose-600" />
              <span>+ Repair Service</span>
            </div>
            <p className="text-[10px] text-rose-700 mt-0.5">Pre-filled Rs 1500</p>
          </button>
        </div>
      </div>

      {/* Category Wise Monthly Spending Distribution */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
            <PieChart className="w-4 h-4 text-indigo-600" />
            Monthly Category Breakdown ({formatMonthDisplay(selectedMonthKey)})
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const amount = totals.categoryBreakdown[cat.name] || 0;
            const pct = totals.monthTotal > 0 ? Math.round((amount / totals.monthTotal) * 100) : 0;

            return (
              <div
                key={cat.name}
                onClick={() => setCategoryFilter(cat.name === categoryFilter ? 'all' : cat.name)}
                className={`p-3 rounded-lg border text-xs cursor-pointer transition ${
                  categoryFilter === cat.name
                    ? 'ring-2 ring-indigo-600 bg-slate-50 border-slate-300'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Icon className={`w-3.5 h-3.5 ${cat.color}`} />
                  <span className="text-[10px] font-bold text-slate-400">{pct}%</span>
                </div>
                <div className="font-semibold text-slate-900 truncate" title={cat.name}>
                  {cat.name}
                </div>
                <div className="font-bold text-slate-900 mt-1">
                  {formatCurrency(amount, state.settings.currencySymbol)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Operational Expense Ledger Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-semibold text-slate-900 text-base flex items-center gap-2">
              <Receipt className="w-4 h-4 text-amber-600" />
              <span>Daily Operational Expense Ledger</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Organized daily expenses with fold/unfold category groups for easy tracking
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* View Mode Toggle */}
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewLayout('grouped')}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer flex items-center gap-1 ${
                  viewLayout === 'grouped'
                    ? 'bg-white text-indigo-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Daily Fold Groups</span>
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('table')}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer flex items-center gap-1 ${
                  viewLayout === 'table'
                    ? 'bg-white text-indigo-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>All Rows Table</span>
              </button>
            </div>

            {viewLayout === 'grouped' && (
              <div className="flex items-center gap-1 text-[11px]">
                <button
                  type="button"
                  onClick={expandAllDates}
                  className="px-2 py-1 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Unfold All
                </button>
                <button
                  type="button"
                  onClick={collapseAllDates}
                  className="px-2 py-1 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Fold All
                </button>
              </div>
            )}

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={paidByFilter}
              onChange={(e) => setPaidByFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none"
            >
              <option value="all">All Funding</option>
              <option value="vault">Petty Vault Cash</option>
              <option value="owner">Shop Owner</option>
            </select>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as any)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none"
            >
              <option value="newest">Newest Dates First</option>
              <option value="oldest">Oldest Dates First</option>
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search expense..."
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none w-32 sm:w-40"
              />
            </div>
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="text-center py-8 bg-slate-50 rounded-lg border border-dashed border-slate-200 space-y-2">
            <Coffee className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs text-slate-500 font-medium">
              No workshop expenses recorded for {formatMonthDisplay(selectedMonthKey)}.
            </p>
            <button
              onClick={() => openNewExpenseModal()}
              className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              + Record Expense Item
            </button>
          </div>
        ) : viewLayout === 'grouped' ? (
          /* DAILY DATE-WISE GROUPED ACCORDIONS (FOLD / UNFOLD) */
          <div className="space-y-3">
            {sortedDates.map((dateStr) => {
              const dateItems = dateGroupsMap[dateStr] || [];
              const dateTotal = dateItems.reduce((sum, item) => sum + item.amount, 0);
              const isExpanded = expandedDates[dateStr] !== false; // Default expanded

              return (
                <div
                  key={dateStr}
                  className="border border-slate-200 rounded-xl overflow-hidden transition shadow-2xs"
                >
                  {/* Daily Accordion Header */}
                  <div
                    onClick={() => toggleDateFold(dateStr)}
                    className="p-3 bg-slate-50 hover:bg-slate-100/80 transition cursor-pointer flex items-center justify-between select-none"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg border bg-indigo-50 border-indigo-200 text-indigo-600">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-xs sm:text-sm text-slate-900 flex items-center gap-2">
                          <span>{formatDateGroupLabel(dateStr)}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-bold">
                            {dateItems.length} {dateItems.length === 1 ? 'expense' : 'expenses'}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {dateStr} · Daily Spent: {formatCurrency(dateTotal, state.settings.currencySymbol)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="font-bold text-xs sm:text-sm text-slate-900">
                          {formatCurrency(dateTotal, state.settings.currencySymbol)}
                        </div>
                        <span className="text-[10px] text-indigo-600 font-medium">
                          {isExpanded ? 'Click to fold' : 'Click to unfold'}
                        </span>
                      </div>
                      <div className="p-1 rounded-md bg-white border border-slate-200 text-slate-500">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>

                  {/* Unfolded Daily Expense Items List */}
                  {isExpanded && (
                    <div className="border-t border-slate-200 bg-white p-3 space-y-2 animate-in fade-in duration-150">
                      <div className="divide-y divide-slate-100 text-xs">
                        {dateItems.map((exp) => {
                          const catObj = CATEGORIES.find((c) => c.name === exp.category);
                          const Icon = catObj?.icon || Receipt;
                          return (
                            <div
                              key={exp.id}
                              className="py-2.5 px-2 hover:bg-slate-50 rounded-lg transition flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-slate-900 text-xs">{exp.title}</span>
                                  <span className={`text-[10px] px-2 py-0.5 rounded-md border font-bold flex items-center gap-1 ${catObj?.bgColor || 'bg-slate-100'} ${catObj?.color || 'text-slate-700'}`}>
                                    <Icon className="w-3 h-3" />
                                    <span>{exp.category}</span>
                                  </span>
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                                    {exp.paidBy || 'Petty Cash Vault'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium">
                                  {exp.time && <span>Time: {exp.time}</span>}
                                  {exp.notes && <span className="italic text-slate-500">"{exp.notes}"</span>}
                                </div>
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-3">
                                <span className="font-bold text-xs sm:text-sm text-slate-900">
                                  {formatCurrency(exp.amount, state.settings.currencySymbol)}
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => openEditExpenseModal(exp)}
                                    className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                                    title="Edit Expense"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (confirm('Delete this expense entry?')) {
                                        onDeleteExpense(exp.id);
                                      }
                                    }}
                                    className="p-1 rounded text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                                    title="Delete Expense"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={() => {
                            setEditingExpense({
                              date: dateStr,
                              title: '',
                              amount: 0,
                              category: 'Tea & Water',
                              paidBy: 'Petty Cash Vault',
                              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
                              notes: '',
                            });
                            setIsExpenseModalOpen(true);
                          }}
                          className="px-2.5 py-1 rounded text-[11px] font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition flex items-center gap-1 cursor-pointer border border-indigo-200"
                        >
                          <Plus className="w-3 h-3 text-indigo-600" />
                          <span>Add Entry on {dateStr}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          /* FULL TABLE VIEW MODE */
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3 font-bold">Date & Time</th>
                  <th className="py-2.5 px-3 font-bold">Category</th>
                  <th className="py-2.5 px-3 font-bold">Item Title & Details</th>
                  <th className="py-2.5 px-3 font-bold">Paid By</th>
                  <th className="py-2.5 px-3 font-bold text-right">Amount</th>
                  <th className="py-2.5 px-3 font-bold text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredExpenses.map((exp) => {
                  const categoryObj = CATEGORIES.find((c) => c.name === exp.category) || CATEGORIES[6];
                  const Icon = categoryObj.icon;

                  return (
                    <tr key={exp.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-2.5 px-3 whitespace-nowrap text-slate-900 font-semibold">
                        <div>{exp.date}</div>
                        {exp.time && (
                          <div className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{exp.time}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${categoryObj.bgColor} ${categoryObj.color}`}>
                          <Icon className="w-3 h-3" />
                          <span>{exp.category}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-900">
                        <div className="font-semibold">{exp.title}</div>
                        {exp.notes && (
                          <div className="text-[11px] text-slate-400 italic mt-0.5">
                            "{exp.notes}"
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        <span className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-medium text-slate-700">
                          {exp.paidBy || 'Petty Cash Vault'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900 whitespace-nowrap">
                        {formatCurrency(exp.amount, state.settings.currencySymbol)}
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => openEditExpenseModal(exp)}
                            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                            title="Edit Expense"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm('Delete this expense entry?')) {
                                onDeleteExpense(exp.id);
                              }
                            }}
                            className="p-1 rounded-md text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                            title="Delete Expense"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* --- MODAL: Add / Edit Workshop Expense --- */}
      {isExpenseModalOpen && editingExpense && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl p-5 shadow-xl space-y-4 animate-in fade-in zoom-in duration-200">
            <h3 className="font-semibold text-lg text-slate-900">
              {editingExpense.id ? 'Edit Expense Entry' : 'Record Workshop Expense'}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Expense Category *
                </label>
                <select
                  value={editingExpense.category || 'Tea & Refreshments'}
                  onChange={(e) =>
                    setEditingExpense((prev) => ({ ...prev, category: e.target.value as ExpenseCategory }))
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Item Description / Title *
                </label>
                <input
                  type="text"
                  value={editingExpense.title || ''}
                  onChange={(e) =>
                    setEditingExpense((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="e.g. Tea & Biscuits for 8 workers"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Amount ({state.settings.currencySymbol}) *
                  </label>
                  <input
                    type="number"
                    value={editingExpense.amount ?? ''}
                    onChange={(e) =>
                      setEditingExpense((prev) => ({
                        ...prev,
                        amount: Number(e.target.value),
                      }))
                    }
                    placeholder="400"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={editingExpense.date || ''}
                    onChange={(e) =>
                      setEditingExpense((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Time (HH:mm)
                  </label>
                  <input
                    type="time"
                    value={editingExpense.time || '10:00'}
                    onChange={(e) =>
                      setEditingExpense((prev) => ({ ...prev, time: e.target.value }))
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Paid By / Account
                  </label>
                  <select
                    value={editingExpense.paidBy || 'Petty Cash Vault'}
                    onChange={(e) =>
                      setEditingExpense((prev) => ({ ...prev, paidBy: e.target.value }))
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
                  >
                    <option value="Petty Cash Vault">Petty Cash Vault</option>
                    <option value="Shop Owner">Shop Owner</option>
                    <option value="Manager">Manager</option>
                    <option value="JazzCash / EasyPaisa">JazzCash / EasyPaisa</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Receipt Ref # (Optional)
                </label>
                <input
                  type="text"
                  value={editingExpense.receiptRef || ''}
                  onChange={(e) =>
                    setEditingExpense((prev) => ({ ...prev, receiptRef: e.target.value }))
                  }
                  placeholder="REC-001"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={editingExpense.notes || ''}
                  onChange={(e) =>
                    setEditingExpense((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="Additional remarks..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsExpenseModalOpen(false)}
                className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!editingExpense.title || !editingExpense.amount) {
                    return alert('Please fill in title and amount.');
                  }
                  onSaveExpense(editingExpense);
                  setIsExpenseModalOpen(false);
                }}
                className="px-3.5 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer shadow-xs"
              >
                Save Expense
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: Add Petty Cash Deposit to Vault --- */}
      {isVaultModalOpen && editingDeposit && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl p-5 shadow-xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Vault className="w-5 h-5 text-amber-600" />
              <h3 className="font-semibold text-lg text-slate-900">
                Deposit Funds to Petty Cash Vault
              </h3>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Deposit Amount ({state.settings.currencySymbol}) *
                </label>
                <input
                  type="number"
                  value={editingDeposit.amount ?? 5000}
                  onChange={(e) =>
                    setEditingDeposit((prev) => ({ ...prev, amount: Number(e.target.value) }))
                  }
                  placeholder="5000"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-sm font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={editingDeposit.date || ''}
                    onChange={(e) =>
                      setEditingDeposit((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Time
                  </label>
                  <input
                    type="time"
                    value={editingDeposit.time || '09:00'}
                    onChange={(e) =>
                      setEditingDeposit((prev) => ({ ...prev, time: e.target.value }))
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Added By *
                </label>
                <input
                  type="text"
                  value={editingDeposit.addedBy || 'Shop Owner'}
                  onChange={(e) =>
                    setEditingDeposit((prev) => ({ ...prev, addedBy: e.target.value }))
                  }
                  placeholder="e.g. Shop Owner"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={editingDeposit.notes || ''}
                  onChange={(e) =>
                    setEditingDeposit((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="e.g. Cash drawer replenishment"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              {editingDeposit.id ? (
                <button
                  type="button"
                  onClick={() => {
                    handleDeleteDepositItem(editingDeposit.id!);
                    setIsVaultModalOpen(false);
                  }}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Deposit</span>
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsVaultModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (editingDeposit.amount === undefined || editingDeposit.amount < 0) {
                      return alert('Please enter a valid deposit amount (0 or more).');
                    }
                    const saveFn = onSavePettyDeposit || onSaveDeposit;
                    if (saveFn) {
                      saveFn(editingDeposit);
                    } else {
                      console.error('No deposit handler provided!');
                    }
                    setIsVaultModalOpen(false);
                  }}
                  className="px-3.5 py-1.5 rounded-md bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-600 transition cursor-pointer shadow-xs"
                >
                  {editingDeposit.id ? 'Update Deposit' : 'Deposit Funds'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
