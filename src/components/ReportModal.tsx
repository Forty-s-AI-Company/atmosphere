import { useState, type FormEvent } from 'react';
import {
  Camera,
  ChevronDown,
  LocateFixed,
  PlusCircle,
  Sparkles,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import {
  CITY_OPTIONS,
  PURIFIER_PRESETS,
  SCENARIO_OPTIONS
} from '../constants/airQuality';
import type { PartnerProfile } from '../types/auth';
import type {
  AirPurifierCase,
  EvidenceTab,
  ReportFormState,
  StageFormInput,
  StageRole
} from '../types/case';
import { buildCaseFromForm, caseToFormState } from '../utils/caseHelpers';
import { readAndCompressImage } from '../utils/imageUpload';
import {
  detectCurrentTaiwanLocation,
  extractPhotoMetadata
} from '../utils/locationHelpers';

interface ReportModalProps {
  currentPartner: PartnerProfile | null;
  editingCase?: AirPurifierCase | null;
  onSubmitCase: (saved: AirPurifierCase) => Promise<void>;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

const getTodayYmd = (): string => new Date().toISOString().split('T')[0];

const createEmptyStageInput = (): StageFormInput => ({
  pm25: '',
  formaldehyde: '',
  pm25Img: '',
  pm03: '',
  pm03Img: ''
});

const createInitialFormState = (): ReportFormState => ({
  scenario: 'competitor_vs_amway',
  city: '台中市',
  district: '',
  brandAlias: '',
  filterAge: '',
  testDate: getTodayYmd(),
  odorDescription: '',
  flags: {
    hasOdor: false,
    filterIsNew: false,
    isPetOrAllergy: false
  },
  stages: {
    baseline: createEmptyStageInput(),
    competitor_or_before: createEmptyStageInput(),
    amway_after: createEmptyStageInput()
  },
  filterComparison: {
    beforeImg: '',
    afterImg: ''
  }
});

interface ImageUploadSlotProps {
  imageUrl: string;
  uploadLabel: string;
  borderToneClass: string;
  buttonToneClass: string;
  heightClass?: string;
  onUploadFile: (file: File) => void;
  onClear: () => void;
}

function ImageUploadSlot({
  imageUrl,
  uploadLabel,
  borderToneClass,
  buttonToneClass,
  heightClass = 'h-28',
  onUploadFile,
  onClear
}: ImageUploadSlotProps) {
  return (
    <div
      style={imageUrl ? { backgroundImage: `url("${imageUrl}")` } : undefined}
      className={`relative ${heightClass} rounded-xl border-2 border-dashed ${borderToneClass} bg-white bg-cover bg-center flex flex-col items-center justify-center overflow-hidden`}
    >
      {!imageUrl ? (
        <label
          className={`px-3 py-1.5 rounded-lg ${buttonToneClass} text-white text-[11px] font-bold cursor-pointer flex items-center gap-1.5 shadow-xs transition`}
        >
          <Upload className="w-3.5 h-3.5" />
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
      ) : (
        <button
          type="button"
          onClick={onClear}
          aria-label="移除已上傳照片"
          className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/75 text-white hover:bg-red-600 transition"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export function ReportModal({
  currentPartner,
  editingCase,
  onSubmitCase,
  onNotify,
  onClose
}: ReportModalProps) {
  const isEditMode = Boolean(editingCase);
  const [submitTab, setSubmitTab] = useState<EvidenceTab>('pm25_hcho');
  const [form, setForm] = useState<ReportFormState>(() =>
    editingCase ? caseToFormState(editingCase) : createInitialFormState()
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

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

  const handleAutoLocate = async () => {
    if (isLocating) return;
    setIsLocating(true);
    try {
      const resolved = await detectCurrentTaiwanLocation();
      setForm((prev) => ({
        ...prev,
        city: resolved.city || prev.city,
        district: resolved.district || prev.district
      }));
      onNotify(
        `📍 已定位並填入：${resolved.city}${
          resolved.district ? `・${resolved.district}` : ''
        }`
      );
    } catch (error) {
      onNotify(error instanceof Error ? error.message : '定位失敗，請手動輸入');
    } finally {
      setIsLocating(false);
    }
  };

  const handleImageUpload = async (
    file: File,
    onSuccess: (compressedDataUrl: string) => void
  ) => {
    try {
      const [dataUrl, exifInfo] = await Promise.all([
        readAndCompressImage(file),
        extractPhotoMetadata(file)
      ]);
      onSuccess(dataUrl);

      if (exifInfo.testDate || exifInfo.location) {
        const notices: string[] = [];
        setForm((prev) => {
          const next = { ...prev };
          if (exifInfo.testDate) {
            next.testDate = exifInfo.testDate;
          }
          if (exifInfo.location && !prev.district.trim()) {
            next.city = exifInfo.location.city;
            next.district = exifInfo.location.district;
          }
          return next;
        });

        if (exifInfo.testDate) {
          notices.push(`拍攝日 ${exifInfo.testDate}`);
        }
        if (exifInfo.location && !form.district.trim()) {
          notices.push(
            `地點 ${exifInfo.location.city}${
              exifInfo.location.district
                ? `・${exifInfo.location.district}`
                : ''
            }`
          );
        }
        if (notices.length > 0) {
          onNotify(`📷 已從照片資訊自動帶入：${notices.join('、')}`);
        }
      }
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
      const payload = buildCaseFromForm(
        form,
        currentPartner,
        editingCase?.id
      );
      await onSubmitCase(payload);
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : '發布失敗，請稍後再試'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAmwayOnly = form.scenario === 'amway_only';

  const handleSelectScenario = (scenario: ReportFormState['scenario']) => {
    setForm((prev) => {
      if (scenario === 'amway_only') {
        return {
          ...prev,
          scenario,
          brandAlias: '安麗逸新 SKY（單機前後實測）',
          flags: { ...prev.flags, filterIsNew: false }
        };
      }
      return {
        ...prev,
        scenario,
        brandAlias:
          prev.brandAlias === '安麗逸新 SKY（單機前後實測）'
            ? ''
            : prev.brandAlias
      };
    });
  };

  const visibleRoles: StageRole[] =
    form.scenario === 'three_stage'
      ? ['baseline', 'competitor_or_before', 'amway_after']
      : ['competitor_or_before', 'amway_after'];

  const stageConfig: Record<
    StageRole,
    {
      title: string;
      cardClass: string;
      titleClass: string;
      borderTone: string;
      btnTone: string;
      inputBorder: string;
      inputText: string;
      uploadLabelPm25: string;
      uploadLabelPm03: string;
      pm25Placeholder: string;
      hchoPlaceholder: string;
      pm03Placeholder: string;
    }
  > = {
    baseline: {
      title: '① 無空清過濾前（室內基準）',
      cardClass: 'border-slate-300 bg-slate-50',
      titleClass: 'text-slate-700',
      borderTone: 'border-slate-300',
      btnTone: 'bg-slate-800 hover:bg-slate-900',
      inputBorder: 'border-slate-300',
      inputText: 'text-slate-800',
      uploadLabelPm25: '上傳儀器照',
      uploadLabelPm03: '上傳計數器照',
      pm25Placeholder: '例：82',
      hchoPlaceholder: '例：0.48',
      pm03Placeholder: '例：16500'
    },
    competitor_or_before: {
      title:
        form.scenario === 'three_stage'
          ? '② 他牌空清過濾後'
          : form.scenario === 'amway_only'
          ? '① 逸新過濾前'
          : '① 他牌空清出風口',
      cardClass: 'border-red-200 bg-red-50/40',
      titleClass: 'text-red-700',
      borderTone: 'border-red-300',
      btnTone: 'bg-red-600 hover:bg-red-700',
      inputBorder: 'border-red-200',
      inputText: 'text-red-600',
      uploadLabelPm25: '上傳儀器照',
      uploadLabelPm03: '上傳計數器照',
      pm25Placeholder: '例：112',
      hchoPlaceholder: '例：1.35',
      pm03Placeholder: '例：19234'
    },
    amway_after: {
      title:
        form.scenario === 'three_stage'
          ? '③ 安麗逸新過濾後'
          : '② 安麗逸新過濾後',
      cardClass: 'border-emerald-300 bg-emerald-50/40',
      titleClass: 'text-emerald-700',
      borderTone: 'border-emerald-300',
      btnTone: 'bg-emerald-600 hover:bg-emerald-700',
      inputBorder: 'border-emerald-200',
      inputText: 'text-emerald-600',
      uploadLabelPm25: '上傳達標照',
      uploadLabelPm03: '上傳歸零照',
      pm25Placeholder: '例：1',
      hchoPlaceholder: '例：0.01',
      pm03Placeholder: '例：0'
    }
  };

  const gridColsClass =
    form.scenario === 'three_stage'
      ? 'grid-cols-1 md:grid-cols-3'
      : 'grid-cols-1 md:grid-cols-2';

  const inputBaseClass =
    'w-full h-[38px] border border-slate-300 bg-white rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800';

  return (
    <div className="fixed inset-0 z-[85] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <PlusCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-sm font-black truncate">
              {isEditMode ? '編輯實測紀錄' : '夥伴現場實測回報'}
              {currentPartner
                ? `（${currentPartner.name}・${currentPartner.partnerId}）`
                : ''}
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
          className="flex-1 min-h-0 flex flex-col text-xs"
        >
          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {/* 第一步：情境與基本資料 */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-black text-slate-900 text-xs flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-sky-600" />
                <span>第一步：選擇實測情境與機器資訊</span>
              </div>

              <button
                type="button"
                onClick={handleAutoLocate}
                disabled={isLocating}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-extrabold disabled:opacity-60 transition"
              >
                <LocateFixed
                  className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`}
                />
                <span>{isLocating ? '定位中...' : '目前定位自動填寫'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {SCENARIO_OPTIONS.map((sc) => (
                <button
                  type="button"
                  key={sc.id}
                  onClick={() => handleSelectScenario(sc.id)}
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
                <div className="relative flex items-center">
                  <select
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full h-[38px] appearance-none border border-slate-300 bg-white rounded-xl pl-3 pr-8 py-1.5 text-xs font-bold text-slate-800"
                  >
                    {CITY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 pointer-events-none" />
                </div>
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
                  className={inputBaseClass}
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  {isAmwayOnly ? '機型狀態 / 使用天數' : '濾網使用時間'}
                </label>
                <input
                  type="text"
                  required={!isAmwayOnly}
                  value={form.filterAge}
                  onChange={(e) =>
                    setForm({ ...form, filterAge: e.target.value })
                  }
                  placeholder={
                    isAmwayOnly ? '例：新機進駐滿 30 天' : '例：使用約 6 個月'
                  }
                  className={inputBaseClass}
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  實測日期
                </label>
                <input
                  type="date"
                  required
                  value={form.testDate}
                  onChange={(e) =>
                    setForm({ ...form, testDate: e.target.value })
                  }
                  className={inputBaseClass}
                />
              </div>
            </div>

            {!isAmwayOnly ? (
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-600">
                  他牌機型與品牌代稱
                </label>
                <input
                  type="text"
                  required
                  value={form.brandAlias}
                  onChange={(e) =>
                    setForm({ ...form, brandAlias: e.target.value })
                  }
                  placeholder="例：日系 P 牌（nanoe 除濕清淨款）或點下方快選"
                  className={inputBaseClass}
                />
                <div className="flex flex-wrap gap-1.5">
                  {PURIFIER_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setForm({ ...form, brandAlias: preset })}
                      className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold transition ${
                        form.brandAlias === preset
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-800 font-bold flex items-center justify-between gap-2">
                <span>實測機型：安麗逸新 SKY（單機過濾前後實測）</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-600 text-white font-black shrink-0">
                  無他牌對照
                </span>
              </div>
            )}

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
                placeholder={
                  isAmwayOnly
                    ? '例：養貓家庭異味淨化、密閉臥室實測'
                    : '例：出風口有潮濕霉味、新裝潢木作刺鼻味'
                }
                className={inputBaseClass}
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
                <span>
                  {isAmwayOnly
                    ? '🤢 室內原本有異味/霉味'
                    : '🤢 出風口有酸味/霉味'}
                </span>
              </label>
              {!isAmwayOnly && (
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
              )}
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
                  第二步：上傳實拍圖與讀數（若照片含 EXIF 將自動帶入拍攝日期與地點）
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
                        borderToneClass={cfg.borderTone}
                        buttonToneClass={cfg.btnTone}
                        onUploadFile={(file) =>
                          handleImageUpload(file, (url) =>
                            updateStageField(role, 'pm25Img', url)
                          )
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
                            placeholder={cfg.pm25Placeholder}
                            onChange={(e) =>
                              updateStageField(role, 'pm25', e.target.value)
                            }
                            className={`w-full h-[36px] border ${cfg.inputBorder} rounded-lg px-2 py-1 font-black ${cfg.inputText} bg-white`}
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
                            placeholder={cfg.hchoPlaceholder}
                            onChange={(e) =>
                              updateStageField(
                                role,
                                'formaldehyde',
                                e.target.value
                              )
                            }
                            className={`w-full h-[36px] border ${cfg.inputBorder} rounded-lg px-2 py-1 font-black ${cfg.inputText} bg-white`}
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
                        borderToneClass={cfg.borderTone}
                        buttonToneClass={cfg.btnTone}
                        heightClass="h-32"
                        onUploadFile={(file) =>
                          handleImageUpload(file, (url) =>
                            updateStageField(role, 'pm03Img', url)
                          )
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
                          placeholder={cfg.pm03Placeholder}
                          onChange={(e) =>
                            updateStageField(role, 'pm03', e.target.value)
                          }
                          className={`w-full h-[36px] border ${cfg.inputBorder} rounded-lg px-2 py-1 font-black ${cfg.inputText} bg-white`}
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
                    borderToneClass="border-slate-300"
                    buttonToneClass="bg-slate-800 hover:bg-slate-900"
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
                    borderToneClass="border-emerald-300"
                    buttonToneClass="bg-emerald-600 hover:bg-emerald-700"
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

          </div>

          <div className="shrink-0 px-4 py-3 border-t border-slate-100 bg-white flex gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 min-h-[42px] bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black text-xs py-2.5 rounded-xl shadow-sm"
            >
              {isSubmitting
                ? isEditMode
                  ? '儲存更新中...'
                  : '上傳與發布中...'
                : isEditMode
                ? '儲存修改並更新'
                : '立即發布至實測資料庫'}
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
