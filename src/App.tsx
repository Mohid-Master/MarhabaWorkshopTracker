import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { BottomNav, TabType } from './components/BottomNav';
import { DashboardView } from './components/DashboardView';
import { AttendanceView } from './components/AttendanceView';
import { ExpensesView } from './components/ExpensesView';
import { LedgerView } from './components/LedgerView';
import { ProductionView } from './components/ProductionView';
import { ReportGeneratorView } from './components/ReportGeneratorView';
import { NotesView } from './components/NotesView';
import { BackupModal } from './components/BackupModal';
import { SettingsModal } from './components/SettingsModal';
import {
  AppState,
  Worker,
  AttendanceLog,
  ContractWorkLog,
  WorkshopExpense,
  PettyCashDeposit,
  WorkerPayment,
  Supplier,
  SupplierLedgerMonth,
  ProductionItem,
  ProductionStage,
  AppSettings,
  Note,
} from './types';
import {
  loadAppState,
  saveAppState,
  INITIAL_SAMPLE_STATE,
  getLedgerMonthTotals,
} from './lib/storage';

export default function App() {
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');

  // Global Modals
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Sync state changes to LocalStorage
  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  // Periodic Local Reminder Check (runs every minute while app is open)
  useEffect(() => {
    if (!appState.settings.notificationsEnabled || !('Notification' in window)) return;

    const interval = setInterval(() => {
      const now = new Date();
      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;

      // End-of-day attendance reminder
      if (currentHHMM === appState.settings.reminderTime) {
        if (Notification.permission === 'granted') {
          new Notification(appState.settings.shopName, {
            body: "Daily Operations Reminder: Don't forget to log worker attendance and hours for today.",
          });
        }
      }
    }, 60000);

    return () => clearInterval(interval);
  }, [appState.settings]);

  // Handler Utilities
  const handleSaveWorker = (workerData: Partial<Worker>) => {
    setAppState((prev) => {
      let updatedWorkers = [...prev.workers];
      if (workerData.id) {
        updatedWorkers = updatedWorkers.map((w) =>
          w.id === workerData.id ? ({ ...w, ...workerData } as Worker) : w
        );
      } else {
        const newWorker: Worker = {
          id: 'w-' + Date.now(),
          name: workerData.name || 'New Worker',
          phone: workerData.phone || '',
          defaultWageRate: Number(workerData.defaultWageRate) || 1500,
          active: true,
          createdAt: new Date().toISOString().slice(0, 10),
        };
        updatedWorkers.push(newWorker);
      }
      return { ...prev, workers: updatedWorkers };
    });
  };

  const handleDeleteWorker = (workerId: string) => {
    setAppState((prev) => ({
      ...prev,
      workers: prev.workers.filter((w) => w.id !== workerId),
    }));
  };

  const handleSaveAttendanceLog = (logData: Partial<AttendanceLog>) => {
    setAppState((prev) => {
      let updatedLogs = [...prev.attendanceLogs];
      if (logData.id) {
        updatedLogs = updatedLogs.map((l) =>
          l.id === logData.id ? ({ ...l, ...logData } as AttendanceLog) : l
        );
      } else {
        const newLog: AttendanceLog = {
          id: 'al-' + Date.now(),
          workerId: logData.workerId!,
          date: logData.date || new Date().toISOString().slice(0, 10),
          day: logData.day || 'Day',
          entryTime: logData.entryTime || '08:30',
          exitTime: logData.exitTime || '18:00',
          breakMins: logData.breakMins ?? 60,
          overtimeHrs: logData.overtimeHrs ?? 0,
          wageRate: logData.wageRate || 1500,
          totalAmount: logData.totalAmount || 1500,
          notes: logData.notes || '',
        };
        updatedLogs.push(newLog);
      }
      return { ...prev, attendanceLogs: updatedLogs };
    });
  };

  const handleDeleteAttendanceLog = (logId: string) => {
    setAppState((prev) => ({
      ...prev,
      attendanceLogs: prev.attendanceLogs.filter((l) => l.id !== logId),
    }));
  };

  const handleSaveContractLog = (logData: Partial<ContractWorkLog>) => {
    setAppState((prev) => {
      let updatedLogs = [...(prev.contractWorkLogs || [])];
      let updatedProdItems = [...prev.productionItems];
      const workerObj = prev.workers.find((w) => w.id === logData.workerId);
      const workerName = workerObj ? workerObj.name : 'Contract Worker';

      const qty = Number(logData.qty) || 1;
      const rate = Number(logData.ratePerItem) || 0;
      const totalAmt = logData.totalAmount ?? qty * rate;
      const dateStr = logData.date || new Date().toISOString().slice(0, 10);
      const workStatus = logData.status || 'in_progress';
      const hoursSpent = Number(logData.timeSpentHours) || 8;

      let savedContractLog: ContractWorkLog;

      if (logData.id) {
        savedContractLog = {
          ...logData,
          qty,
          ratePerItem: rate,
          totalAmount: totalAmt,
          status: workStatus,
          timeSpentHours: hoursSpent,
        } as ContractWorkLog;
        updatedLogs = updatedLogs.map((c) => (c.id === logData.id ? savedContractLog : c));
      } else {
        savedContractLog = {
          id: 'cw-' + Date.now(),
          workerId: logData.workerId!,
          date: dateStr,
          itemName: logData.itemName || 'Theka Contract Work',
          qty,
          ratePerItem: rate,
          totalAmount: totalAmt,
          status: workStatus,
          linkedProductionItemId: logData.linkedProductionItemId,
          timeSpentHours: hoursSpent,
          notes: logData.notes || '',
          createdAt: new Date().toISOString(),
        };
        updatedLogs.push(savedContractLog);
      }

      // Sync with Production Log
      let targetProdId = logData.linkedProductionItemId;

      if (targetProdId === 'new' || (!targetProdId && logData.itemName)) {
        // Create new furniture production item automatically for this Theka contract
        const newProdItem: ProductionItem = {
          id: 'p-' + Date.now(),
          name: logData.itemName || 'Theka Furniture Item',
          photoUrl: '',
          targetPrice: Math.round(totalAmt * 1.8),
          estimatedCost: totalAmt + 5000,
          createdAt: dateStr,
          stages: {
            carpentry: {
              status: workStatus === 'completed' ? 'completed' : 'in_progress',
              workerName,
              timeSpentHours: hoursSpent,
              startDate: dateStr,
              endDate: workStatus === 'completed' ? dateStr : '',
              notes: `Theka Work (${savedContractLog.qty} x Rs ${savedContractLog.ratePerItem}): ${savedContractLog.notes || ''}`,
            },
            surfaceFinishing: {
              status: 'pending',
              workerName: '',
              timeSpentHours: 0,
            },
            polishFinish: {
              status: 'pending',
              workerName: '',
              timeSpentHours: 0,
            },
          },
        };
        updatedProdItems.push(newProdItem);
      } else if (targetProdId) {
        // Link to existing production item
        updatedProdItems = updatedProdItems.map((item) => {
          if (item.id === targetProdId) {
            const currentCarpentry = item.stages.carpentry;
            const newStatus = workStatus === 'completed' ? 'completed' : 'in_progress';
            return {
              ...item,
              stages: {
                ...item.stages,
                carpentry: {
                  ...currentCarpentry,
                  status: newStatus,
                  workerName: currentCarpentry.workerName ? `${currentCarpentry.workerName}, ${workerName}` : workerName,
                  timeSpentHours: (currentCarpentry.timeSpentHours || 0) + hoursSpent,
                  startDate: currentCarpentry.startDate || dateStr,
                  endDate: workStatus === 'completed' ? dateStr : currentCarpentry.endDate,
                  notes: `${currentCarpentry.notes ? currentCarpentry.notes + ' | ' : ''}Theka (${savedContractLog.itemName}, Rs ${totalAmt})`,
                },
              },
            };
          }
          return item;
        });
      }

      return {
        ...prev,
        contractWorkLogs: updatedLogs,
        productionItems: updatedProdItems,
      };
    });
  };

  const handleDeleteContractLog = (logId: string) => {
    setAppState((prev) => ({
      ...prev,
      contractWorkLogs: (prev.contractWorkLogs || []).filter((c) => c.id !== logId),
    }));
  };

  const handleSaveWorkshopExpense = (expenseData: Partial<WorkshopExpense>) => {
    setAppState((prev) => {
      let updatedExpenses = [...(prev.workshopExpenses || [])];
      if (expenseData.id) {
        updatedExpenses = updatedExpenses.map((e) =>
          e.id === expenseData.id ? ({ ...e, ...expenseData } as WorkshopExpense) : e
        );
      } else {
        const newExpense: WorkshopExpense = {
          id: 'we-' + Date.now(),
          date: expenseData.date || new Date().toISOString().slice(0, 10),
          category: expenseData.category || 'Tea & Refreshments',
          title: expenseData.title || 'Workshop Expense',
          amount: Number(expenseData.amount) || 0,
          paidBy: expenseData.paidBy || 'Cash',
          receiptRef: expenseData.receiptRef || '',
          notes: expenseData.notes || '',
          createdAt: new Date().toISOString(),
        };
        updatedExpenses.push(newExpense);
      }
      return { ...prev, workshopExpenses: updatedExpenses };
    });
  };

  const handleDeleteWorkshopExpense = (expenseId: string) => {
    setAppState((prev) => ({
      ...prev,
      workshopExpenses: (prev.workshopExpenses || []).filter((e) => e.id !== expenseId),
    }));
  };

  const handleSavePettyCashDeposit = (depositData: Partial<PettyCashDeposit>) => {
    setAppState((prev) => {
      let updatedDeposits = [...(prev.pettyCashDeposits || [])];
      if (depositData.id) {
        updatedDeposits = updatedDeposits.map((d) =>
          d.id === depositData.id ? ({ ...d, ...depositData } as PettyCashDeposit) : d
        );
      } else {
        const newDeposit: PettyCashDeposit = {
          id: 'pcd-' + Date.now(),
          date: depositData.date || new Date().toISOString().slice(0, 10),
          time: depositData.time || new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
          amount: Number(depositData.amount) || 0,
          addedBy: depositData.addedBy || 'Shop Owner',
          notes: depositData.notes || '',
          createdAt: new Date().toISOString(),
        };
        updatedDeposits.push(newDeposit);
      }
      return {
        ...prev,
        pettyCashDeposits: updatedDeposits,
      };
    });
  };

  const handleDeletePettyCashDeposit = (depositId: string) => {
    setAppState((prev) => ({
      ...prev,
      pettyCashDeposits: (prev.pettyCashDeposits || []).filter((d) => d.id !== depositId),
    }));
  };

  const handleSaveWorkerPayment = (paymentData: Partial<WorkerPayment>) => {
    setAppState((prev) => {
      let updatedPayments = [...(prev.workerPayments || [])];
      if (paymentData.id) {
        updatedPayments = updatedPayments.map((p) =>
          p.id === paymentData.id ? ({ ...p, ...paymentData } as WorkerPayment) : p
        );
      } else {
        const newPayment: WorkerPayment = {
          id: 'wp-' + Date.now(),
          workerId: paymentData.workerId!,
          amount: Number(paymentData.amount) || 0,
          date: paymentData.date || new Date().toISOString().slice(0, 10),
          paymentMethod: paymentData.paymentMethod || 'Cash',
          referenceNumber: paymentData.referenceNumber || '',
          weekLabel: paymentData.weekLabel || '',
          notes: paymentData.notes || '',
          createdAt: new Date().toISOString(),
        };
        updatedPayments.push(newPayment);
      }
      return { ...prev, workerPayments: updatedPayments };
    });
  };

  const handleDeleteWorkerPayment = (paymentId: string) => {
    setAppState((prev) => ({
      ...prev,
      workerPayments: (prev.workerPayments || []).filter((p) => p.id !== paymentId),
    }));
  };

  const handleSaveSupplier = (supplierData: Partial<Supplier>) => {
    setAppState((prev) => {
      let updatedSuppliers = [...prev.suppliers];
      if (supplierData.id) {
        updatedSuppliers = updatedSuppliers.map((s) =>
          s.id === supplierData.id ? ({ ...s, ...supplierData } as Supplier) : s
        );
      } else {
        const newSupplier: Supplier = {
          id: 's-' + Date.now(),
          name: supplierData.name || 'New Supplier',
          category: supplierData.category || 'Timber & Hardware',
          phone: supplierData.phone || '',
          createdAt: new Date().toISOString().slice(0, 10),
        };
        updatedSuppliers.push(newSupplier);
      }
      return { ...prev, suppliers: updatedSuppliers };
    });
  };

  const handleDeleteSupplier = (supplierId: string) => {
    setAppState((prev) => ({
      ...prev,
      suppliers: prev.suppliers.filter((s) => s.id !== supplierId),
      ledgers: prev.ledgers.filter((l) => l.supplierId !== supplierId),
    }));
  };

  const handleUpdateLedgerMonth = (updatedLedger: SupplierLedgerMonth) => {
    setAppState((prev) => {
      const idx = prev.ledgers.findIndex(
        (l) =>
          l.supplierId === updatedLedger.supplierId &&
          l.monthKey === updatedLedger.monthKey
      );
      let updatedLedgers = [...prev.ledgers];
      if (idx >= 0) {
        updatedLedgers[idx] = updatedLedger;
      } else {
        updatedLedgers.push(updatedLedger);
      }
      return { ...prev, ledgers: updatedLedgers };
    });
  };

  const handleSaveProductionItem = (itemData: Partial<ProductionItem>) => {
    setAppState((prev) => {
      let updatedItems = [...prev.productionItems];
      if (itemData.id) {
        updatedItems = updatedItems.map((i) =>
          i.id === itemData.id ? ({ ...i, ...itemData } as ProductionItem) : i
        );
      } else {
        const newItem: ProductionItem = {
          id: 'p-' + Date.now(),
          name: itemData.name || 'New Furniture Item',
          photoUrl: itemData.photoUrl || '',
          targetPrice: itemData.targetPrice || 50000,
          estimatedCost: itemData.estimatedCost || 30000,
          createdAt: new Date().toISOString().slice(0, 10),
          stages: {
            carpentry: {
              status: 'in_progress',
              workerName: prev.workers[0]?.name || 'Master Carpenter',
              timeSpentHours: 0,
              startDate: new Date().toISOString().slice(0, 10),
            },
            surfaceFinishing: {
              status: 'pending',
              workerName: '',
              timeSpentHours: 0,
            },
            polishFinish: {
              status: 'pending',
              workerName: '',
              timeSpentHours: 0,
            },
          },
        };
        updatedItems.push(newItem);
      }
      return { ...prev, productionItems: updatedItems };
    });
  };

  const handleDeleteProductionItem = (itemId: string) => {
    setAppState((prev) => ({
      ...prev,
      productionItems: prev.productionItems.filter((i) => i.id !== itemId),
    }));
  };

  const handleUpdateStage = (
    itemId: string,
    stageKey: 'carpentry' | 'surfaceFinishing' | 'polishFinish',
    stageData: ProductionStage
  ) => {
    setAppState((prev) => {
      const updatedItems = prev.productionItems.map((item) => {
        if (item.id === itemId) {
          return {
            ...item,
            stages: {
              ...item.stages,
              [stageKey]: stageData,
            },
          };
        }
        return item;
      });
      return { ...prev, productionItems: updatedItems };
    });
  };

  const handleSaveSettings = (newSettings: AppSettings) => {
    setAppState((prev) => ({
      ...prev,
      settings: newSettings,
    }));
  };

  const handleRestoreState = (newState: AppState) => {
    setAppState(newState);
    saveAppState(newState);
  };

  const handleResetDemoData = () => {
    setAppState(INITIAL_SAMPLE_STATE);
    saveAppState(INITIAL_SAMPLE_STATE);
  };

  const handleSaveNote = (noteData: Partial<Note>) => {
    setAppState((prev) => {
      let updatedNotes = [...(prev.notes || [])];
      if (noteData.id) {
        updatedNotes = updatedNotes.map((n) =>
          n.id === noteData.id ? ({ ...n, ...noteData } as Note) : n
        );
      } else {
        const newNote: Note = {
          id: 'note-' + Date.now(),
          subject: noteData.subject || '',
          date: noteData.date || new Date().toISOString().slice(0, 10),
          topic: noteData.topic || '',
          content: noteData.content || '',
          createdAt: new Date().toISOString().slice(0, 10),
        };
        updatedNotes.push(newNote);
      }
      return { ...prev, notes: updatedNotes };
    });
  };

  const handleDeleteNote = (noteId: string) => {
    setAppState((prev) => ({
      ...prev,
      notes: (prev.notes || []).filter((n) => n.id !== noteId),
    }));
  };

  // Compute badges for bottom nav
  const currentMonthKey = new Date().toISOString().slice(0, 7);
  let debtAlertCount = 0;
  appState.suppliers.forEach((sup) => {
    const totals = getLedgerMonthTotals(sup.id, currentMonthKey, appState.ledgers);
    if (totals.newBalance >= appState.settings.debtThreshold) {
      debtAlertCount++;
    }
  });

  const inProgressItemsCount = appState.productionItems.filter((item) => {
    const { carpentry, surfaceFinishing, polishFinish } = item.stages;
    return (
      carpentry.status !== 'completed' ||
      surfaceFinishing.status !== 'completed' ||
      polishFinish.status !== 'completed'
    );
  }).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Top Bar */}
      <Navbar
        settings={appState.settings}
        state={appState}
        onOpenBackup={() => setIsBackupOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onRestoreState={handleRestoreState}
        activeTab={activeTab}
      />

      {/* Main View Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6">
        {activeTab === 'dashboard' && (
          <DashboardView
            state={appState}
            onNavigate={(tab) => setActiveTab(tab)}
            onOpenQuickAttendance={() => setActiveTab('attendance')}
            onOpenQuickPurchase={() => setActiveTab('ledger')}
            onOpenQuickProduction={() => setActiveTab('production')}
            onOpenBackup={() => setIsBackupOpen(true)}
          />
        )}

        {activeTab === 'attendance' && (
          <AttendanceView
            state={appState}
            onSaveWorker={handleSaveWorker}
            onDeleteWorker={handleDeleteWorker}
            onSaveLog={handleSaveAttendanceLog}
            onDeleteLog={handleDeleteAttendanceLog}
            onSaveContractLog={handleSaveContractLog}
            onDeleteContractLog={handleDeleteContractLog}
            onSavePayment={handleSaveWorkerPayment}
            onDeletePayment={handleDeleteWorkerPayment}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpensesView
            state={appState}
            onSaveExpense={handleSaveWorkshopExpense}
            onDeleteExpense={handleDeleteWorkshopExpense}
            onSaveDeposit={handleSavePettyCashDeposit}
            onSavePettyDeposit={handleSavePettyCashDeposit}
            onDeleteDeposit={handleDeletePettyCashDeposit}
            onDeletePettyDeposit={handleDeletePettyCashDeposit}
          />
        )}

        {activeTab === 'ledger' && (
          <LedgerView
            state={appState}
            onSaveSupplier={handleSaveSupplier}
            onDeleteSupplier={handleDeleteSupplier}
            onUpdateLedgerMonth={handleUpdateLedgerMonth}
          />
        )}

        {activeTab === 'production' && (
          <ProductionView
            state={appState}
            onSaveProductionItem={handleSaveProductionItem}
            onDeleteProductionItem={handleDeleteProductionItem}
            onUpdateStage={handleUpdateStage}
          />
        )}

        {activeTab === 'reports' && (
          <ReportGeneratorView
            state={appState}
            onImportState={handleRestoreState}
          />
        )}

        {activeTab === 'notes' && (
          <NotesView
            state={appState}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
          />
        )}
      </main>

      {/* Fixed High-Contrast Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        debtAlertCount={debtAlertCount}
        inProgressItemsCount={inProgressItemsCount}
      />

      {/* Modals */}
      <BackupModal
        isOpen={isBackupOpen}
        onClose={() => setIsBackupOpen(false)}
        state={appState}
        onRestoreState={handleRestoreState}
        onResetDemoData={handleResetDemoData}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={appState.settings}
        onSaveSettings={handleSaveSettings}
      />
    </div>
  );
}
