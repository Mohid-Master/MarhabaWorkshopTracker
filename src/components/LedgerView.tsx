import React, { useState } from 'react';
import {
  Layers,
  Plus,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Edit3,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Building2,
  Receipt,
  CheckCircle2,
  Calendar,
  Clock,
  CreditCard,
  FileText,
} from 'lucide-react';
import { AppState, Supplier, SupplierLedgerMonth, LedgerItem, LedgerReceipt, UnitType } from '../types';
import {
  formatCurrency,
  formatMonthDisplay,
  getPreviousMonthKeyString,
  getNextMonthKeyString,
  getLedgerMonthTotals,
} from '../lib/storage';

interface LedgerViewProps {
  state: AppState;
  onSaveSupplier: (supplier: Partial<Supplier>) => void;
  onDeleteSupplier: (supplierId: string) => void;
  onUpdateLedgerMonth: (ledger: SupplierLedgerMonth) => void;
}

const MEASUREMENT_PILLS: UnitType[] = ['Pcs', 'SqFt', 'Kgs', 'Ltr', 'Bottle', 'Ft', 'Bag', 'Sheet', 'Roll'];

export const LedgerView: React.FC<LedgerViewProps> = ({
  state,
  onSaveSupplier,
  onDeleteSupplier,
  onUpdateLedgerMonth,
}) => {
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(
    () => state.suppliers[0]?.id || ''
  );

  // Modals
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Partial<Supplier> | null>(null);

  // Single Item Modal (Legacy / Quick)
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<LedgerItem> | null>(null);

  // Multi-Item Receipt Modal
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [editingReceipt, setEditingReceipt] = useState<{
    id?: string;
    receiptNo: string;
    date: string;
    time: string;
    items: LedgerItem[];
    amountPaid: number;
    paymentMethod: string;
    notes: string;
  } | null>(null);

  // Draft Item inside Receipt Modal
  const [draftItem, setDraftItem] = useState<{
    name: string;
    qty: number;
    unit: UnitType | string;
    price: number;
  }>({
    name: '',
    qty: 1,
    unit: 'Pcs',
    price: 0,
  });

  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [overrideBalanceInput, setOverrideBalanceInput] = useState<number>(0);

  const prevMonthKey = getPreviousMonthKeyString(selectedMonthKey);

  const activeSupplier = state.suppliers.find((s) => s.id === selectedSupplierId) || state.suppliers[0];

  // Current month ledger totals
  const currentTotals = activeSupplier
    ? getLedgerMonthTotals(activeSupplier.id, selectedMonthKey, state.ledgers)
    : { oldBalance: 0, currentTotal: 0, amountPaid: 0, newBalance: 0, items: [], receipts: [], notes: '', isManualOverride: false };

  // Previous month ledger totals for comparison
  const prevTotals = activeSupplier
    ? getLedgerMonthTotals(activeSupplier.id, prevMonthKey, state.ledgers)
    : { oldBalance: 0, currentTotal: 0, amountPaid: 0, newBalance: 0, items: [], receipts: [], notes: '', isManualOverride: false };

  const handlePrevMonth = () => setSelectedMonthKey(getPreviousMonthKeyString(selectedMonthKey));
  const handleNextMonth = () => setSelectedMonthKey(getNextMonthKeyString(selectedMonthKey));

  // Payment amount handler
  const handleAmountPaidChange = (newPaid: number) => {
    if (!activeSupplier) return;

    const existingMonthLedger = state.ledgers.find(
      (l) => l.supplierId === activeSupplier.id && l.monthKey === selectedMonthKey
    ) || {
      supplierId: activeSupplier.id,
      monthKey: selectedMonthKey,
      oldBalance: currentTotals.oldBalance,
      amountPaid: 0,
      items: [],
      receipts: [],
    };

    onUpdateLedgerMonth({
      ...existingMonthLedger,
      amountPaid: newPaid,
    });
  };

  // Open Multi-Item Receipt Modal
  const openNewReceiptModal = () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const nowTime = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
    const count = (currentTotals.receipts?.length || 0) + 1;
    setEditingReceipt({
      receiptNo: `REC-${todayStr.replace(/-/g, '')}-${String(count).padStart(2, '0')}`,
      date: todayStr,
      time: nowTime,
      items: [],
      amountPaid: 0,
      paymentMethod: 'Cash',
      notes: '',
    });
    setDraftItem({ name: '', qty: 1, unit: 'Pcs', price: 0 });
    setIsReceiptModalOpen(true);
  };

  const openEditReceiptModal = (rec: LedgerReceipt) => {
    setEditingReceipt({
      id: rec.id,
      receiptNo: rec.receiptNo,
      date: rec.date,
      time: rec.time || '12:00',
      items: [...(rec.items || [])],
      amountPaid: rec.amountPaid || 0,
      paymentMethod: rec.paymentMethod || 'Cash',
      notes: rec.notes || '',
    });
    setDraftItem({ name: '', qty: 1, unit: 'Pcs', price: 0 });
    setIsReceiptModalOpen(true);
  };

  // Add Item to Draft Receipt
  const handleAddDraftItemToReceipt = () => {
    if (!editingReceipt) return;
    if (!draftItem.name.trim()) {
      return alert('Please enter material/item name.');
    }
    const qty = Number(draftItem.qty) || 1;
    const price = Number(draftItem.price) || 0;
    const amount = Math.round(qty * price);

    const newItem: LedgerItem = {
      id: 'li-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      sno: editingReceipt.items.length + 1,
      name: draftItem.name.trim(),
      qty,
      unit: draftItem.unit || 'Pcs',
      price,
      amount,
      date: editingReceipt.date,
      time: editingReceipt.time,
      receiptNo: editingReceipt.receiptNo,
    };

    setEditingReceipt((prev) =>
      prev
        ? {
            ...prev,
            items: [...prev.items, newItem],
          }
        : null
    );

    setDraftItem({ name: '', qty: 1, unit: draftItem.unit || 'Pcs', price: 0 });
  };

  const handleRemoveDraftItemFromReceipt = (itemId: string) => {
    if (!editingReceipt) return;
    setEditingReceipt((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.filter((it) => it.id !== itemId),
          }
        : null
    );
  };

  // Save Multi-Item Receipt
  const handleSaveReceipt = () => {
    if (!activeSupplier || !editingReceipt) return;
    if (editingReceipt.items.length === 0) {
      return alert('Please add at least 1 material item to this receipt before saving.');
    }

    const receiptTotal = editingReceipt.items.reduce((sum, i) => sum + (i.amount || 0), 0);
    const receiptId = editingReceipt.id || 'rec-' + Date.now();

    const finalReceipt: LedgerReceipt = {
      id: receiptId,
      receiptNo: editingReceipt.receiptNo || `REC-${editingReceipt.date}`,
      date: editingReceipt.date,
      time: editingReceipt.time,
      items: editingReceipt.items.map((it, idx) => ({
        ...it,
        sno: idx + 1,
        date: editingReceipt.date,
        time: editingReceipt.time,
        receiptId,
        receiptNo: editingReceipt.receiptNo,
      })),
      totalAmount: receiptTotal,
      amountPaid: Number(editingReceipt.amountPaid) || 0,
      paymentMethod: editingReceipt.paymentMethod || 'Cash',
      notes: editingReceipt.notes || '',
    };

    const existingMonthLedger = state.ledgers.find(
      (l) => l.supplierId === activeSupplier.id && l.monthKey === selectedMonthKey
    ) || {
      supplierId: activeSupplier.id,
      monthKey: selectedMonthKey,
      oldBalance: currentTotals.oldBalance,
      amountPaid: 0,
      items: [],
      receipts: [],
    };

    let updatedReceipts = [...(existingMonthLedger.receipts || [])];
    if (editingReceipt.id) {
      updatedReceipts = updatedReceipts.map((r) => (r.id === editingReceipt.id ? finalReceipt : r));
    } else {
      updatedReceipts.push(finalReceipt);
    }

    onUpdateLedgerMonth({
      ...existingMonthLedger,
      receipts: updatedReceipts,
    });

    setIsReceiptModalOpen(false);
  };

  const handleDeleteReceipt = (receiptId: string) => {
    if (!activeSupplier) return;
    if (!confirm('Are you sure you want to delete this receipt and all its items?')) return;

    const existingMonthLedger = state.ledgers.find(
      (l) => l.supplierId === activeSupplier.id && l.monthKey === selectedMonthKey
    );
    if (!existingMonthLedger) return;

    const updatedReceipts = (existingMonthLedger.receipts || []).filter((r) => r.id !== receiptId);

    onUpdateLedgerMonth({
      ...existingMonthLedger,
      receipts: updatedReceipts,
    });
  };

  // Single Item Save (Fallback / Legacy)
  const handleSaveLineItem = (itemData: Partial<LedgerItem>) => {
    if (!activeSupplier) return;

    const existingMonthLedger = state.ledgers.find(
      (l) => l.supplierId === activeSupplier.id && l.monthKey === selectedMonthKey
    ) || {
      supplierId: activeSupplier.id,
      monthKey: selectedMonthKey,
      oldBalance: currentTotals.oldBalance,
      amountPaid: 0,
      items: [],
      receipts: [],
    };

    let updatedItems = [...existingMonthLedger.items];

    const qty = Number(itemData.qty) || 0;
    const price = Number(itemData.price) || 0;
    const amount = Math.round(qty * price);

    if (itemData.id) {
      updatedItems = updatedItems.map((it) =>
        it.id === itemData.id ? ({ ...it, ...itemData, qty, price, amount } as LedgerItem) : it
      );
    } else {
      const newItem: LedgerItem = {
        id: 'li-' + Date.now(),
        sno: updatedItems.length + 1,
        name: itemData.name || 'Material Item',
        qty,
        unit: itemData.unit || 'Pcs',
        price,
        amount,
        date: itemData.date || new Date().toISOString().slice(0, 10),
      };
      updatedItems.push(newItem);
    }

    updatedItems = updatedItems.map((it, idx) => ({ ...it, sno: idx + 1 }));

    onUpdateLedgerMonth({
      ...existingMonthLedger,
      items: updatedItems,
    });

    setIsItemModalOpen(false);
  };

  const handleDeleteLineItem = (itemId: string) => {
    if (!activeSupplier) return;
    const existingMonthLedger = state.ledgers.find(
      (l) => l.supplierId === activeSupplier.id && l.monthKey === selectedMonthKey
    );
    if (!existingMonthLedger) return;

    const updatedItems = existingMonthLedger.items
      .filter((it) => it.id !== itemId)
      .map((it, idx) => ({ ...it, sno: idx + 1 }));

    onUpdateLedgerMonth({
      ...existingMonthLedger,
      items: updatedItems,
    });
  };

  const handleSaveOldBalanceOverride = () => {
    if (!activeSupplier) return;
    const existingMonthLedger = state.ledgers.find(
      (l) => l.supplierId === activeSupplier.id && l.monthKey === selectedMonthKey
    ) || {
      supplierId: activeSupplier.id,
      monthKey: selectedMonthKey,
      oldBalance: 0,
      amountPaid: 0,
      items: [],
      receipts: [],
    };

    onUpdateLedgerMonth({
      ...existingMonthLedger,
      oldBalance: overrideBalanceInput,
      oldBalanceManualOverride: true,
    });
    setIsOverrideModalOpen(false);
  };

  return (
    <div className="space-y-5 pb-20">
      {/* Month Selector Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
        <button
          onClick={handlePrevMonth}
          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Ledger Month
          </span>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            {formatMonthDisplay(selectedMonthKey)}
          </h2>
        </div>

        <button
          onClick={handleNextMonth}
          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Supplier Selector Pills */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-600" />
            <h3 className="font-semibold text-sm text-slate-900">Supplier Account Directory</h3>
          </div>
          <button
            onClick={() => {
              setEditingSupplier({ name: '', category: '', phone: '' });
              setIsSupplierModalOpen(true);
            }}
            className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Supplier</span>
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {state.suppliers.map((sup) => {
            const isSelected = activeSupplier?.id === sup.id;
            const supTotals = getLedgerMonthTotals(sup.id, selectedMonthKey, state.ledgers);

            return (
              <button
                key={sup.id}
                onClick={() => setSelectedSupplierId(sup.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-2 shrink-0 border ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{sup.name}</span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    isSelected
                      ? 'bg-slate-800 text-amber-300'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {formatCurrency(supTotals.newBalance, state.settings.currencySymbol)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {activeSupplier && (
        <>
          {/* Main Statement Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {activeSupplier.category || 'Timber & Hardware Supplier'}
                </span>
                <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <span>{activeSupplier.name}</span>
                  <button
                    onClick={() => {
                      setEditingSupplier(activeSupplier);
                      setIsSupplierModalOpen(true);
                    }}
                    className="p-1 rounded text-slate-400 hover:text-slate-600 transition cursor-pointer"
                    title="Edit Supplier Details"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setOverrideBalanceInput(currentTotals.oldBalance);
                    setIsOverrideModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer flex items-center gap-1 border border-slate-200"
                >
                  <span>Edit Old Balance</span>
                  {currentTotals.isManualOverride && (
                    <span className="text-[9px] font-bold px-1 rounded bg-amber-200 text-amber-800">
                      Manual
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Financial Ledger Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Old Balance Brought Fwd
                </div>
                <div className="text-base font-bold text-slate-800 mt-1">
                  {formatCurrency(currentTotals.oldBalance, state.settings.currencySymbol)}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Carried from {prevMonthKey}
                </div>
              </div>

              <div className="bg-indigo-50/60 border border-indigo-100 rounded-xl p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                  Total Purchases (This Month)
                </div>
                <div className="text-base font-bold text-indigo-900 mt-1">
                  {formatCurrency(currentTotals.currentTotal, state.settings.currencySymbol)}
                </div>
                <div className="text-[10px] text-indigo-500 mt-0.5">
                  {currentTotals.receipts?.length || 0} Receipts / {currentTotals.items.length} Items
                </div>
              </div>

              <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                  Amount Paid To Supplier
                </div>
                <div className="text-base font-bold text-emerald-900 mt-1 flex items-center gap-1">
                  <input
                    type="number"
                    value={currentTotals.amountPaid || ''}
                    onChange={(e) => handleAmountPaidChange(Number(e.target.value))}
                    className="w-full bg-white border border-emerald-300 rounded px-2 py-0.5 text-xs font-bold text-emerald-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    placeholder="0"
                  />
                </div>
                <div className="text-[10px] text-emerald-600 mt-1">
                  Click input to update paid amount
                </div>
              </div>

              <div className="bg-slate-900 text-white border border-slate-800 rounded-xl p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  Current Payable Balance
                </div>
                <div className="text-lg font-bold text-amber-300 mt-1">
                  {formatCurrency(currentTotals.newBalance, state.settings.currencySymbol)}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Old + Purchases - Paid
                </div>
              </div>
            </div>

            {currentTotals.newBalance >= state.settings.debtThreshold && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>
                  High Debt Warning: Balance exceeds workshop threshold of {formatCurrency(state.settings.debtThreshold, state.settings.currencySymbol)}.
                </span>
              </div>
            )}
          </div>

          {/* Multi-Item Receipts Section */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-semibold text-base text-slate-900 flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-indigo-600" />
                  <span>Material Purchase Receipts & Invoices</span>
                </h4>
                <p className="text-xs text-slate-500">
                  Add multiple items inside a single receipt with exact payment amount at receipt time
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={openNewReceiptModal}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Multi-Item Receipt</span>
                </button>
              </div>
            </div>

            {/* Render Receipts Cards */}
            {(!currentTotals.receipts || currentTotals.receipts.length === 0) && currentTotals.items.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-3">
                <Receipt className="w-10 h-10 text-slate-300 mx-auto" />
                <div>
                  <p className="text-xs font-semibold text-slate-700">
                    No material purchase receipts recorded for {activeSupplier.name} in {formatMonthDisplay(selectedMonthKey)}.
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Create a multi-item receipt to log wood planks, hardware, finishes, and payments together.
                  </p>
                </div>
                <button
                  onClick={openNewReceiptModal}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Add Multi-Item Receipt</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* 1. Multi-Item Receipts List */}
                {currentTotals.receipts && currentTotals.receipts.length > 0 && (
                  <div className="space-y-4">
                    {currentTotals.receipts.map((rec, rIdx) => {
                      const due = (rec.totalAmount || 0) - (rec.amountPaid || 0);

                      return (
                        <div
                          key={rec.id}
                          className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3 hover:border-slate-300 transition"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="px-2.5 py-1 rounded-md bg-slate-900 text-white text-xs font-bold tracking-tight">
                                {rec.receiptNo}
                              </span>
                              <div className="flex items-center gap-1 text-xs font-medium text-slate-600">
                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                <span>{rec.date}</span>
                                {rec.time && <span className="text-slate-400">@{rec.time}</span>}
                              </div>
                              <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-bold uppercase">
                                {rec.paymentMethod || 'Cash'}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="text-right mr-2">
                                <div className="text-[10px] text-slate-400 font-bold uppercase">
                                  Receipt Total: <span className="text-slate-900 font-bold">{formatCurrency(rec.totalAmount, state.settings.currencySymbol)}</span>
                                </div>
                                <div className="text-xs">
                                  Paid: <span className="font-bold text-emerald-600">{formatCurrency(rec.amountPaid, state.settings.currencySymbol)}</span>
                                  {due > 0 && (
                                    <span className="ml-2 font-semibold text-rose-600">
                                      (Due: {formatCurrency(due, state.settings.currencySymbol)})
                                    </span>
                                  )}
                                </div>
                              </div>

                              <button
                                onClick={() => openEditReceiptModal(rec)}
                                className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold transition cursor-pointer flex items-center gap-1"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                                <span>Edit</span>
                              </button>

                              <button
                                onClick={() => handleDeleteReceipt(rec.id)}
                                className="p-1 rounded bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                                title="Delete Receipt"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Items Table inside Receipt Card */}
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                                  <th className="py-1.5 px-2 w-8">#</th>
                                  <th className="py-1.5 px-2">Material / Specification</th>
                                  <th className="py-1.5 px-2 text-center">QTY & Unit</th>
                                  <th className="py-1.5 px-2 text-right">Price / Unit</th>
                                  <th className="py-1.5 px-2 text-right">Total Amount</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {(rec.items || []).map((it, idx) => (
                                  <tr key={it.id || idx} className="hover:bg-white transition">
                                    <td className="py-2 px-2 font-semibold text-slate-400">{idx + 1}</td>
                                    <td className="py-2 px-2 font-semibold text-slate-900">{it.name}</td>
                                    <td className="py-2 px-2 text-center">
                                      <span className="font-bold text-slate-900">{it.qty}</span>{' '}
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">
                                        {it.unit}
                                      </span>
                                    </td>
                                    <td className="py-2 px-2 text-right text-slate-600">
                                      {formatCurrency(it.price, state.settings.currencySymbol)}
                                    </td>
                                    <td className="py-2 px-2 text-right font-bold text-slate-900">
                                      {formatCurrency(it.amount, state.settings.currencySymbol)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {rec.notes && (
                            <div className="text-[11px] text-slate-500 italic bg-white/60 p-2 rounded border border-slate-200/60">
                              Note: {rec.notes}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 2. Standalone / Legacy Items List */}
                {currentTotals.items && currentTotals.items.filter(i => !i.receiptId).length > 0 && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Standalone Items ({currentTotals.items.filter(i => !i.receiptId).length})
                    </h5>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                            <th className="py-1.5 px-2">Date</th>
                            <th className="py-1.5 px-2">Material / Specification</th>
                            <th className="py-1.5 px-2 text-center">QTY / Unit</th>
                            <th className="py-1.5 px-2 text-right">Price Tag</th>
                            <th className="py-1.5 px-2 text-right">Amount</th>
                            <th className="py-1.5 px-2 text-center w-12">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/80">
                          {currentTotals.items.filter(i => !i.receiptId).map((it) => (
                            <tr key={it.id} className="hover:bg-white transition">
                              <td className="py-2 px-2 text-slate-500 font-medium">{it.date}</td>
                              <td className="py-2 px-2 font-semibold text-slate-900">{it.name}</td>
                              <td className="py-2 px-2 text-center">
                                <span className="font-bold text-slate-900">{it.qty}</span>{' '}
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">{it.unit}</span>
                              </td>
                              <td className="py-2 px-2 text-right text-slate-600">{formatCurrency(it.price, state.settings.currencySymbol)}</td>
                              <td className="py-2 px-2 text-right font-bold text-slate-900">{formatCurrency(it.amount, state.settings.currencySymbol)}</td>
                              <td className="py-2 px-2 text-center">
                                <button
                                  onClick={() => handleDeleteLineItem(it.id)}
                                  className="p-1 rounded text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                                  title="Delete Item"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* --- MODAL: Multi-Item Receipt Builder --- */}
      {isReceiptModalOpen && editingReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 w-full max-w-2xl rounded-2xl p-5 shadow-2xl space-y-4 my-8 animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                  {activeSupplier?.name}
                </span>
                <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-indigo-600" />
                  <span>{editingReceipt.id ? 'Edit Multi-Item Receipt' : 'New Multi-Item Purchase Receipt'}</span>
                </h3>
              </div>
              <button
                onClick={() => setIsReceiptModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg p-1"
              >
                ✕
              </button>
            </div>

            {/* Top Receipt Metadata Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Receipt / Invoice No *
                </label>
                <input
                  type="text"
                  value={editingReceipt.receiptNo}
                  onChange={(e) => setEditingReceipt((prev) => prev ? { ...prev, receiptNo: e.target.value } : null)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Receipt Date *
                </label>
                <input
                  type="date"
                  value={editingReceipt.date}
                  onChange={(e) => setEditingReceipt((prev) => prev ? { ...prev, date: e.target.value } : null)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Time *
                </label>
                <input
                  type="time"
                  value={editingReceipt.time}
                  onChange={(e) => setEditingReceipt((prev) => prev ? { ...prev, time: e.target.value } : null)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Payment Method
                </label>
                <select
                  value={editingReceipt.paymentMethod}
                  onChange={(e) => setEditingReceipt((prev) => prev ? { ...prev, paymentMethod: e.target.value } : null)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-semibold text-slate-900"
                >
                  <option value="Cash">Cash Drawer</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="EasyPaisa / JazzCash">EasyPaisa / JazzCash</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
            </div>

            {/* Add Items Box */}
            <div className="bg-indigo-50/40 border border-indigo-100 rounded-xl p-3.5 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-900 flex items-center justify-between">
                <span>Add Material Items To Receipt</span>
                <span className="text-[10px] font-normal text-indigo-600">Enter material details & click "+ Add Item"</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-5">
                  <input
                    type="text"
                    placeholder="e.g. Sheesham Plank 2x4'' / PU Polish"
                    value={draftItem.name}
                    onChange={(e) => setDraftItem((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-900"
                  />
                </div>

                <div className="sm:col-span-2">
                  <input
                    type="number"
                    placeholder="QTY"
                    value={draftItem.qty || ''}
                    onChange={(e) => setDraftItem((prev) => ({ ...prev, qty: Number(e.target.value) }))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-semibold text-slate-900"
                  />
                </div>

                <div className="sm:col-span-2">
                  <select
                    value={draftItem.unit}
                    onChange={(e) => setDraftItem((prev) => ({ ...prev, unit: e.target.value }))}
                    className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-semibold text-slate-900"
                  >
                    {MEASUREMENT_PILLS.map((pill) => (
                      <option key={pill} value={pill}>
                        {pill}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <input
                    type="number"
                    placeholder={`Price (${state.settings.currencySymbol})`}
                    value={draftItem.price || ''}
                    onChange={(e) => setDraftItem((prev) => ({ ...prev, price: Number(e.target.value) }))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-semibold text-slate-900"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="text-xs text-indigo-900 font-semibold">
                  Line Amount: <span className="font-bold">{formatCurrency(Math.round((Number(draftItem.qty) || 0) * (Number(draftItem.price) || 0)), state.settings.currencySymbol)}</span>
                </div>
                <button
                  type="button"
                  onClick={handleAddDraftItemToReceipt}
                  className="px-3.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-400" />
                  <span>+ Add Item To Receipt</span>
                </button>
              </div>
            </div>

            {/* Draft Items Table inside Modal */}
            <div className="space-y-2">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center justify-between">
                <span>Receipt Items List ({editingReceipt.items.length} items)</span>
                <span className="text-xs text-indigo-700 font-bold">
                  Total Bill: {formatCurrency(editingReceipt.items.reduce((acc, i) => acc + (i.amount || 0), 0), state.settings.currencySymbol)}
                </span>
              </h5>

              {editingReceipt.items.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  No items added to this receipt yet. Use the form above to add items.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="p-2 w-8">#</th>
                        <th className="p-2">Material / Specification</th>
                        <th className="p-2 text-center">QTY / Unit</th>
                        <th className="p-2 text-right">Price Tag</th>
                        <th className="p-2 text-right">Total</th>
                        <th className="p-2 text-center w-10">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {editingReceipt.items.map((it, idx) => (
                        <tr key={it.id || idx} className="hover:bg-slate-50">
                          <td className="p-2 font-semibold text-slate-400">{idx + 1}</td>
                          <td className="p-2 font-semibold text-slate-900">{it.name}</td>
                          <td className="p-2 text-center font-bold text-slate-800">
                            {it.qty} {it.unit}
                          </td>
                          <td className="p-2 text-right text-slate-600">
                            {formatCurrency(it.price, state.settings.currencySymbol)}
                          </td>
                          <td className="p-2 text-right font-bold text-slate-900">
                            {formatCurrency(it.amount, state.settings.currencySymbol)}
                          </td>
                          <td className="p-2 text-center">
                            <button
                              onClick={() => handleRemoveDraftItemFromReceipt(it.id)}
                              className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                              title="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Amount Paid at Receipt Time */}
            <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3.5 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900">
                    Amount Paid at Date/Time of Receipt ({state.settings.currencySymbol})
                  </label>
                  <p className="text-[11px] text-emerald-700">
                    Enter exact cash/bank payment made for this receipt
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={editingReceipt.amountPaid || ''}
                    onChange={(e) =>
                      setEditingReceipt((prev) =>
                        prev ? { ...prev, amountPaid: Number(e.target.value) } : null
                      )
                    }
                    placeholder="0"
                    className="w-36 px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-sm font-bold text-emerald-950 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Quick Preset Buttons */}
              {editingReceipt.items.length > 0 && (
                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase">Quick Presets:</span>
                  <button
                    type="button"
                    onClick={() => {
                      const total = editingReceipt.items.reduce((s, i) => s + (i.amount || 0), 0);
                      setEditingReceipt((prev) => (prev ? { ...prev, amountPaid: total } : null));
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition cursor-pointer"
                  >
                    Full Payment ({formatCurrency(editingReceipt.items.reduce((s, i) => s + (i.amount || 0), 0), state.settings.currencySymbol)})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const total = editingReceipt.items.reduce((s, i) => s + (i.amount || 0), 0);
                      setEditingReceipt((prev) => (prev ? { ...prev, amountPaid: Math.round(total / 2) } : null));
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-[11px] font-semibold transition cursor-pointer border border-emerald-200"
                  >
                    50% Partial
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingReceipt((prev) => (prev ? { ...prev, amountPaid: 0 } : null));
                    }}
                    className="px-2.5 py-1 rounded bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-semibold transition cursor-pointer"
                  >
                    Unpaid / Credit (Rs 0)
                  </button>
                </div>
              )}
            </div>

            {/* Notes Field */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Receipt Notes / Delivery Slip Details
              </label>
              <input
                type="text"
                value={editingReceipt.notes}
                onChange={(e) => setEditingReceipt((prev) => prev ? { ...prev, notes: e.target.value } : null)}
                placeholder="e.g. Delivered to workshop via Suzuki pickup, invoice #1029"
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
              />
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              {editingReceipt.id ? (
                <button
                  type="button"
                  onClick={() => {
                    if (editingReceipt.id) {
                      handleDeleteReceipt(editingReceipt.id);
                      setIsReceiptModalOpen(false);
                    }
                  }}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Delete Receipt
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsReceiptModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleSaveReceipt}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition cursor-pointer shadow-xs"
                >
                  Save Multi-Item Receipt
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: Add/Edit Supplier --- */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl p-5 shadow-xl space-y-4 animate-in fade-in zoom-in duration-200">
            <h3 className="font-semibold text-lg text-slate-900">
              {editingSupplier?.id ? 'Edit Supplier' : 'Add New Supplier'}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Supplier / Vendor Name *
                </label>
                <input
                  type="text"
                  value={editingSupplier?.name || ''}
                  onChange={(e) =>
                    setEditingSupplier((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Al-Barkat Timber Market"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Category / Supply Type
                </label>
                <input
                  type="text"
                  value={editingSupplier?.category || ''}
                  onChange={(e) =>
                    setEditingSupplier((prev) => ({ ...prev, category: e.target.value }))
                  }
                  placeholder="e.g. Hardwood, Polishes, Hardware"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Phone / Contact (Optional)
                </label>
                <input
                  type="text"
                  value={editingSupplier?.phone || ''}
                  onChange={(e) =>
                    setEditingSupplier((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="+92 301 0000000"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              {editingSupplier?.id ? (
                <button
                  onClick={() => {
                    if (confirm('Remove supplier and all associated ledgers?')) {
                      onDeleteSupplier(editingSupplier.id!);
                      setIsSupplierModalOpen(false);
                    }
                  }}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Remove Supplier
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (!editingSupplier?.name) return alert('Enter supplier name.');
                    onSaveSupplier(editingSupplier);
                    setIsSupplierModalOpen(false);
                  }}
                  className="px-3.5 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer shadow-xs"
                >
                  Save Supplier
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: Override Old Balance --- */}
      {isOverrideModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-sm rounded-2xl p-5 shadow-xl space-y-4 animate-in fade-in zoom-in duration-200">
            <h3 className="font-semibold text-lg text-slate-900">
              Set Old Balance Brought Forward
            </h3>
            <p className="text-xs text-slate-500">
              By default, old balance auto-carries from previous month's closing balance. Override manually here if initializing a new statement.
            </p>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Old Balance Amount ({state.settings.currencySymbol})
              </label>
              <input
                type="number"
                value={overrideBalanceInput}
                onChange={(e) => setOverrideBalanceInput(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-base font-semibold text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setIsOverrideModalOpen(false)}
                className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveOldBalanceOverride}
                className="px-3.5 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
              >
                Set Balance
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
