export type UnitType = 'Ltr' | 'Kgs' | 'Bottle' | 'SqFt' | 'Pcs' | 'Ft' | 'Bag' | 'Sheet' | 'Roll';

export type WorkerWorkType = 'daily' | 'theka'; // 'daily' = Daily Wage Rate, 'theka' = Item/Piece-Rate Contract

export interface Worker {
  id: string;
  name: string;
  phone?: string;
  defaultWageRate: number;
  workType?: WorkerWorkType;
  active: boolean;
  createdAt: string;
}

export interface AttendanceLog {
  id: string;
  workerId: string;
  date: string; // YYYY-MM-DD
  day: string; // e.g., 'Mon', 'Tue'
  entryTime: string; // HH:mm
  exitTime: string; // HH:mm
  breakMins: number;
  overtimeHrs: number;
  wageRate: number; // Daily base rate for 1.5 shift (e.g. 1500)
  shiftType?: 'single' | 'one_and_half' | 'double' | 'custom';
  totalAmount: number; // Auto computed or manually adjusted wage
  isManualWageOverride?: boolean;
  notes?: string;
}

export interface ContractWorkLog {
  id: string;
  workerId: string;
  date: string; // YYYY-MM-DD
  itemName: string; // e.g. "Carved Dining Table Top", "6 Chairs Polish"
  qty: number;
  ratePerItem: number;
  totalAmount: number; // QTY * ratePerItem
  status?: 'in_progress' | 'completed';
  linkedProductionItemId?: string;
  timeSpentHours?: number;
  notes?: string;
  createdAt: string;
}

export type ExpenseCategory =
  | 'Tea & Refreshments'
  | 'Water & Ice'
  | 'Workshop Supplies'
  | 'Maintenance & Repairs'
  | 'Fuel & Transport'
  | 'Utilities & Bills'
  | 'Miscellaneous';

export interface PettyCashDeposit {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  amount: number;
  addedBy: string; // e.g. "Shop Owner", "Manager"
  notes?: string;
  createdAt: string;
}

export interface WorkshopExpense {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string; // e.g. "10:15"
  category: ExpenseCategory | string;
  title: string; // e.g. "Morning Tea & Biscuits for 8 workers"
  amount: number;
  paidBy?: string; // e.g. "Petty Cash Vault", "Cash", "Shop Owner", "Manager"
  receiptRef?: string;
  notes?: string;
  createdAt: string;
}

export interface ReportOptions {
  periodType: 'weekly' | 'monthly' | 'custom';
  monthKey: string; // YYYY-MM
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  includeKpiSummary: boolean;
  includeAttendance: boolean;
  includeContractLogs: boolean;
  includeWorkerPayments: boolean;
  includeExpenses: boolean;
  includePettyCashVault: boolean;
  includeSupplierLedgers: boolean;
  includeProductionItems: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  phone?: string;
  category?: string;
  createdAt: string;
}

export interface LedgerItem {
  id: string;
  sno: number;
  name: string;
  qty: number;
  unit: UnitType | string;
  price: number; // Price Tag / unit price
  amount: number; // QTY * Price
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  receiptId?: string; // Links item to a specific supplier receipt
  receiptNo?: string;
}

export interface LedgerReceipt {
  id: string;
  receiptNo: string; // e.g. "INV-102" or "REC-2026-0701"
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  items: LedgerItem[];
  totalAmount: number;
  amountPaid: number;
  paymentMethod?: string;
  notes?: string;
}

export interface SupplierLedgerMonth {
  supplierId: string;
  monthKey: string; // YYYY-MM
  oldBalance: number;
  oldBalanceManualOverride?: boolean;
  amountPaid: number;
  items: LedgerItem[];
  receipts?: LedgerReceipt[];
  notes?: string;
}

export type StageStatus = 'pending' | 'in_progress' | 'completed';

export interface ProductionStage {
  status: StageStatus;
  workerName: string;
  timeSpentHours: number;
  startDate?: string;
  endDate?: string;
  notes?: string;
}

export interface ProductionItem {
  id: string;
  name: string;
  photoUrl?: string;
  targetPrice: number;
  estimatedCost: number;
  createdAt: string;
  stages: {
    carpentry: ProductionStage;
    surfaceFinishing: ProductionStage;
    polishFinish: ProductionStage;
  };
}

export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'JazzCash' | 'EasyPaisa' | 'Cheque' | 'Other';

export interface WorkerPayment {
  id: string;
  workerId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod | string;
  referenceNumber?: string;
  weekLabel?: string; // e.g. "Week 1 (Jul 01 - Jul 07)"
  notes?: string;
  createdAt: string;
}

export interface Note {
  id: string;
  subject: string;
  date: string;
  topic: string;
  content: string;
  createdAt: string;
}

export interface AppSettings {
  shopName: string;
  currencySymbol: string;
  debtThreshold: number;
  reminderTime: string;
  notificationsEnabled: boolean;
}

export interface AppState {
  version: number;
  workers: Worker[];
  attendanceLogs: AttendanceLog[];
  contractWorkLogs?: ContractWorkLog[];
  workerPayments: WorkerPayment[];
  workshopExpenses?: WorkshopExpense[];
  pettyCashDeposits?: PettyCashDeposit[];
  suppliers: Supplier[];
  ledgers: SupplierLedgerMonth[];
  productionItems: ProductionItem[];
  notes?: Note[];
  settings: AppSettings;
}
