import { useState, type FormEvent } from 'react';
import { Camera, PlusCircle, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { CITY_OPTIONS, SCENARIO_OPTIONS } from '../constants/airQuality';
import { SAMPLE_PHOTOS } from '../data/samplePhotos';
import type { PartnerProfile } from '../types/auth';
import type {
  AirPurifierCase,
  EvidenceTab,
  ReportFormState,
  StageFormInput,
  StageRole
} from '../types/case';
import { buildCaseFromForm } from '../utils/caseHelpers';
import { readAndCompressImage } from '../utils/imageUpload';

interface ReportModalProps {
  currentPartner: PartnerProfile | null;
  onSubmitCase: (created: AirPurifierCase) => Promise<void>;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

const createInitialFormState = (): ReportFormState => ({
  scenario: 'competitor_vs_amway',
  city: '台中市',
  district: '南屯區',
  brandAlias: '日系 P 牌（nanoe 除濕清淨款）',
  filterAge: '使用約 6 個月',
  odorDescription: '',
  flags: {
    hasOdor: true,
    filterIsNew: false,
    isPetOrAllergy: true
  },
  stages: {
    baseline: {
      pm25: '78',
      formaldehyde: '0.45',
      pm25Img: '',
      pm03: '15200',
      pm03Img: ''
    },
    competitor_or_before: {
      pm25: '132',
      formaldehyde: '1.18',
      pm25Img: SAMPLE_PHOTOS.monitorHigh,
      pm03: '21400',
      pm03Img: SAMPLE_PHOTOS.laserHigh
    },
    amway_after: {
      pm25: '2',
      formaldehyde: '0.02',
      pm25Img: SAMPLE_PHOTOS.amwayZeroMonitor,
      pm03: '0',
      pm03Img: SAMPLE_PHOTOS.amwayZeroPm03
    }
  },
  filterComparison: {
    beforeImg: '',
    afterImg: ''
  }
});

interface ImageUploadSlotProps {
  imageUrl: string;
  uploadLabel: string;
  sampleLabel: string;
  borderToneClass: string;
  buttonToneClass: string;
  sampleLinkClass: string;
  heightClass?: string;
  onUploadFile: (file: File) => void;
  onApplySample: () => void;
  onClear: () => void;
}

function ImageUploadSlot({
  imageUrl,
  uploadLabel,
  sampleLabel,
  borderToneClass,
  buttonToneClass,
  sampleLinkClass,
  heightClass = 'h-28',
  onUploadFile,
  onApplySample,
  onClear
}: ImageUploadSlotProps) {
  return (
    <div
      style={imageUrl ? { backgroundImage: `url("${imageUrl}")` } : undefined}
      className={`relative ${heightClass} rounded-xl border-2 border-dashed ${borderToneClass} bg-white bg-cover bg-center flex flex-col items-center justify-center overflow-hidden`}
    >
      {!imageUrl ? (
        <div className="flex flex-col items-center gap-1.5 p-2 text-center">
          <label
            className={`px-2.5 py-1 rounded-lg ${buttonToneClass} text-white text-[11px] font-bold cursor-pointer flex items-center gap-1`}
          >
            <Upload className="w-3 h-3" />
            <span>{uploadLabel}</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadFile(file);
              }}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={onApplySample}
            className={`text-[10px] font-bold underline ${sampleLinkClass}`}
          >
            {sampleLabel}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onClear}
          className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/75 text-white hover:bg-red-600"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export function ReportModal({
  currentPartner,
  onSubmitCase,
  onNotify,
  onClose
}: ReportModalProps) {
  const [submitTab, setSubmitTab] = useState<EvidenceTab>('pm25_hcho');
  const [form, setForm] = useState<ReportFormState>(createInitialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateStageField = (
    role: StageRole,
    key: keyof StageFormInput,
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      stages: {
        ...prev.stages,
        [role]: {
          ...prev.stages[role],
          [key]: value
        }
      }
    }));
  };

  const handleImageUpload = async (
    file: File,
    onSuccess: (compressedDataUrl: string) => void
  ) => {
    try {
      const dataUrl = await readAndCompressImage(file);
      onSuccess(dataUrl);
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : '圖片處理失敗，請重新選擇'
      );
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const created = buildCaseFromForm(form, currentPartner);
      await onSubmitCase(created);
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : '發布失敗，請稍後再試'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const visibleRoles: StageRole[] =
    form.scenario === 'three_stage'
      ? ['baseline', 'competitor_or_before', 'amway_after']
      : ['competitor_or_before', 'amway_after'];

  const stageConfig: Record<
    StageRole,
    {
      title: string;
      samplePm25: string;
      samplePm03: string;
      cardClass: string;
      titleClass: string;
      borderTone: string;
      btnTone: string;
      linkTone: string;
      inputBorder: string;
      inputText: string;
      uploadLabelPm25: string;
      uploadLabelPm03: string;
    }
  > = {
    baseline: {
      title: '① 無空清過濾前（室內基準）',
      samplePm25: SAMPLE_PHOTOS.roomBaseline,
      samplePm03: SAMPLE_PHOTOS.roomBaseline,
      cardClass: 'border-slate-300 bg-slate-50',
      titleClass: 'text-slate-700',
      borderTone: 'border-slate-300',
      btnTone: 'bg-slate-800',
      linkTone: 'text-sky-600',
      inputBorder: 'border-slate-300',
      inputText: 'text-slate-800',
      uploadLabelPm25: '上傳儀器照',
      uploadLabelPm03: '上傳計數器照'
    },
    competitor_or_before: {
      title:
        form.scenario === 'three_stage'
          ? '② 他牌空清過濾後'
          : form.scenario === 'amway_only'
          ? '① 逸新過濾前'
          : '① 他牌空清出風口',
      samplePm25: SAMPLE_PHOTOS.monitorHigh,
      samplePm03: SAMPLE_PHOTOS.laserHigh,
      cardClass: 'border-red-200 bg-red-50/40',
      titleClass: 'text-red-700',
      borderTone: 'border-red-300',
      btnTone: 'bg-red-600',
      linkTone: 'text-red-600',
      inputBorder: 'border-red-200',
      inputText: 'text-red-600',
      uploadLabelPm25: '上傳儀器照',
      uploadLabelPm03: '上傳計數器照'
    },
    amway_after: {
      title:
        form.scenario === 'three_stage'
          ? '③ 安麗逸新過濾後'
          : '② 安麗逸新過濾後',
      samplePm25: SAMPLE_PHOTOS.amwayZeroMonitor,
      samplePm03: SAMPLE_PHOTOS.amwayZeroPm03,
      cardClass: 'border-emerald-300 bg-emerald-50/40',
      titleClass: 'text-emerald-700',
      borderTone: 'border-emerald-300',
      btnTone: 'bg-emerald-600',
      linkTone: 'text-emerald-700',
      inputBorder: 'border-emerald-200',
      inputText: 'text-emerald-600',
      uploadLabelPm25: '上傳達標照',
      uploadLabelPm03: '上傳歸零照'
    }
  };

  const gridColsClass =
    form.scenario === 'three_stage'
      ? 'grid-cols-1 md:grid-cols-3'
      : 'grid-cols-1 md:grid-cols-2';

  return (
    <div className="fixed inset-0 z-[85] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <PlusCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-sm font-black truncate">
              夥伴現場實測回報
              {currentPartner
                ? `（${currentPartner.name}・${currentPartner.partnerId}）`
                : '（支援多階段與多圖分頁上傳）'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-4 space-y-4 text-xs"
        >
          {/* 第一步：情境與基本資料 */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-3.5 space-y-3">
            <div className="font-black text-slate-900 text-xs flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-sky-600" />
              <span>第一步：選擇實測情境與機器資訊</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {SCENARIO_OPTIONS.map((sc) => (
                <button
                  type="button"
                  key={sc.id}
                  onClick={() => setForm({ ...form, scenario: sc.id })}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    form.scenario === sc.id
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="font-black text-xs">{sc.title}</div>
                  <div
                    className={`text-[10px] mt-0.5 ${
                      form.scenario === sc.id
                        ? 'text-slate-300'
                        : 'text-slate-400'
                    }`}
                  >
                    {sc.desc}
                  </div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  縣市
                </label>
                <select
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full border border-slate-300 bg-white rounded-xl p-2 font-bold"
                >
                  {CITY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  行政區
                </label>
                <input
                  type="text"
                  required
                  value={form.district}
                  onChange={(e) =>
                    setForm({ ...form, district: e.target.value })
                  }
                  placeholder="例：沙鹿區"
                  className="w-full border border-slate-300 bg-white rounded-xl p-2 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  品牌與機型代稱
                </label>
                <input
                  type="text"
                  required
                  value={form.brandAlias}
                  onChange={(e) =>
                    setForm({ ...form, brandAlias: e.target.value })
                  }
                  className="w-full border border-slate-300 bg-white rounded-xl p-2 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  濾網使用時間
                </label>
                <input
                  type="text"
                  required
                  value={form.filterAge}
                  onChange={(e) =>
                    setForm({ ...form, filterAge: e.target.value })
                  }
                  className="w-full border border-slate-300 bg-white rounded-xl p-2 font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">
                現場異味 / 環境狀況備註（選填）
              </label>
              <input
                type="text"
                value={form.odorDescription}
                onChange={(e) =>
                  setForm({ ...form, odorDescription: e.target.value })
                }
                placeholder="例：出風口有潮濕霉味、新裝潢木作刺鼻味"
                className="w-full border border-slate-300 bg-white rounded-xl p-2 font-bold"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.flags.hasOdor}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      flags: { ...form.flags, hasOdor: e.target.checked }
                    })
                  }
                />
                <span>🤢 出風口有酸味/霉味</span>
              </label>
              <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.flags.filterIsNew}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      flags: { ...form.flags, filterIsNew: e.target.checked }
                    })
                  }
                />
                <span>🆕 剛換新濾網仍超標</span>
              </label>
              <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.flags.isPetOrAllergy}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      flags: {
                        ...form.flags,
                        isPetOrAllergy: e.target.checked
                      }
                    })
                  }
                />
                <span>🐱 家有毛孩/過敏兒</span>
              </label>
            </div>
          </div>

          {/* 第二步：分頁上傳各階段圖文 */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-black text-slate-900 text-xs flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-emerald-600" />
                <span>
                  第二步：分頁上傳各階段實拍圖與讀數（沒測的項目可留空）
                </span>
              </span>
            </div>

            <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto">
              {[
                { id: 'pm25_hcho' as const, label: '1. PM2.5 & 甲醛實測' },
                { id: 'pm03' as const, label: '2. PM0.3 粒子實測' },
                { id: 'filter' as const, label: '3. 逸新濾網對比照' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubmitTab(tab.id)}
                  className={`flex-1 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-black whitespace-nowrap transition ${
                    submitTab === tab.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {submitTab === 'pm25_hcho' && (
              <div className={`grid gap-3 ${gridColsClass}`}>
                {visibleRoles.map((role) => {
                  const cfg = stageConfig[role];
                  const stageInput = form.stages[role];
                  return (
                    <div
                      key={role}
                      className={`rounded-2xl border p-3 space-y-2.5 ${cfg.cardClass}`}
                    >
                      <div className={`font-black ${cfg.titleClass}`}>
                        {cfg.title}
                      </div>
                      <ImageUploadSlot
                        imageUrl={stageInput.pm25Img}
                        uploadLabel={cfg.uploadLabelPm25}
                        sampleLabel="套用示範實拍圖"
                        borderToneClass={cfg.borderTone}
                        buttonToneClass={cfg.btnTone}
                        sampleLinkClass={cfg.linkTone}
                        onUploadFile={(file) =>
                          handleImageUpload(file, (url) =>
                            updateStageField(role, 'pm25Img', url)
                          )
                        }
                        onApplySample={() =>
                          updateStageField(role, 'pm25Img', cfg.samplePm25)
                        }
                        onClear={() => updateStageField(role, 'pm25Img', '')}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-slate-600">
                            PM2.5 (µg/m³)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={stageInput.pm25}
                            onChange={(e) =>
                              updateStageField(role, 'pm25', e.target.value)
                            }
                            className={`w-full border ${cfg.inputBorder} rounded-lg p-1.5 font-black ${cfg.inputText} bg-white`}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-600">
                            甲醛 (mg/m³)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={stageInput.formaldehyde}
                            onChange={(e) =>
                              updateStageField(
                                role,
                                'formaldehyde',
                                e.target.value
                              )
                            }
                            className={`w-full border ${cfg.inputBorder} rounded-lg p-1.5 font-black ${cfg.inputText} bg-white`}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {submitTab === 'pm03' && (
              <div className={`grid gap-3 ${gridColsClass}`}>
                {visibleRoles.map((role) => {
                  const cfg = stageConfig[role];
                  const stageInput = form.stages[role];
                  return (
                    <div
                      key={role}
                      className={`rounded-2xl border p-3 space-y-2.5 ${cfg.cardClass}`}
                    >
                      <div className={`font-black ${cfg.titleClass}`}>
                        {cfg.title} PM0.3
                      </div>
                      <ImageUploadSlot
                        imageUrl={stageInput.pm03Img}
                        uploadLabel={cfg.uploadLabelPm03}
                        sampleLabel="套用示範圖"
                        borderToneClass={cfg.borderTone}
                        buttonToneClass={cfg.btnTone}
                        sampleLinkClass={cfg.linkTone}
                        heightClass="h-32"
                        onUploadFile={(file) =>
                          handleImageUpload(file, (url) =>
                            updateStageField(role, 'pm03Img', url)
                          )
                        }
                        onApplySample={() =>
                          updateStageField(role, 'pm03Img', cfg.samplePm03)
                        }
                        onClear={() => updateStageField(role, 'pm03Img', '')}
                      />
                      <div>
                        <label className="text-[10px] font-bold text-slate-600">
                          PM0.3 顆粒讀數（顆）
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={stageInput.pm03}
                          onChange={(e) =>
                            updateStageField(role, 'pm03', e.target.value)
                          }
                          className={`w-full border ${cfg.inputBorder} rounded-lg p-1.5 font-black ${cfg.inputText} bg-white`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {submitTab === 'filter' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="font-black text-slate-800">
                    使用前（邊角貼衛生紙遮蔽）
                  </div>
                  <ImageUploadSlot
                    imageUrl={form.filterComparison.beforeImg}
                    uploadLabel="上傳使用前濾網照"
                    sampleLabel="套用示範衛生紙遮蔽照"
                    borderToneClass="border-slate-300"
                    buttonToneClass="bg-slate-800"
                    sampleLinkClass="text-sky-600"
                    heightClass="h-36"
                    onUploadFile={(file) =>
                      handleImageUpload(file, (url) =>
                        setForm((prev) => ({
                          ...prev,
                          filterComparison: {
                            ...prev.filterComparison,
                            beforeImg: url
                          }
                        }))
                      )
                    }
                    onApplySample={() =>
                      setForm((prev) => ({
                        ...prev,
                        filterComparison: {
                          ...prev.filterComparison,
                          beforeImg: SAMPLE_PHOTOS.filterBeforeTissue
                        }
                      }))
                    }
                    onClear={() =>
                      setForm((prev) => ({
                        ...prev,
                        filterComparison: {
                          ...prev.filterComparison,
                          beforeImg: ''
                        }
                      }))
                    }
                  />
                </div>

                <div className="rounded-2xl border border-emerald-300 bg-emerald-50/40 p-3 space-y-2">
                  <div className="font-black text-emerald-800">
                    使用後（撕下衛生紙對比）
                  </div>
                  <ImageUploadSlot
                    imageUrl={form.filterComparison.afterImg}
                    uploadLabel="上傳撕下衛生紙對比照"
                    sampleLabel="套用示範撕紙對比照"
                    borderToneClass="border-emerald-300"
                    buttonToneClass="bg-emerald-600"
                    sampleLinkClass="text-emerald-700"
                    heightClass="h-36"
                    onUploadFile={(file) =>
                      handleImageUpload(file, (url) =>
                        setForm((prev) => ({
                          ...prev,
                          filterComparison: {
                            ...prev.filterComparison,
                            afterImg: url
                          }
                        }))
                      )
                    }
                    onApplySample={() =>
                      setForm((prev) => ({
                        ...prev,
                        filterComparison: {
                          ...prev.filterComparison,
                          afterImg: SAMPLE_PHOTOS.filterAfterTissue
                        }
                      }))
                    }
                    onClear={() =>
                      setForm((prev) => ({
                        ...prev,
                        filterComparison: {
                          ...prev.filterComparison,
                          afterImg: ''
                        }
                      }))
                    }
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 flex gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 min-h-[42px] bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black text-xs py-2.5 rounded-xl shadow-sm"
            >
              {isSubmitting ? '上傳與發布中...' : '立即發布至實測資料庫'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-5 py-2.5 border border-slate-200 rounded-xl font-bold text-slate-600"
            >
              取消
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
