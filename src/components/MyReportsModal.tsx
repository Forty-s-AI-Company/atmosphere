import { useState } from 'react';
import {
  Camera,
  ClipboardList,
  Eye,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X
} from 'lucide-react';
import type { PartnerProfile } from '../types/auth';
import type { AirPurifierCase } from '../types/case';
import { deriveCaseSummary } from '../utils/caseHelpers';

interface MyReportsModalProps {
  currentPartner: PartnerProfile;
  isAdmin?: boolean;
  myCases: AirPurifierCase[];
  isContainedInFrame: boolean;
  onViewCase: (item: AirPurifierCase) => void;
  onEditCase: (item: AirPurifierCase) => void;
  onDeleteCase: (id: string) => Promise<void>;
  onCreateNew: () => void;
  onClose: () => void;
}

export function MyReportsModal({
  currentPartner,
  isAdmin = false,
  myCases,
  isContainedInFrame,
  onViewCase,
  onEditCase,
  onDeleteCase,
  onCreateNew,
  onClose
}: MyReportsModalProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteCase(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div
      onClick={onClose}
      className={`${
        isContainedInFrame ? 'absolute inset-0' : 'fixed inset-0'
      } z-[84] bg-slate-950/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90dvh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
      >
        {/* 標題列 */}
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <ClipboardList className="w-4 h-4 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-sm font-black truncate">
                  {isAdmin
                    ? `全站實測紀錄管理（${myCases.length} 筆）`
                    : `我的實測上傳紀錄（${myCases.length} 筆）`}
                </span>
                {isAdmin && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black shrink-0">
                    管理員
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-300 truncate">
                {currentPartner.name} ・ 編號 {currentPartner.partnerId}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateNew();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>新增</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉紀錄列表"
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 清單內容 */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2.5 bg-slate-50 text-xs">
          {myCases.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
              <p className="text-slate-600 font-bold">
                {isAdmin
                  ? '目前尚無可管理的實測上傳紀錄'
                  : '您目前尚未上傳任何實測數據紀錄'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCreateNew();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black transition"
              >
                <Plus className="w-4 h-4" />
                <span>立即新增第一筆實測</span>
              </button>
            </div>
          ) : (
            myCases.map((item) => {
              const summary = deriveCaseSummary(item);
              const isConfirming = confirmDeleteId === item.id;
              const isDeleting = deletingId === item.id;

              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* 縮圖 */}
                    <div
                      style={
                        summary.cardBeforeImg
                          ? { backgroundImage: `url("${summary.cardBeforeImg}")` }
                          : undefined
                      }
                      className="w-16 h-16 rounded-xl bg-slate-900 bg-cover bg-center shrink-0 flex items-center justify-center border border-slate-200 overflow-hidden"
                    >
                      {!summary.cardBeforeImg && (
                        <Camera className="w-5 h-5 text-slate-400 opacity-70" />
                      )}
                    </div>

                    {/* 摘要資訊 */}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">
                          <MapPin className="w-2.5 h-2.5 text-rose-400" />
                          {summary.fullLocation}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {item.testDate}
                        </span>
                        {isAdmin && item.reporter && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px] font-extrabold">
                            回報：{item.reporter.name}（{item.reporter.partnerId}）
                          </span>
                        )}
                      </div>

                      <div className="font-black text-slate-900 text-sm truncate">
                        {item.brandAlias}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="text-red-600 font-bold">
                          PM0.3:{' '}
                          {summary.beforePm03 !== null
                            ? summary.beforePm03.toLocaleString()
                            : '--'}{' '}
                          →{' '}
                          <span className="text-emerald-600">
                            {summary.afterPm03 !== null
                              ? summary.afterPm03.toLocaleString()
                              : '--'}
                          </span>
                        </span>
                        <span className="text-orange-600 font-bold">
                          甲醛:{' '}
                          {summary.beforeFormaldehyde !== null
                            ? summary.beforeFormaldehyde.toFixed(2)
                            : '--'}{' '}
                          →{' '}
                          <span className="text-emerald-600">
                            {summary.afterFormaldehyde !== null
                              ? summary.afterFormaldehyde.toFixed(2)
                              : '--'}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 操作按鈕 */}
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    {!isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onViewCase(item)}
                          className="min-h-[34px] px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-1 transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>觀看</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditCase(item)}
                          className="min-h-[34px] px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 font-bold flex items-center gap-1 transition"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>編輯</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="min-h-[34px] px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-bold flex items-center gap-1 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>刪除</span>
                        </button>
                      </>
                    ) : (
                      <div className="flex items-center gap-1.5 bg-red-50 p-1 rounded-xl border border-red-200">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleConfirmDelete(item.id)}
                          className="min-h-[30px] px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-black transition"
                        >
                          {isDeleting ? '刪除中...' : '確定刪除'}
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[30px] px-2.5 py-1 rounded-lg bg-white text-slate-600 border border-slate-200 font-bold"
                        >
                          取消
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
