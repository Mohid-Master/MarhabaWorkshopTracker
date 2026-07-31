import {
  AppState,
  Worker,
  AttendanceLog,
  ContractWorkLog,
  WorkerPayment,
  WorkshopExpense,
  PettyCashDeposit,
  Supplier,
  SupplierLedgerMonth,
  ProductionItem,
  AppSettings,
  Note,
} from '../types';

const STORAGE_KEY = 'marhaba_workshop_data_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  shopName: 'Marhaba Workshop',
  currencySymbol: 'Rs',
  debtThreshold: 15000,
  reminderTime: '18:00',
  notificationsEnabled: false,
};

// Generate helper date strings
const getTodayStr = () => new Date().toISOString().slice(0, 10);
const getCurrentMonthKey = () => new Date().toISOString().slice(0, 7);
const getPrevMonthKey = () => {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  return d.toISOString().slice(0, 7);
};

export const INITIAL_SAMPLE_STATE: AppState = {
  version: 1,
  settings: DEFAULT_SETTINGS,
  workers: [
    { id: 'w1', name: 'Imran Ali (Master Carpenter)', phone: '+92 300 5550123', defaultWageRate: 2200, workType: 'daily', active: true, createdAt: '2026-06-01' },
    { id: 'w2', name: 'Zubair Khan (Polisher)', phone: '+92 321 5550198', defaultWageRate: 1800, workType: 'daily', active: true, createdAt: '2026-06-01' },
    { id: 'w3', name: 'Tariq Mahmood (Surface Finisher)', phone: '+92 333 5550144', defaultWageRate: 1600, workType: 'daily', active: true, createdAt: '2026-06-05' },
    { id: 'w4', name: 'Bilal Hussain (Assistant)', phone: '+92 312 5550177', defaultWageRate: 1200, workType: 'daily', active: true, createdAt: '2026-06-10' },
    { id: 'w5', name: 'Rashid Ahmed (Theka Carver)', phone: '+92 305 5550299', defaultWageRate: 0, workType: 'theka', active: true, createdAt: '2026-06-12' },
  ],
  suppliers: [
    { id: 's1', name: 'Al-Barkat Timber Market', phone: '+92 301 4440111', category: 'Raw Hardwood & Sheesham', createdAt: '2026-06-01' },
    { id: 's2', name: 'Crown Paints & Lacquers', phone: '+92 322 4440222', category: 'Polishes, Stains & Varnish', createdAt: '2026-06-01' },
    { id: 's3', name: 'City Hardware & Fittings', phone: '+92 334 4440333', category: 'Hinges, Slides & Glue', createdAt: '2026-06-01' },
  ],
  attendanceLogs: [
    // Previous Month Logs
    { id: 'al-1', workerId: 'w1', date: `${getPrevMonthKey()}-15`, day: 'Mon', entryTime: '08:30', exitTime: '18:30', breakMins: 60, overtimeHrs: 1.5, wageRate: 2200, totalAmount: 2613, notes: 'Framing dining table' },
    { id: 'al-2', workerId: 'w2', date: `${getPrevMonthKey()}-15`, day: 'Mon', entryTime: '09:00', exitTime: '18:00', breakMins: 45, overtimeHrs: 0, wageRate: 1800, totalAmount: 1800, notes: 'Sanding rosewood desk' },
    // Current Month Logs
    { id: 'al-3', workerId: 'w1', date: `${getCurrentMonthKey()}-01`, day: 'Wed', entryTime: '08:30', exitTime: '19:00', breakMins: 60, overtimeHrs: 2, wageRate: 2200, totalAmount: 2750, notes: 'Cutting Sheesham legs' },
    { id: 'al-4', workerId: 'w1', date: `${getCurrentMonthKey()}-02`, day: 'Thu', entryTime: '08:30', exitTime: '18:30', breakMins: 60, overtimeHrs: 1.5, wageRate: 2200, totalAmount: 2613 },
    { id: 'al-5', workerId: 'w2', date: `${getCurrentMonthKey()}-01`, day: 'Wed', entryTime: '09:00', exitTime: '18:00', breakMins: 45, overtimeHrs: 0, wageRate: 1800, totalAmount: 1800, notes: 'Buffing sealer coat' },
    { id: 'al-6', workerId: 'w3', date: `${getCurrentMonthKey()}-01`, day: 'Wed', entryTime: '09:00', exitTime: '19:30', breakMins: 60, overtimeHrs: 2.5, wageRate: 1600, totalAmount: 2100, notes: 'Primer application' },
    { id: 'al-7', workerId: 'w4', date: `${getCurrentMonthKey()}-01`, day: 'Wed', entryTime: '09:00', exitTime: '18:00', breakMins: 60, overtimeHrs: 0, wageRate: 1200, totalAmount: 1200 },
  ],
  contractWorkLogs: [
    {
      id: 'cw-1',
      workerId: 'w5',
      date: `${getCurrentMonthKey()}-02`,
      itemName: 'Hand-Carved Dining Chair Legs & Backrest',
      qty: 6,
      ratePerItem: 900,
      totalAmount: 5400,
      notes: 'Sheesham wood floral carving on 6 chairs',
      createdAt: `${getCurrentMonthKey()}-02T16:00:00Z`
    },
    {
      id: 'cw-2',
      workerId: 'w2',
      date: `${getCurrentMonthKey()}-03`,
      itemName: 'Royal Sofa Frame High-Gloss PU Polish',
      qty: 1,
      ratePerItem: 4500,
      totalAmount: 4500,
      notes: 'Contract job for 3-seater sofa frame polish finish',
      createdAt: `${getCurrentMonthKey()}-03T17:30:00Z`
    }
  ],
  workshopExpenses: [
    {
      id: 'we-1',
      date: `${getCurrentMonthKey()}-01`,
      time: '17:00',
      category: 'Tea & Refreshments',
      title: 'Morning & Evening Tea with Biscuits for 8 workers',
      amount: 420,
      paidBy: 'Petty Cash Vault',
      notes: 'Daily tea vendor bill',
      createdAt: `${getCurrentMonthKey()}-01T17:00:00Z`
    },
    {
      id: 'we-2',
      date: `${getCurrentMonthKey()}-01`,
      time: '10:00',
      category: 'Water & Ice',
      title: '2x 19L Mineral Drinking Water Cans + Large Ice Block',
      amount: 220,
      paidBy: 'Petty Cash Vault',
      notes: 'Worker water cooler refill',
      createdAt: `${getCurrentMonthKey()}-01T10:00:00Z`
    },
    {
      id: 'we-3',
      date: `${getCurrentMonthKey()}-02`,
      time: '11:30',
      category: 'Workshop Supplies',
      title: 'Sandpaper Rolls (180/240 Grit) & Masking Tapes',
      amount: 1650,
      paidBy: 'Petty Cash Vault',
      notes: 'Urgent purchase for polishing shop',
      createdAt: `${getCurrentMonthKey()}-02T11:30:00Z`
    },
    {
      id: 'we-4',
      date: `${getCurrentMonthKey()}-02`,
      time: '19:00',
      category: 'Tea & Refreshments',
      title: 'Tea & Samosas for late evening overtime team',
      amount: 550,
      paidBy: 'Petty Cash Vault',
      createdAt: `${getCurrentMonthKey()}-02T19:00:00Z`
    },
    {
      id: 'we-5',
      date: `${getCurrentMonthKey()}-03`,
      time: '14:00',
      category: 'Maintenance & Repairs',
      title: 'Air Compressor Hose Repair & Oil Change',
      amount: 2800,
      paidBy: 'Shop Owner',
      receiptRef: 'REP-992',
      notes: 'Pneumatic tool air compressor service',
      createdAt: `${getCurrentMonthKey()}-03T14:00:00Z`
    },
    {
      id: 'we-6',
      date: `${getCurrentMonthKey()}-03`,
      time: '10:00',
      category: 'Water & Ice',
      title: 'Drinking Water Cans & Ice block',
      amount: 220,
      paidBy: 'Petty Cash Vault',
      createdAt: `${getCurrentMonthKey()}-03T10:00:00Z`
    }
  ],
  pettyCashDeposits: [
    {
      id: 'pcd-1',
      date: `${getCurrentMonthKey()}-01`,
      time: '09:00',
      amount: 10000,
      addedBy: 'Shop Owner',
      notes: 'Monthly starting petty cash drawer allocation',
      createdAt: `${getCurrentMonthKey()}-01T09:00:00Z`
    },
    {
      id: 'pcd-2',
      date: `${getCurrentMonthKey()}-03`,
      time: '12:00',
      amount: 5000,
      addedBy: 'Shop Manager',
      notes: 'Mid-week petty cash replenishment',
      createdAt: `${getCurrentMonthKey()}-03T12:00:00Z`
    }
  ],
  workerPayments: [
    {
      id: 'wp-1',
      workerId: 'w1',
      amount: 5000,
      date: `${getCurrentMonthKey()}-02`,
      paymentMethod: 'Cash',
      referenceNumber: 'CASH-001',
      weekLabel: 'Week 1 (1st - 7th)',
      notes: 'Weekly wage advance payout',
      createdAt: `${getCurrentMonthKey()}-02T18:00:00Z`
    },
    {
      id: 'wp-2',
      workerId: 'w2',
      amount: 1800,
      date: `${getCurrentMonthKey()}-01`,
      paymentMethod: 'JazzCash',
      referenceNumber: 'JC-883921',
      weekLabel: 'Week 1 (1st - 7th)',
      notes: 'Daily settlement payout',
      createdAt: `${getCurrentMonthKey()}-01T18:15:00Z`
    },
    {
      id: 'wp-3',
      workerId: 'w3',
      amount: 1500,
      date: `${getCurrentMonthKey()}-01`,
      paymentMethod: 'Bank Transfer',
      referenceNumber: 'HBL-99211',
      weekLabel: 'Week 1 (1st - 7th)',
      notes: 'Mid-week payout',
      createdAt: `${getCurrentMonthKey()}-01T19:00:00Z`
    }
  ],
  ledgers: [
    // Prev Month Ledger for s1
    {
      supplierId: 's1',
      monthKey: getPrevMonthKey(),
      oldBalance: 12000,
      oldBalanceManualOverride: false,
      amountPaid: 25000,
      items: [
        { id: 'li-1', sno: 1, name: 'Seasoned Sheesham Planks (2")', qty: 45, unit: 'SqFt', price: 650, amount: 29250, date: `${getPrevMonthKey()}-10` },
        { id: 'li-2', sno: 2, name: 'Walnut Wood Veneer Sheets', qty: 10, unit: 'Pcs', price: 1200, amount: 12000, date: `${getPrevMonthKey()}-12` },
      ],
      notes: 'Initial wood purchase for order batch #88'
    },
    // Current Month Ledger for s1
    {
      supplierId: 's1',
      monthKey: getCurrentMonthKey(),
      oldBalance: 28250, // 12000 + 41250 - 25000 = 28250
      oldBalanceManualOverride: false,
      amountPaid: 20000,
      items: [
        { id: 'li-3', sno: 1, name: 'Teak Wood Beams 4x3', qty: 30, unit: 'SqFt', price: 850, amount: 25500, date: `${getCurrentMonthKey()}-02` },
        { id: 'li-4', sno: 2, name: 'MDF Core Sheets 18mm', qty: 6, unit: 'Pcs', price: 3400, amount: 20400, date: `${getCurrentMonthKey()}-04` },
      ],
    },
    // Current Month Ledger for s2
    {
      supplierId: 's2',
      monthKey: getCurrentMonthKey(),
      oldBalance: 4500,
      oldBalanceManualOverride: false,
      amountPaid: 10000,
      items: [
        { id: 'li-5', sno: 1, name: 'PU Clear Gloss Lacquer', qty: 15, unit: 'Ltr', price: 950, amount: 14250, date: `${getCurrentMonthKey()}-03` },
        { id: 'li-6', sno: 2, name: 'NC Thinner Premium', qty: 20, unit: 'Ltr', price: 380, amount: 7600, date: `${getCurrentMonthKey()}-03` },
        { id: 'li-7', sno: 3, name: 'Polyurethane Hardener', qty: 4, unit: 'Bottle', price: 1150, amount: 4600, date: `${getCurrentMonthKey()}-05` },
      ],
    },
    // Current Month Ledger for s3
    {
      supplierId: 's3',
      monthKey: getCurrentMonthKey(),
      oldBalance: 0,
      oldBalanceManualOverride: false,
      amountPaid: 8500,
      items: [
        { id: 'li-8', sno: 1, name: 'Soft-close Hydraulic Hinges 3D', qty: 24, unit: 'Pcs', price: 320, amount: 7680, date: `${getCurrentMonthKey()}-01` },
        { id: 'li-9', sno: 2, name: 'Wood Adhesive Glue D3', qty: 5, unit: 'Kgs', price: 780, amount: 3900, date: `${getCurrentMonthKey()}-02` },
      ],
    }
  ],
  productionItems: [
    {
      id: 'p1',
      name: 'Royal Hand-Carved Dining Table',
      photoUrl: 'https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?auto=format&fit=crop&w=600&q=80',
      targetPrice: 185000,
      estimatedCost: 110000,
      createdAt: `${getCurrentMonthKey()}-01`,
      stages: {
        carpentry: {
          status: 'completed',
          workerName: 'Imran Ali',
          timeSpentHours: 32,
          startDate: `${getCurrentMonthKey()}-01`,
          endDate: `${getCurrentMonthKey()}-04`,
          notes: 'Sheesham top carving finished.'
        },
        surfaceFinishing: {
          status: 'in_progress',
          workerName: 'Tariq Mahmood',
          timeSpentHours: 14,
          startDate: `${getCurrentMonthKey()}-05`,
          endDate: '',
          notes: 'Applying 240-grit sanding & grain filler.'
        },
        polishFinish: {
          status: 'pending',
          workerName: 'Zubair Khan',
          timeSpentHours: 0,
          startDate: '',
          endDate: '',
          notes: 'PU High Gloss requested.'
        }
      }
    },
    {
      id: 'p2',
      name: 'Executive Walnut Office Desk',
      photoUrl: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=600&q=80',
      targetPrice: 125000,
      estimatedCost: 75000,
      createdAt: `${getPrevMonthKey()}-20`,
      stages: {
        carpentry: {
          status: 'completed',
          workerName: 'Imran Ali',
          timeSpentHours: 24,
          startDate: `${getPrevMonthKey()}-21`,
          endDate: `${getPrevMonthKey()}-25`,
        },
        surfaceFinishing: {
          status: 'completed',
          workerName: 'Tariq Mahmood',
          timeSpentHours: 16,
          startDate: `${getPrevMonthKey()}-26`,
          endDate: `${getPrevMonthKey()}-28`,
        },
        polishFinish: {
          status: 'in_progress',
          workerName: 'Zubair Khan',
          timeSpentHours: 12,
          startDate: `${getCurrentMonthKey()}-02`,
          endDate: '',
          notes: 'Matt Walnut sealer coat applied.'
        }
      }
    },
    {
      id: 'p3',
      name: 'Custom Velvet Tufted Bedset',
      photoUrl: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=600&q=80',
      targetPrice: 210000,
      estimatedCost: 130000,
      createdAt: `${getCurrentMonthKey()}-03`,
      stages: {
        carpentry: {
          status: 'in_progress',
          workerName: 'Imran Ali & Bilal',
          timeSpentHours: 18,
          startDate: `${getCurrentMonthKey()}-03`,
          endDate: '',
          notes: 'Structure framing in progress.'
        },
        surfaceFinishing: {
          status: 'pending',
          workerName: 'Tariq Mahmood',
          timeSpentHours: 0,
        },
        polishFinish: {
          status: 'pending',
          workerName: 'Zubair Khan',
          timeSpentHours: 0,
        }
      }
    }
  ],
  notes: []
};

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveAppState(INITIAL_SAMPLE_STATE);
      return INITIAL_SAMPLE_STATE;
    }
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.workers)) {
      saveAppState(INITIAL_SAMPLE_STATE);
      return INITIAL_SAMPLE_STATE;
    }
    return {
      ...INITIAL_SAMPLE_STATE,
      ...parsed,
      contractWorkLogs: parsed.contractWorkLogs || INITIAL_SAMPLE_STATE.contractWorkLogs || [],
      workshopExpenses: parsed.workshopExpenses || INITIAL_SAMPLE_STATE.workshopExpenses || [],
      pettyCashDeposits: parsed.pettyCashDeposits || INITIAL_SAMPLE_STATE.pettyCashDeposits || [],
      workerPayments: parsed.workerPayments || INITIAL_SAMPLE_STATE.workerPayments || [],
      notes: parsed.notes || [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
    };
  } catch (err) {
    console.error('Failed loading storage, fallback to initial state:', err);
    saveAppState(INITIAL_SAMPLE_STATE);
    return INITIAL_SAMPLE_STATE;
  }
}

export function saveAppState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.error('Failed saving state to localStorage:', err);
    return false;
  }
}

export function calculateDailyWageTotal(wageRate: number, overtimeHrs: number): number {
  const base = Number(wageRate) || 0;
  const ot = Number(overtimeHrs) || 0;
  const otPay = ot * (base / 8);
  return Math.round(base + otPay);
}

export function calculateAutoLaborWage(
  base1_5Wage: number,
  entryTimeStr: string = '09:00',
  exitTimeStr: string = '17:00',
  breakMins: number = 60
): { calculatedWage: number; shiftType: 'single' | 'one_and_half' | 'double' | 'custom'; elapsedHours: number; netWorkHours: number } {
  const base = Number(base1_5Wage) || 1500;
  const singleWage = Math.round(base / 1.5); // e.g. 1500 -> 1000

  if (!entryTimeStr || !exitTimeStr) {
    return { calculatedWage: singleWage, shiftType: 'single', elapsedHours: 8, netWorkHours: 7 };
  }

  const [eH, eM] = entryTimeStr.split(':').map((v) => parseInt(v, 10) || 0);
  const [xH, xM] = exitTimeStr.split(':').map((v) => parseInt(v, 10) || 0);

  let entryMinutes = eH * 60 + eM;
  let exitMinutes = xH * 60 + xM;

  if (exitMinutes < entryMinutes) {
    exitMinutes += 24 * 60; // crossed midnight
  }

  const elapsedMins = exitMinutes - entryMinutes;
  const elapsedHours = Math.max(0, elapsedMins / 60);
  const netMins = Math.max(0, elapsedMins - (Number(breakMins) || 0));
  const netWorkHours = netMins / 60;

  let shiftType: 'single' | 'one_and_half' | 'double' | 'custom' = 'single';
  let calculatedWage = singleWage;

  if (elapsedHours <= 8.5) {
    shiftType = 'single';
    calculatedWage = singleWage;
  } else if (elapsedHours <= 11.5) {
    shiftType = 'one_and_half';
    calculatedWage = base;
  } else if (elapsedHours >= 13.0) {
    shiftType = 'double';
    calculatedWage = singleWage * 2;
  } else {
    shiftType = 'custom';
    const hourlyRate = singleWage / 7;
    calculatedWage = Math.round(netWorkHours * hourlyRate);
  }

  return {
    calculatedWage: Math.max(0, Math.round(calculatedWage)),
    shiftType,
    elapsedHours: Math.round(elapsedHours * 10) / 10,
    netWorkHours: Math.round(netWorkHours * 10) / 10,
  };
}

// Compute supplier balance for a month
export function getLedgerMonthTotals(
  supplierId: string,
  monthKey: string,
  ledgers: SupplierLedgerMonth[]
) {
  const currentLedger = ledgers.find(
    (l) => l.supplierId === supplierId && l.monthKey === monthKey
  );

  let oldBalance = currentLedger?.oldBalance || 0;

  // Auto-calculate old balance from previous month if not manually overridden
  if (!currentLedger?.oldBalanceManualOverride) {
    const prevMonthKey = getPreviousMonthKeyString(monthKey);
    const prevLedger = ledgers.find(
      (l) => l.supplierId === supplierId && l.monthKey === prevMonthKey
    );
    if (prevLedger) {
      const prevReceipts = prevLedger.receipts || [];
      const prevReceiptItems = prevReceipts.flatMap((r) => r.items || []);
      const prevStandaloneItems = prevLedger.items || [];
      const prevTotalItems = [...prevReceiptItems, ...prevStandaloneItems].reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
      const prevReceiptsPaid = prevReceipts.reduce((acc, r) => acc + (Number(r.amountPaid) || 0), 0);
      const prevPaid = prevReceiptsPaid > 0 ? prevReceiptsPaid : (Number(prevLedger.amountPaid) || 0);
      oldBalance = (prevLedger.oldBalance || 0) + prevTotalItems - prevPaid;
    }
  }

  const receipts = currentLedger?.receipts || [];
  const receiptItems = receipts.flatMap((r) => r.items || []);
  const standaloneItems = currentLedger?.items || [];
  
  // Combine all items
  const allItems = [...receiptItems, ...standaloneItems];
  const currentTotal = allItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
  
  const receiptsPaidTotal = receipts.reduce((acc, r) => acc + (Number(r.amountPaid) || 0), 0);
  const amountPaid = receiptsPaidTotal > 0 || receipts.length > 0
    ? receiptsPaidTotal + (Number(currentLedger?.amountPaid) || 0)
    : (Number(currentLedger?.amountPaid) || 0);

  const newBalance = oldBalance + currentTotal - amountPaid;

  return {
    oldBalance,
    currentTotal,
    amountPaid,
    newBalance,
    items: allItems,
    receipts,
    notes: currentLedger?.notes || '',
    isManualOverride: !!currentLedger?.oldBalanceManualOverride,
  };
}

export function getPreviousMonthKeyString(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  let year = parseInt(yearStr, 10);
  let month = parseInt(monthStr, 10) - 1;
  if (month < 1) {
    month = 12;
    year -= 1;
  }
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function getNextMonthKeyString(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  let year = parseInt(yearStr, 10);
  let month = parseInt(monthStr, 10) + 1;
  if (month > 12) {
    month = 1;
    year += 1;
  }
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function formatMonthDisplay(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const date = new Date(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatCurrency(amount: number, symbol = 'Rs'): string {
  const num = Number(amount) || 0;
  const isNeg = num < 0;
  const absFormatted = Math.abs(num).toLocaleString('en-US', {
    maximumFractionDigits: 0,
  });
  return `${isNeg ? '-' : ''}${symbol} ${absFormatted}`;
}

export function exportBackupJSON(state: AppState) {
  const dataStr = JSON.stringify(
    {
      ...state,
      exportedAt: new Date().toISOString(),
    },
    null,
    2
  );
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateTag = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `marhaba_workshop_backup_${dateTag}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseAndValidateBackupJSON(jsonStr: string): AppState {
  let parsed: any;
  try {
    parsed = JSON.parse(jsonStr);
  } catch (e) {
    throw new Error('Invalid JSON file format. File contains syntax errors or non-JSON content.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON structure. Root element is not an object.');
  }

  // Support JSON objects wrapped inside data, appState, or state property wrappers
  if (!parsed.workers && parsed.data && typeof parsed.data === 'object') {
    parsed = parsed.data;
  } else if (!parsed.workers && parsed.appState && typeof parsed.appState === 'object') {
    parsed = parsed.appState;
  } else if (!parsed.workers && parsed.state && typeof parsed.state === 'object') {
    parsed = parsed.state;
  }

  const workers = Array.isArray(parsed.workers) ? parsed.workers : [];
  const suppliers = Array.isArray(parsed.suppliers) ? parsed.suppliers : [];
  const attendanceLogs = Array.isArray(parsed.attendanceLogs) ? parsed.attendanceLogs : [];
  const contractWorkLogs = Array.isArray(parsed.contractWorkLogs) ? parsed.contractWorkLogs : [];
  const workerPayments = Array.isArray(parsed.workerPayments) ? parsed.workerPayments : [];
  const workshopExpenses = Array.isArray(parsed.workshopExpenses) ? parsed.workshopExpenses : [];
  const pettyCashDeposits = Array.isArray(parsed.pettyCashDeposits) ? parsed.pettyCashDeposits : [];
  const ledgers = Array.isArray(parsed.ledgers) ? parsed.ledgers : [];
  const productionItems = Array.isArray(parsed.productionItems) ? parsed.productionItems : [];
  const notes = Array.isArray(parsed.notes) ? parsed.notes : [];

  // If no recognizable array is found, alert user with descriptive error
  const hasRecognizableData =
    workers.length > 0 ||
    suppliers.length > 0 ||
    attendanceLogs.length > 0 ||
    workshopExpenses.length > 0 ||
    productionItems.length > 0;

  if (!hasRecognizableData && !Array.isArray(parsed.workers) && !Array.isArray(parsed.suppliers)) {
    throw new Error('JSON backup missing required workshop arrays (workers, attendanceLogs, workshopExpenses, suppliers, or productionItems).');
  }

  return {
    version: parsed.version || 1,
    settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
    workers,
    attendanceLogs,
    contractWorkLogs,
    workerPayments,
    workshopExpenses,
    pettyCashDeposits,
    suppliers,
    ledgers,
    productionItems,
    notes,
  };
}

export interface WeeklyBreakdownItem {
  weekNum: number;
  label: string;
  startDateStr: string;
  endDateStr: string;
  earned: number;
  paid: number;
  balanceDue: number;
  previousBalance: number;
  totalNetDue: number;
  status: 'paid' | 'partial' | 'unpaid' | 'no_earnings';
  logsCount: number;
}

export function getWorkerWeeklyBreakdown(
  workerId: string,
  monthKey: string,
  attendanceLogs: AttendanceLog[],
  workerPayments: WorkerPayment[],
  contractWorkLogs: ContractWorkLog[] = []
): WeeklyBreakdownItem[] {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const daysInMonth = new Date(year, month, 0).getDate();

  const weekRanges = [
    { weekNum: 1, startDay: 1, endDay: 7 },
    { weekNum: 2, startDay: 8, endDay: 14 },
    { weekNum: 3, startDay: 15, endDay: 21 },
    { weekNum: 4, startDay: 22, endDay: daysInMonth },
  ];

  const monthLogs = attendanceLogs.filter(
    (l) => l.workerId === workerId && l.date.slice(0, 7) === monthKey
  );
  const monthContracts = (contractWorkLogs || []).filter(
    (c) => c.workerId === workerId && c.date.slice(0, 7) === monthKey
  );
  const monthPayments = (workerPayments || []).filter(
    (p) => p.workerId === workerId && p.date.slice(0, 7) === monthKey
  );

  const monthName = new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'short' });

  return weekRanges.map((wr) => {
    const startDayPad = String(wr.startDay).padStart(2, '0');
    const endDayPad = String(wr.endDay).padStart(2, '0');
    const startDateStr = `${monthKey}-${startDayPad}`;
    const endDateStr = `${monthKey}-${endDayPad}`;

    const weekLogs = monthLogs.filter((l) => {
      const dayNum = parseInt(l.date.slice(8), 10);
      return dayNum >= wr.startDay && dayNum <= wr.endDay;
    });

    const weekContracts = monthContracts.filter((c) => {
      const dayNum = parseInt(c.date.slice(8), 10);
      return dayNum >= wr.startDay && dayNum <= wr.endDay;
    });

    const weekPayments = monthPayments.filter((p) => {
      const dayNum = parseInt(p.date.slice(8), 10);
      return dayNum >= wr.startDay && dayNum <= wr.endDay;
    });

    const wageEarned = weekLogs.reduce((acc, l) => acc + (l.totalAmount || 0), 0);
    const contractEarned = weekContracts.reduce((acc, c) => acc + (c.totalAmount || 0), 0);
    const earned = wageEarned + contractEarned;

    const paid = weekPayments.reduce((acc, p) => acc + (p.amount || 0), 0);
    const balanceDue = earned - paid;

    // Prior earnings and payments before this specific week start date
    const priorLogs = attendanceLogs.filter(
      (l) => l.workerId === workerId && l.date < startDateStr
    );
    const priorContracts = (contractWorkLogs || []).filter(
      (c) => c.workerId === workerId && c.date < startDateStr
    );
    const priorPayments = (workerPayments || []).filter(
      (p) => p.workerId === workerId && p.date < startDateStr
    );

    const priorWage = priorLogs.reduce((acc, l) => acc + (l.totalAmount || 0), 0);
    const priorContract = priorContracts.reduce((acc, c) => acc + (c.totalAmount || 0), 0);
    const priorEarned = priorWage + priorContract;
    const priorPaid = priorPayments.reduce((acc, p) => acc + (p.amount || 0), 0);
    const previousBalance = priorEarned - priorPaid;

    const totalNetDue = previousBalance + balanceDue;

    let status: 'paid' | 'partial' | 'unpaid' | 'no_earnings' = 'no_earnings';
    if (earned > 0 || previousBalance > 0) {
      if (totalNetDue <= 0) {
        status = 'paid';
      } else if (paid > 0 || (previousBalance > 0 && totalNetDue < (earned + previousBalance))) {
        status = 'partial';
      } else {
        status = 'unpaid';
      }
    }

    return {
      weekNum: wr.weekNum,
      label: `Week ${wr.weekNum} (${monthName} ${wr.startDay} - ${wr.endDay})`,
      startDateStr,
      endDateStr,
      earned,
      paid,
      balanceDue,
      previousBalance,
      totalNetDue,
      status,
      logsCount: weekLogs.length + weekContracts.length,
    };
  });
}

export function getWorkerPaymentTotals(
  workerId: string,
  monthKey: string,
  attendanceLogs: AttendanceLog[],
  workerPayments: WorkerPayment[],
  contractWorkLogs: ContractWorkLog[] = []
) {
  const monthLogs = attendanceLogs.filter(
    (l) => l.workerId === workerId && l.date.slice(0, 7) === monthKey
  );
  const monthContracts = (contractWorkLogs || []).filter(
    (c) => c.workerId === workerId && c.date.slice(0, 7) === monthKey
  );
  const monthPayments = (workerPayments || []).filter(
    (p) => p.workerId === workerId && p.date.slice(0, 7) === monthKey
  );

  const monthWageEarned = monthLogs.reduce((acc, l) => acc + (l.totalAmount || 0), 0);
  const monthContractEarned = monthContracts.reduce((acc, c) => acc + (c.totalAmount || 0), 0);
  const monthEarned = monthWageEarned + monthContractEarned;

  const monthPaid = monthPayments.reduce((acc, p) => acc + (p.amount || 0), 0);
  const monthBalance = monthEarned - monthPaid;

  // Prior balance before current monthKey
  const priorLogs = attendanceLogs.filter(
    (l) => l.workerId === workerId && l.date.slice(0, 7) < monthKey
  );
  const priorContracts = (contractWorkLogs || []).filter(
    (c) => c.workerId === workerId && c.date.slice(0, 7) < monthKey
  );
  const priorPayments = (workerPayments || []).filter(
    (p) => p.workerId === workerId && p.date.slice(0, 7) < monthKey
  );

  const priorEarned = priorLogs.reduce((acc, l) => acc + (l.totalAmount || 0), 0) +
    priorContracts.reduce((acc, c) => acc + (c.totalAmount || 0), 0);
  const priorPaid = priorPayments.reduce((acc, p) => acc + (p.amount || 0), 0);
  const previousMonthBalance = priorEarned - priorPaid;

  const allLogs = attendanceLogs.filter((l) => l.workerId === workerId);
  const allContracts = (contractWorkLogs || []).filter((c) => c.workerId === workerId);
  const allPayments = (workerPayments || []).filter((p) => p.workerId === workerId);

  const allWageEarned = allLogs.reduce((acc, l) => acc + (l.totalAmount || 0), 0);
  const allContractEarned = allContracts.reduce((acc, c) => acc + (c.totalAmount || 0), 0);
  const allEarned = allWageEarned + allContractEarned;

  const allPaid = allPayments.reduce((acc, p) => acc + (p.amount || 0), 0);
  const allBalance = allEarned - allPaid;

  return {
    monthWageEarned,
    monthContractEarned,
    monthEarned,
    monthPaid,
    monthBalance,
    previousMonthBalance,
    allEarned,
    allPaid,
    allBalance,
  };
}

export function getPettyCashVaultTotals(
  deposits: PettyCashDeposit[] = [],
  expenses: WorkshopExpense[] = []
) {
  const totalDeposits = (deposits || []).reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  // Total expenses paid specifically from petty cash vault (or default cash)
  const vaultExpenses = (expenses || []).filter((e) => {
    if (!e.paidBy) return true;
    const pb = e.paidBy.toLowerCase();
    return pb.includes('vault') || pb.includes('cash') || pb === 'petty cash';
  });
  const totalSpentFromVault = vaultExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const currentVaultBalance = totalDeposits - totalSpentFromVault;

  return {
    totalDeposits,
    totalSpentFromVault,
    currentVaultBalance,
    depositsCount: (deposits || []).length,
  };
}

export function getWorkshopExpenseTotals(
  expenses: WorkshopExpense[] = [],
  monthKey: string
) {
  const todayStr = getTodayStr();

  // Helper for current week (last 7 days)
  const todayObj = new Date();
  const sevenDaysAgoObj = new Date();
  sevenDaysAgoObj.setDate(todayObj.getDate() - 6);
  const sevenDaysAgoStr = sevenDaysAgoObj.toISOString().slice(0, 10);

  const todaySpent = expenses
    .filter((e) => e.date === todayStr)
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  const weekSpent = expenses
    .filter((e) => e.date >= sevenDaysAgoStr && e.date <= todayStr)
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  const monthExpenses = expenses.filter((e) => e.date.slice(0, 7) === monthKey);
  const monthTotal = monthExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  const categoryBreakdown: Record<string, number> = {};
  monthExpenses.forEach((e) => {
    const cat = e.category || 'Other';
    categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + (e.amount || 0);
  });

  return {
    todaySpent,
    weekSpent,
    monthTotal,
    expensesCount: monthExpenses.length,
    categoryBreakdown,
  };
}
