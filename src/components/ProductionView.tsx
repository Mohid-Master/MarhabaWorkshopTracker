import React, { useState } from 'react';
import {
  Hammer,
  Plus,
  Clock,
  User,
  Calendar,
  CheckCircle2,
  Image as ImageIcon,
  DollarSign,
  Trash2,
  Edit2,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { AppState, ProductionItem, ProductionStage, StageStatus } from '../types';
import { formatCurrency } from '../lib/storage';

interface ProductionViewProps {
  state: AppState;
  onSaveProductionItem: (item: Partial<ProductionItem>) => void;
  onDeleteProductionItem: (itemId: string) => void;
  onUpdateStage: (
    itemId: string,
    stageKey: 'carpentry' | 'surfaceFinishing' | 'polishFinish',
    stageData: ProductionStage
  ) => void;
}

const PRESET_SAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80',
];

export const ProductionView: React.FC<ProductionViewProps> = ({
  state,
  onSaveProductionItem,
  onDeleteProductionItem,
  onUpdateStage,
}) => {
  // Modals
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<ProductionItem> | null>(null);

  const [isStageModalOpen, setIsStageModalOpen] = useState(false);
  const [activeStageTarget, setActiveStageTarget] = useState<{
    itemId: string;
    stageKey: 'carpentry' | 'surfaceFinishing' | 'polishFinish';
    stageData: ProductionStage;
  } | null>(null);

  // File Upload Helper to convert local image to base64 Data URL
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setEditingItem((prev) => ({
          ...prev,
          photoUrl: event.target?.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const getStageStatusBadge = (status: StageStatus) => {
    switch (status) {
      case 'completed':
        return (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Done
          </span>
        );
      case 'in_progress':
        return (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
            <Clock className="w-3 h-3 animate-spin" /> In Progress
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            Pending
          </span>
        );
    }
  };

  return (
    <div className="space-y-5 pb-20">
      {/* Header Banner */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-xl text-slate-900 tracking-tight">
            Workshop Production Pipeline
          </h2>
          <p className="text-xs text-slate-500">
            3-Stage sequential furniture tracking (Carpentry &rarr; Surface &rarr; Polish)
          </p>
        </div>

        <button
          onClick={() => {
            setEditingItem({
              name: '',
              targetPrice: 50000,
              estimatedCost: 30000,
              photoUrl: PRESET_SAMPLE_PHOTOS[0],
            });
            setIsItemModalOpen(true);
          }}
          id="btn-add-production-item"
          className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold transition cursor-pointer shadow-xs"
        >
          <Plus className="w-3.5 h-3.5 text-indigo-400" />
          <span>New Job Card</span>
        </button>
      </div>

      {state.productionItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <Hammer className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-semibold text-slate-900 text-base">
            No Furniture Jobs Active
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Create an item master card with photos, target pricing, and stage assignments for your carpenters and polishers.
          </p>
          <button
            onClick={() => {
              setEditingItem({
                name: '',
                targetPrice: 50000,
                estimatedCost: 30000,
                photoUrl: PRESET_SAMPLE_PHOTOS[0],
              });
              setIsItemModalOpen(true);
            }}
            className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold text-xs hover:bg-indigo-700 transition cursor-pointer"
          >
            + New Furniture Job
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.productionItems.map((item) => {
            const margin = (item.targetPrice || 0) - (item.estimatedCost || 0);

            // Compute stage statuses
            const stages = [
              { key: 'carpentry' as const, label: '1. Carpentry', data: item.stages.carpentry },
              { key: 'surfaceFinishing' as const, label: '2. Surface Finish', data: item.stages.surfaceFinishing },
              { key: 'polishFinish' as const, label: '3. Polish Finish', data: item.stages.polishFinish },
            ];

            const completedCount = stages.filter((s) => s.data.status === 'completed').length;

            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col justify-between"
              >
                {/* Photo Header & Target Price Badge */}
                <div className="relative h-44 bg-slate-100 overflow-hidden group">
                  {item.photoUrl ? (
                    <img
                      src={item.photoUrl}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                      <ImageIcon className="w-8 h-8 text-slate-300" />
                      <span className="text-xs font-medium mt-1">No Image Captured</span>
                    </div>
                  )}

                  {/* Target Price Tag Overlay */}
                  <div className="absolute top-3 right-3 bg-slate-900/90 backdrop-blur-xs text-white px-3 py-1 rounded-md text-xs font-semibold shadow-xs">
                    Tag: {formatCurrency(item.targetPrice, state.settings.currencySymbol)}
                  </div>

                  <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-xs text-slate-900 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider shadow-xs">
                    {completedCount}/3 Stages Completed
                  </div>
                </div>

                {/* Content Body */}
                <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-base text-slate-900 leading-snug">
                        {item.name}
                      </h3>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => {
                            setEditingItem(item);
                            setIsItemModalOpen(true);
                          }}
                          className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 transition cursor-pointer"
                          title="Edit Master Card"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('Delete this production card?')) {
                              onDeleteProductionItem(item.id);
                            }
                          }}
                          className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Delete Card"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                      <span>Est. Cost: {formatCurrency(item.estimatedCost, state.settings.currencySymbol)}</span>
                      <span className="font-semibold text-emerald-600">
                        Est. Margin: {formatCurrency(margin, state.settings.currencySymbol)}
                      </span>
                    </div>
                  </div>

                  {/* Three-Stage Workflow Cards */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Workflow Stage Tracker
                    </span>

                    <div className="grid grid-cols-1 gap-2">
                      {stages.map((st) => (
                        <div
                          key={st.key}
                          onClick={() =>
                            setActiveStageTarget({
                              itemId: item.id,
                              stageKey: st.key,
                              stageData: st.data,
                            })
                          }
                          className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-slate-300 transition cursor-pointer flex items-center justify-between gap-2 group"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-slate-900">
                                {st.label}
                              </span>
                              {getStageStatusBadge(st.data.status)}
                            </div>

                            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                              {st.data.workerName && (
                                <span className="flex items-center gap-1 font-medium text-slate-700">
                                  <User className="w-3 h-3 text-indigo-500" /> {st.data.workerName}
                                </span>
                              )}
                              {st.data.timeSpentHours > 0 && (
                                <span>· {st.data.timeSpentHours} hrs</span>
                              )}
                              {st.data.notes && (
                                <span className="italic text-slate-600">
                                  "{st.data.notes}"
                                </span>
                              )}
                            </div>
                          </div>

                          <span className="text-xs text-indigo-600 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                            Edit &rarr;
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* --- MODAL: Add/Edit Production Item Master Card --- */}
      {isItemModalOpen && editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl p-5 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
            <h3 className="font-semibold text-lg text-slate-900">
              {editingItem.id ? 'Edit Furniture Master Card' : 'New Production Item'}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Item Name / Description *
                </label>
                <input
                  type="text"
                  value={editingItem.name || ''}
                  onChange={(e) =>
                    setEditingItem((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Royal Sheesham 6-Chair Dining Set"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Target Price Tag ({state.settings.currencySymbol}) *
                  </label>
                  <input
                    type="number"
                    value={editingItem.targetPrice || ''}
                    onChange={(e) =>
                      setEditingItem((prev) => ({
                        ...prev,
                        targetPrice: Number(e.target.value),
                      }))
                    }
                    placeholder="185000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Estimated Cost ({state.settings.currencySymbol}) *
                  </label>
                  <input
                    type="number"
                    value={editingItem.estimatedCost || ''}
                    onChange={(e) =>
                      setEditingItem((prev) => ({
                        ...prev,
                        estimatedCost: Number(e.target.value),
                      }))
                    }
                    placeholder="110000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900"
                  />
                </div>
              </div>

              {/* Photo Input (Upload Device Image or Sample) */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Item Photo (Device Image or Snapshot)
                </label>

                {editingItem.photoUrl && (
                  <div className="relative h-32 rounded-xl overflow-hidden border border-slate-200">
                    <img
                      src={editingItem.photoUrl}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <label className="flex-1 py-2 px-3 rounded-md bg-slate-50 border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-700 text-center cursor-pointer transition">
                    📁 Upload Device Image
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="text-[10px] text-slate-400 font-medium">
                  Or pick a sample preset:
                </div>
                <div className="flex items-center gap-2">
                  {PRESET_SAMPLE_PHOTOS.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setEditingItem((prev) => ({ ...prev, photoUrl: url }))
                      }
                      className="w-12 h-12 rounded-lg overflow-hidden border-2 transition cursor-pointer shrink-0 hover:scale-105"
                      style={{
                        borderColor:
                          editingItem.photoUrl === url ? '#4f46e5' : '#e2e8f0',
                      }}
                    >
                      <img src={url} alt="Preset" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsItemModalOpen(false)}
                className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!editingItem.name) return alert('Please enter item name.');
                  onSaveProductionItem(editingItem);
                  setIsItemModalOpen(false);
                }}
                className="px-3.5 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer shadow-xs"
              >
                Save Job Card
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: Stage Details Update --- */}
      {activeStageTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl p-5 shadow-xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Update Stage Workflow
              </span>
              <h3 className="font-semibold text-lg text-slate-900">
                {activeStageTarget.stageKey === 'carpentry' && '1. Carpentry Stage'}
                {activeStageTarget.stageKey === 'surfaceFinishing' && '2. Surface Finishing Stage'}
                {activeStageTarget.stageKey === 'polishFinish' && '3. Polish Finish Stage'}
              </h3>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Stage Progress Status *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['pending', 'in_progress', 'completed'] as StageStatus[]).map(
                    (st) => {
                      const isSelected = activeStageTarget.stageData.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            setActiveStageTarget((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    stageData: { ...prev.stageData, status: st },
                                  }
                                : null
                            )
                          }
                          className={`py-2 px-2 rounded-md text-xs font-semibold capitalize transition border cursor-pointer ${
                            isSelected
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {st.replace('_', ' ')}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Assigned Worker Name
                </label>
                <input
                  type="text"
                  value={activeStageTarget.stageData.workerName || ''}
                  onChange={(e) =>
                    setActiveStageTarget((prev) =>
                      prev
                        ? {
                            ...prev,
                            stageData: {
                              ...prev.stageData,
                              workerName: e.target.value,
                            },
                          }
                        : null
                    )
                  }
                  placeholder="e.g. Imran Ali / Zubair Khan"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={activeStageTarget.stageData.startDate || ''}
                    onChange={(e) =>
                      setActiveStageTarget((prev) =>
                        prev
                          ? {
                              ...prev,
                              stageData: {
                                ...prev.stageData,
                                startDate: e.target.value,
                              },
                            }
                          : null
                      )
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    End Date (If Finished)
                  </label>
                  <input
                    type="date"
                    value={activeStageTarget.stageData.endDate || ''}
                    onChange={(e) =>
                      setActiveStageTarget((prev) =>
                        prev
                          ? {
                              ...prev,
                              stageData: {
                                ...prev.stageData,
                                endDate: e.target.value,
                              },
                            }
                          : null
                      )
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Total Time Spent (Hours)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={activeStageTarget.stageData.timeSpentHours || 0}
                  onChange={(e) =>
                    setActiveStageTarget((prev) =>
                      prev
                        ? {
                            ...prev,
                            stageData: {
                              ...prev.stageData,
                              timeSpentHours: Number(e.target.value),
                            },
                          }
                        : null
                    )
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Stage Craft Notes / Specification
                </label>
                <input
                  type="text"
                  value={activeStageTarget.stageData.notes || ''}
                  onChange={(e) =>
                    setActiveStageTarget((prev) =>
                      prev
                        ? {
                            ...prev,
                            stageData: {
                              ...prev.stageData,
                              notes: e.target.value,
                            },
                          }
                        : null
                    )
                  }
                  placeholder="e.g. PU High Gloss Coat 2 or 240 Grit Sanding"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setActiveStageTarget(null)}
                className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (activeStageTarget) {
                    onUpdateStage(
                      activeStageTarget.itemId,
                      activeStageTarget.stageKey,
                      activeStageTarget.stageData
                    );
                    setActiveStageTarget(null);
                  }
                }}
                className="px-3.5 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer shadow-xs"
              >
                Update Stage
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
