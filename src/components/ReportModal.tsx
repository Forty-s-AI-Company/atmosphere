import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  ChevronDown,
  Clock,
  FileText,
  Home,
  Loader2,
  LocateFixed,
  Move,
  PlusCircle,
  ScanText,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
  ZoomIn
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
  GalleryCategory,
  ImageGalleryTarget,
  ReportFormState,
  StageFormInput,
  StageRole
} from '../types/case';
import {
  buildCaseFromForm,
  buildFormGallerySlides,
  caseToFormState,
  formatElapsedDuration
} from '../utils/caseHelpers';
import { readAndCompressImage } from '../utils/imageUpload';
import { autoBlurFacesOnImageDataUrl } from '../utils/imagePrivacyBlur';
import {
  recognizeInstrumentMetrics,
  type OcrScanTarget
} from '../utils/instrumentOcr';
import {
  detectCurrentTaiwanLocation,
  extractPhotoMetadata
} from '../utils/locationHelpers';
import { blurActiveElement } from '../utils/domHelpers';
import { ImageBlurModal } from './ImageBlurModal';
import { ImageCropModal } from './ImageCropModal';
import { NoteEditorModal } from './NoteEditorModal';

interface ReportModalProps {
  currentPartner: PartnerProfile | null;
  editingCase?: AirPurifierCase | null;
  onSubmitCase: (saved: AirPurifierCase) => Promise<void>;
  onZoomImage: (target: ImageGalleryTarget) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

const ELAPSED_TEXT_PRESETS = [
  '經過 10 分鐘',
  '經過 20 分鐘',
  '經過 30 分鐘',
  '經過 40 分鐘',
  '1 小時後',
  '3 天後',
  '1 週後'
] as const;

const getTodayYmd = (): string => new Date().toISOString().split('T')[0];

const createEmptyStageInput = (): StageFormInput => ({
  pm25: '',
  formaldehyde: '',
  pm25Img: '',
  pm25ImgPos: '50% 50%',
  pm03: '',
  pm03Img: '',
  pm03ImgPos: '50% 50%',
  measuredAt: ''
});

const createInitialFormState = (): ReportFormState => ({
  scenario: 'competitor_vs_amway',
  amwayModel: 'SKY',
  city: '台中市',
  district: '',
  brandAlias: '',
  filterAge: '',
  testDate: getTodayYmd(),
  elapsedMode: 'text',
  elapsedText: '',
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
    afterImg: '',
    beforePosition: '50% 50%',
    afterPosition: '50% 50%'
  },
  environmentPhotos: []
});

interface ImageUploadSlotProps {
  imageUrl: string;
  imagePosition: string;
  uploadLabel: string;
  previewTitle: string;
  borderToneClass: string;
  buttonToneClass: string;
  heightClass?: string;
  detectedBadge?: string | null;
  isScanningOcr?: boolean;
  onScanOcr?: () => void;
  onUploadFile: (file: File) => void;
  onZoom: () => void;
  onOpenBlur: () => void;
  onOpenCrop: () => void;
  onClear: () => void;
}

function ImageUploadSlot({
  imageUrl,
  imagePosition,
  uploadLabel,
  borderToneClass,
  buttonToneClass,
  heightClass = 'h-40 sm:h-44',
  detectedBadge = null,
  isScanningOcr = false,
  onScanOcr,
  onUploadFile,
  onZoom,
  onOpenBlur,
  onOpenCrop,
  onClear
}: ImageUploadSlotProps) {
  return (
    <div
      style={
        imageUrl
          ? {
              backgroundImage: `url("${imageUrl}")`,
              backgroundPosition: imagePosition || '50% 50%'
            }
          : undefined
      }
      className={`relative ${heightClass} rounded-xl border-2 border-dashed ${borderToneClass} bg-white bg-cover flex flex-col items-center justify-center overflow-hidden`}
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
        <>
          {onScanOcr && (
            <button
              type="button"
              disabled={isScanningOcr}
              onClick={onScanOcr}
              aria-label="辨識螢幕數字"
              title="使用本機免費 OCR 辨識螢幕數字"
              className="absolute bottom-2 left-2 px-2.5 py-1 rounded-lg bg-slate-900/85 hover:bg-emerald-700 disabled:opacity-75 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs transition"
            >
              {isScanningOcr ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <ScanText className="w-3 h-3 text-emerald-300" />
              )}
              <span>{isScanningOcr ? 'OCR 辨識中...' : '辨識數字'}</span>
            </button>
          )}
          {detectedBadge && (
            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-emerald-950/85 text-emerald-200 border border-emerald-400/30 text-[10px] font-black shadow-xs">
              {detectedBadge}
            </span>
          )}
          <div className="absolute top-2 right-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={onZoom}
              aria-label="放大檢視全圖"
              title="放大看全圖"
              className="p-2 rounded-lg bg-black/75 text-white hover:bg-sky-600 transition"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenBlur}
              aria-label="隱私模糊編輯"
              title="隱私模糊（自動偵測人臉人體＋手動塗抹）"
              className="p-2 rounded-lg bg-black/75 text-white hover:bg-emerald-600 transition"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
            </button>
            <button
              type="button"
              onClick={onOpenCrop}
              aria-label="調整圖片裁切位置"
              title="調整裁切位置"
              className="p-2 rounded-lg bg-black/75 text-white hover:bg-amber-600 transition"
            >
              <Move className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClear}
              aria-label="移除已上傳照片"
              title="移除照片"
              className="p-2 rounded-lg bg-black/75 text-white hover:bg-red-600 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

interface CropTarget {
  imageUrl: string;
  position: string;
  onApply: (nextPos: string) => void;
}

interface BlurTarget {
  imageUrl: string;
  onApply: (blurredDataUrl: string) => void;
}

export function ReportModal({
  currentPartner,
  editingCase,
  onSubmitCase,
  onZoomImage,
  onNotify,
  onClose
}: ReportModalProps) {
  const isEditMode = Boolean(editingCase);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [submitTab, setSubmitTab] = useState<EvidenceTab>('pm25_hcho');
  const [form, setForm] = useState<ReportFormState>(() =>
    editingCase ? caseToFormState(editingCase) : createInitialFormState()
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [ocrScanningKey, setOcrScanningKey] = useState<string | null>(null);
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [cropTarget, setCropTarget] = useState<CropTarget | null>(null);
  const [blurTarget, setBlurTarget] = useState<BlurTarget | null>(null);
  const [autoBlurFaceOnUpload, setAutoBlurFaceOnUpload] = useState(true);

  useEffect(() => {
    return () => {
      blurActiveElement();
    };
  }, []);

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

  const runOcrFill = async (
    source: File | string,
    role: StageRole,
    target: OcrScanTarget,
    options: { forceOverwrite: boolean; notifyOnMiss: boolean }
  ) => {
    const slotKey = `${role}:${target}`;
    setOcrScanningKey(slotKey);
    try {
      const result = await recognizeInstrumentMetrics(source, target);
      const currentStage = form.stages[role];
      const updates: Partial<StageFormInput> = {};
      const filledDescriptions: string[] = [];

      if (target === 'pm25_hcho') {
        if (
          result.pm25 !== undefined &&
          (options.forceOverwrite || !currentStage.pm25.trim())
        ) {
          updates.pm25 = result.pm25;
          filledDescriptions.push(`PM2.5 ${result.pm25}`);
        }
        if (
          result.formaldehyde !== undefined &&
          (options.forceOverwrite || !currentStage.formaldehyde.trim())
        ) {
          updates.formaldehyde = result.formaldehyde;
          filledDescriptions.push(`甲醛 ${result.formaldehyde}`);
        }
      } else if (
        result.pm03 !== undefined &&
        (options.forceOverwrite || !currentStage.pm03.trim())
      ) {
        updates.pm03 = result.pm03;
        filledDescriptions.push(`PM0.3 ${result.pm03}`);
      }

      if (filledDescriptions.length > 0) {
        setForm((prev) => {
          const prevStage = prev.stages[role];
          const nextStage: StageFormInput = { ...prevStage };
          if (
            updates.pm25 !== undefined &&
            (options.forceOverwrite || !prevStage.pm25.trim())
          ) {
            nextStage.pm25 = updates.pm25;
          }
          if (
            updates.formaldehyde !== undefined &&
            (options.forceOverwrite || !prevStage.formaldehyde.trim())
          ) {
            nextStage.formaldehyde = updates.formaldehyde;
          }
          if (
            updates.pm03 !== undefined &&
            (options.forceOverwrite || !prevStage.pm03.trim())
          ) {
            nextStage.pm03 = updates.pm03;
          }
          return {
            ...prev,
            stages: {
              ...prev.stages,
              [role]: nextStage
            }
          };
        });
        onNotify(
          `🔍 本機 OCR 已自動試填：${filledDescriptions.join('、')}（送出前請核對微調）`
        );
      } else if (options.notifyOnMiss) {
        onNotify('ℹ️ 未能在圖片中辨識出清晰數字，請直接手動填寫');
      }
    } catch {
      if (options.notifyOnMiss) {
        onNotify('⚠️ 本機 OCR 暫時無法載入或解析圖片，請直接手動填寫');
      }
    } finally {
      setOcrScanningKey((prev) => (prev === slotKey ? null : prev));
    }
  };

  const handleImageUpload = async (
    file: File,
    onSuccess: (compressedDataUrl: string) => void,
    stageRole?: StageRole,
    ocrTarget?: OcrScanTarget
  ) => {
    try {
      const [dataUrl, exifInfo] = await Promise.all([
        readAndCompressImage(file),
        extractPhotoMetadata(file)
      ]);
      onSuccess(dataUrl);

      if (exifInfo.testDate || exifInfo.location || exifInfo.measuredAt) {
        const notices: string[] = [];
        setForm((prev) => {
          const next: ReportFormState = {
            ...prev,
            stages: { ...prev.stages }
          };

          if (exifInfo.testDate) {
            next.testDate = exifInfo.testDate;
          }

          if (stageRole && exifInfo.measuredAt && !prev.stages[stageRole].measuredAt) {
            next.stages[stageRole] = {
              ...prev.stages[stageRole],
              measuredAt: exifInfo.measuredAt
            };
            // 若前後兩階段都有拍攝時間，自動切到精準計算模式
            const otherRole: StageRole =
              stageRole === 'amway_after'
                ? 'competitor_or_before'
                : 'amway_after';
            if (prev.stages[otherRole].measuredAt && !prev.elapsedText.trim()) {
              next.elapsedMode = 'exact';
            }
          }

          if (exifInfo.location && !prev.district.trim()) {
            next.city = exifInfo.location.city;
            next.district = exifInfo.location.district;
          }

          return next;
        });

        if (exifInfo.measuredAt) {
          notices.push(`拍攝時間 ${exifInfo.measuredAt.replace('T', ' ')}`);
        } else if (exifInfo.testDate) {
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

      if (stageRole && ocrTarget) {
        void runOcrFill(file, stageRole, ocrTarget, {
          forceOverwrite: false,
          notifyOnMiss: false
        });
      }

      if (autoBlurFaceOnUpload) {
        void autoBlurFacesOnImageDataUrl(dataUrl)
          .then((blurred) => {
            if (blurred) {
              onSuccess(blurred.dataUrl);
              onNotify(`🛡️ 已自動模糊照片中的 ${blurred.faceCount} 張人臉`);
            }
          })
          .catch(() => {});
      }
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : '圖片處理失敗，請重新選擇'
      );
    }
  };

  const handleAddEnvironmentFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    try {
      const processed = await Promise.all(
        files.map(async (file, idx) => {
          const [dataUrl, exifInfo] = await Promise.all([
            readAndCompressImage(file),
            extractPhotoMetadata(file)
          ]);
          return {
            photo: {
              id: `env-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
              img: dataUrl,
              position: '50% 50%',
              caption: ''
            },
            exifInfo
          };
        })
      );

      setForm((prev) => {
        let nextCity = prev.city;
        let nextDistrict = prev.district;
        let nextTestDate = prev.testDate;

        for (const { exifInfo } of processed) {
          if (exifInfo.testDate && !nextTestDate) {
            nextTestDate = exifInfo.testDate;
          }
          if (exifInfo.location && !nextDistrict.trim()) {
            nextCity = exifInfo.location.city;
            nextDistrict = exifInfo.location.district;
          }
        }

        return {
          ...prev,
          city: nextCity,
          district: nextDistrict,
          testDate: nextTestDate,
          environmentPhotos: [
            ...prev.environmentPhotos,
            ...processed.map((p) => p.photo)
          ]
        };
      });

      onNotify(`🏠 已加入 ${processed.length} 張空間環境照`);

      if (autoBlurFaceOnUpload) {
        void Promise.all(
          processed.map(async ({ photo }) => {
            const blurred = await autoBlurFacesOnImageDataUrl(photo.img).catch(
              () => null
            );
            return blurred
              ? { id: photo.id, img: blurred.dataUrl, faceCount: blurred.faceCount }
              : null;
          })
        ).then((results) => {
          const updatedMap = new Map<string, string>();
          let totalFaces = 0;
          for (const item of results) {
            if (item) {
              updatedMap.set(item.id, item.img);
              totalFaces += item.faceCount;
            }
          }
          if (updatedMap.size > 0) {
            setForm((prev) => ({
              ...prev,
              environmentPhotos: prev.environmentPhotos.map((p) => {
                const nextImg = updatedMap.get(p.id);
                return nextImg ? { ...p, img: nextImg } : p;
              })
            }));
            onNotify(`🛡️ 已自動模糊環境照中的 ${totalFaces} 張人臉`);
          }
        });
      }
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : '空間照片處理失敗，請重新選擇'
      );
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    blurActiveElement();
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

  const openFormZoom = (url: string, category: GalleryCategory) => {
    onZoomImage({
      slides: buildFormGallerySlides(form),
      initialUrl: url,
      initialCategory: category,
      title: isAmwayOnly
        ? `逸新 ${form.amwayModel}`
        : form.brandAlias.trim() || '實測照片預覽'
    });
  };

  const handleSelectScenario = (scenario: ReportFormState['scenario']) => {
    setForm((prev) => {
      const crossedAmwayBoundary =
        prev.scenario !== scenario &&
        (scenario === 'amway_only' || prev.scenario === 'amway_only');
      if (scenario === 'amway_only') {
        return {
          ...prev,
          scenario,
          brandAlias: `逸新 ${prev.amwayModel}（單機前後實測）`,
          filterAge: crossedAmwayBoundary ? '' : prev.filterAge,
          flags: { ...prev.flags, filterIsNew: false }
        };
      }
      return {
        ...prev,
        scenario,
        brandAlias: /^(?:安麗)?逸新 (SKY|MINI)（單機前後實測）$/.test(
          prev.brandAlias
        )
          ? ''
          : prev.brandAlias,
        filterAge: crossedAmwayBoundary ? '' : prev.filterAge
      };
    });
  };

  const calculatedElapsed = formatElapsedDuration(
    form.stages.competitor_or_before.measuredAt,
    form.stages.amway_after.measuredAt
  );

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
          ? `③ 逸新 ${form.amwayModel} 過濾後`
          : `② 逸新 ${form.amwayModel} 過濾後`,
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

  const wizardSteps: Array<{ step: 1 | 2 | 3; label: string }> = [
    { step: 1, label: '1. 選擇情境' },
    { step: 2, label: '2. 上傳圖片' },
    { step: 3, label: '3. 補齊資料' }
  ];

  const getPm25DetectedBadge = (stageInput: StageFormInput): string | null => {
    const parts: string[] = [];
    if (stageInput.pm25.trim()) parts.push(`PM2.5 ${stageInput.pm25.trim()}`);
    if (stageInput.formaldehyde.trim()) {
      parts.push(`甲醛 ${stageInput.formaldehyde.trim()}`);
    }
    return parts.length > 0 ? parts.join('・') : null;
  };

  const getPm03DetectedBadge = (stageInput: StageFormInput): string | null =>
    stageInput.pm03.trim() ? `${stageInput.pm03.trim()} 顆` : null;

  return (
    <>
      <div className="fixed inset-0 z-[85] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92dvh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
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
              aria-label="關閉實測表單"
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 步驟導覽列 */}
          <div className="shrink-0 bg-slate-50 border-b border-slate-200 px-3 sm:px-4 py-2 flex items-center gap-1.5">
            {wizardSteps.map(({ step, label }) => {
              const isActive = wizardStep === step;
              const isDone = wizardStep > step;
              return (
                <button
                  key={step}
                  type="button"
                  onClick={() => setWizardStep(step)}
                  className={`flex-1 min-h-[34px] px-2 py-1 rounded-xl text-[11px] sm:text-xs font-black whitespace-nowrap transition ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : isDone
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                        : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <form
            autoComplete="off"
            onSubmit={handleSubmit}
            className="flex-1 min-h-0 flex flex-col text-xs"
          >
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
              {/* 第一步：只有三個實測情境選項 */}
              {wizardStep === 1 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 font-black text-slate-900 text-sm">
                    <Sparkles className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>第一步：請選擇本次實測情境</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    請先選擇符合現場的對比方式，接著即可直接上傳儀器照片。
                  </p>

                  <div className="grid grid-cols-1 gap-2.5">
                    {SCENARIO_OPTIONS.map((sc) => {
                      const active = form.scenario === sc.id;
                      return (
                        <button
                          type="button"
                          key={sc.id}
                          onClick={() => handleSelectScenario(sc.id)}
                          className={`p-4 rounded-2xl border-2 text-left transition ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                              : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-sm">{sc.title}</span>
                            {active && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black shrink-0">
                                已選擇
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-xs mt-1 ${
                              active ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {sc.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 第二步：直接上傳圖片、調整裁切 position 與放大鏡看全圖 */}
              {wizardStep === 2 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-black text-slate-900 text-xs flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        第二步：上傳實測圖片（可調整裁切、隱私模糊與放大看全圖）
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setAutoBlurFaceOnUpload((prev) => !prev)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-black border flex items-center gap-1 transition ${
                        autoBlurFaceOnUpload
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>
                        上傳自動模糊人臉：{autoBlurFaceOnUpload ? '開啟' : '關閉'}
                      </span>
                    </button>
                  </div>

                  <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto">
                    {[
                      { id: 'pm25_hcho' as const, label: '1. PM2.5 & 甲醛照' },
                      { id: 'pm03' as const, label: '2. PM0.3 粒子照' },
                      { id: 'filter' as const, label: '3. 逸新濾網對比照' },
                      {
                        id: 'environment' as const,
                        label: `4. 空間環境照${
                          form.environmentPhotos.length > 0
                            ? ` (${form.environmentPhotos.length})`
                            : ''
                        }`
                      }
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
                            className={`rounded-2xl border p-3 space-y-2 ${cfg.cardClass}`}
                          >
                            <div className={`font-black ${cfg.titleClass}`}>
                              {cfg.title}
                            </div>
                            <ImageUploadSlot
                              imageUrl={stageInput.pm25Img}
                              imagePosition={stageInput.pm25ImgPos}
                              uploadLabel={cfg.uploadLabelPm25}
                              previewTitle={`${cfg.title} — PM2.5 & 甲醛`}
                              borderToneClass={cfg.borderTone}
                              buttonToneClass={cfg.btnTone}
                              detectedBadge={getPm25DetectedBadge(stageInput)}
                              isScanningOcr={
                                ocrScanningKey === `${role}:pm25_hcho`
                              }
                              onScanOcr={() =>
                                void runOcrFill(
                                  stageInput.pm25Img,
                                  role,
                                  'pm25_hcho',
                                  {
                                    forceOverwrite: true,
                                    notifyOnMiss: true
                                  }
                                )
                              }
                              onUploadFile={(file) =>
                                handleImageUpload(
                                  file,
                                  (url) =>
                                    updateStageField(role, 'pm25Img', url),
                                  role,
                                  'pm25_hcho'
                                )
                              }
                              onZoom={() =>
                                openFormZoom(stageInput.pm25Img, 'pm25_hcho')
                              }
                              onOpenBlur={() =>
                                setBlurTarget({
                                  imageUrl: stageInput.pm25Img,
                                  onApply: (blurredUrl) =>
                                    updateStageField(role, 'pm25Img', blurredUrl)
                                })
                              }
                              onOpenCrop={() =>
                                setCropTarget({
                                  imageUrl: stageInput.pm25Img,
                                  position: stageInput.pm25ImgPos,
                                  onApply: (pos) =>
                                    updateStageField(role, 'pm25ImgPos', pos)
                                })
                              }
                              onClear={() =>
                                updateStageField(role, 'pm25Img', '')
                              }
                            />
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
                            className={`rounded-2xl border p-3 space-y-2 ${cfg.cardClass}`}
                          >
                            <div className={`font-black ${cfg.titleClass}`}>
                              {cfg.title} PM0.3
                            </div>
                            <ImageUploadSlot
                              imageUrl={stageInput.pm03Img}
                              imagePosition={stageInput.pm03ImgPos}
                              uploadLabel={cfg.uploadLabelPm03}
                              previewTitle={`${cfg.title} — PM0.3`}
                              borderToneClass={cfg.borderTone}
                              buttonToneClass={cfg.btnTone}
                              detectedBadge={getPm03DetectedBadge(stageInput)}
                              isScanningOcr={ocrScanningKey === `${role}:pm03`}
                              onScanOcr={() =>
                                void runOcrFill(
                                  stageInput.pm03Img,
                                  role,
                                  'pm03',
                                  {
                                    forceOverwrite: true,
                                    notifyOnMiss: true
                                  }
                                )
                              }
                              onUploadFile={(file) =>
                                handleImageUpload(
                                  file,
                                  (url) =>
                                    updateStageField(role, 'pm03Img', url),
                                  role,
                                  'pm03'
                                )
                              }
                              onZoom={() =>
                                openFormZoom(stageInput.pm03Img, 'pm03')
                              }
                              onOpenBlur={() =>
                                setBlurTarget({
                                  imageUrl: stageInput.pm03Img,
                                  onApply: (blurredUrl) =>
                                    updateStageField(role, 'pm03Img', blurredUrl)
                                })
                              }
                              onOpenCrop={() =>
                                setCropTarget({
                                  imageUrl: stageInput.pm03Img,
                                  position: stageInput.pm03ImgPos,
                                  onApply: (pos) =>
                                    updateStageField(role, 'pm03ImgPos', pos)
                                })
                              }
                              onClear={() =>
                                updateStageField(role, 'pm03Img', '')
                              }
                            />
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
                          imagePosition={form.filterComparison.beforePosition}
                          uploadLabel="上傳使用前濾網照"
                          previewTitle="濾網使用前（衛生紙遮蔽）"
                          borderToneClass="border-slate-300"
                          buttonToneClass="bg-slate-800 hover:bg-slate-900"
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
                          onZoom={() =>
                            openFormZoom(
                              form.filterComparison.beforeImg,
                              'filter'
                            )
                          }
                          onOpenBlur={() =>
                            setBlurTarget({
                              imageUrl: form.filterComparison.beforeImg,
                              onApply: (blurredUrl) =>
                                setForm((prev) => ({
                                  ...prev,
                                  filterComparison: {
                                    ...prev.filterComparison,
                                    beforeImg: blurredUrl
                                  }
                                }))
                            })
                          }
                          onOpenCrop={() =>
                            setCropTarget({
                              imageUrl: form.filterComparison.beforeImg,
                              position: form.filterComparison.beforePosition,
                              onApply: (pos) =>
                                setForm((prev) => ({
                                  ...prev,
                                  filterComparison: {
                                    ...prev.filterComparison,
                                    beforePosition: pos
                                  }
                                }))
                            })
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
                          imagePosition={form.filterComparison.afterPosition}
                          uploadLabel="上傳撕下衛生紙對比照"
                          previewTitle="濾網使用後（撕下衛生紙對比）"
                          borderToneClass="border-emerald-300"
                          buttonToneClass="bg-emerald-600 hover:bg-emerald-700"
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
                          onZoom={() =>
                            openFormZoom(
                              form.filterComparison.afterImg,
                              'filter'
                            )
                          }
                          onOpenBlur={() =>
                            setBlurTarget({
                              imageUrl: form.filterComparison.afterImg,
                              onApply: (blurredUrl) =>
                                setForm((prev) => ({
                                  ...prev,
                                  filterComparison: {
                                    ...prev.filterComparison,
                                    afterImg: blurredUrl
                                  }
                                }))
                            })
                          }
                          onOpenCrop={() =>
                            setCropTarget({
                              imageUrl: form.filterComparison.afterImg,
                              position: form.filterComparison.afterPosition,
                              onApply: (pos) =>
                                setForm((prev) => ({
                                  ...prev,
                                  filterComparison: {
                                    ...prev.filterComparison,
                                    afterPosition: pos
                                  }
                                }))
                            })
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

                  {submitTab === 'environment' && (
                    <div className="space-y-3">
                      <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900 font-bold flex items-start gap-2">
                        <Home className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          若客戶僅近拍檢測儀螢幕，可在此上傳單純的室內空間或清淨機擺放環境照（可多張上傳、調整裁切與補充空間說明）。
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {form.environmentPhotos.map((envPhoto, idx) => (
                          <div
                            key={envPhoto.id}
                            className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-black text-slate-800">
                                空間環境照 #{idx + 1}
                              </span>
                            </div>
                            <ImageUploadSlot
                              imageUrl={envPhoto.img}
                              imagePosition={envPhoto.position}
                              uploadLabel="更換空間照片"
                              previewTitle={
                                envPhoto.caption.trim() ||
                                `空間環境照 #${idx + 1}`
                              }
                              borderToneClass="border-slate-300"
                              buttonToneClass="bg-slate-800 hover:bg-slate-900"
                              onUploadFile={(file) =>
                                handleImageUpload(file, (url) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    environmentPhotos:
                                      prev.environmentPhotos.map((item) =>
                                        item.id === envPhoto.id
                                          ? { ...item, img: url }
                                          : item
                                      )
                                  }))
                                )
                              }
                              onZoom={() =>
                                openFormZoom(envPhoto.img, 'environment')
                              }
                              onOpenBlur={() =>
                                setBlurTarget({
                                  imageUrl: envPhoto.img,
                                  onApply: (blurredUrl) =>
                                    setForm((prev) => ({
                                      ...prev,
                                      environmentPhotos:
                                        prev.environmentPhotos.map((item) =>
                                          item.id === envPhoto.id
                                            ? { ...item, img: blurredUrl }
                                            : item
                                        )
                                    }))
                                })
                              }
                              onOpenCrop={() =>
                                setCropTarget({
                                  imageUrl: envPhoto.img,
                                  position: envPhoto.position,
                                  onApply: (pos) =>
                                    setForm((prev) => ({
                                      ...prev,
                                      environmentPhotos:
                                        prev.environmentPhotos.map((item) =>
                                          item.id === envPhoto.id
                                            ? { ...item, position: pos }
                                            : item
                                        )
                                    }))
                                })
                              }
                              onClear={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  environmentPhotos:
                                    prev.environmentPhotos.filter(
                                      (item) => item.id !== envPhoto.id
                                    )
                                }))
                              }
                            />
                            <input
                              type="text"
                              value={envPhoto.caption}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  environmentPhotos: prev.environmentPhotos.map(
                                    (item) =>
                                      item.id === envPhoto.id
                                        ? { ...item, caption: e.target.value }
                                        : item
                                  )
                                }))
                              }
                              placeholder="照片說明（選填，例：客廳擺放位置）"
                              className="w-full min-h-[38px] border border-slate-200 rounded-xl px-3 py-1.5 font-bold bg-white"
                            />
                          </div>
                        ))}

                        <label className="min-h-[176px] rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/40 hover:bg-amber-50 p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition text-center">
                          <span className="w-11 h-11 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-xs">
                            <Upload className="w-5 h-5" />
                          </span>
                          <span className="font-black text-slate-900">
                            {form.environmentPhotos.length === 0
                              ? '上傳空間環境照'
                              : '＋ 再新增空間環境照'}
                          </span>
                          <span className="text-[11px] font-bold text-slate-500">
                            可一次選取多張室內空間或擺放照片
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(e) => {
                              void handleAddEnvironmentFiles(e.target.files);
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 第三步：補齊數值、地點機型與實測資料（備註另開彈窗） */}
              {wizardStep === 3 && (
                <div className="space-y-4">
                  {/* 各階段數值核對與填寫（同時顯示 PM0.3 與 PM2.5/甲醛 參考縮圖，沒測可留空） */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-black text-slate-900 text-xs">
                        實測數值補填與核對（只測 PM0.3 時，其餘可留空不填）
                      </span>
                    </div>
                    <div className={`grid gap-3 ${gridColsClass}`}>
                      {visibleRoles.map((role) => {
                        const cfg = stageConfig[role];
                        const stageInput = form.stages[role];
                        return (
                          <div
                            key={role}
                            className={`rounded-2xl border p-3 space-y-2 ${cfg.cardClass}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className={`font-black ${cfg.titleClass}`}>
                                {cfg.title}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {stageInput.pm03Img && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openFormZoom(stageInput.pm03Img, 'pm03')
                                    }
                                    style={{
                                      backgroundImage: `url("${stageInput.pm03Img}")`,
                                      backgroundPosition:
                                        stageInput.pm03ImgPos || '50% 50%'
                                    }}
                                    aria-label={`放大檢視${cfg.title}PM0.3參考圖`}
                                    title="點擊放大檢視 PM0.3 照片"
                                    className="relative w-12 h-8 rounded-lg bg-cover border border-slate-300 overflow-hidden shrink-0 group"
                                  >
                                    <span className="absolute inset-0 bg-slate-950/35 group-hover:bg-slate-950/55 flex items-center justify-center text-white">
                                      <ZoomIn className="w-3.5 h-3.5" />
                                    </span>
                                    <span className="absolute bottom-0 right-0 px-1 bg-slate-950/80 text-[8px] font-black text-sky-300 leading-tight">
                                      0.3
                                    </span>
                                  </button>
                                )}
                                {stageInput.pm25Img && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openFormZoom(
                                        stageInput.pm25Img,
                                        'pm25_hcho'
                                      )
                                    }
                                    style={{
                                      backgroundImage: `url("${stageInput.pm25Img}")`,
                                      backgroundPosition:
                                        stageInput.pm25ImgPos || '50% 50%'
                                    }}
                                    aria-label={`放大檢視${cfg.title}PM2.5參考圖`}
                                    title="點擊放大檢視 PM2.5 & 甲醛照片"
                                    className="relative w-12 h-8 rounded-lg bg-cover border border-slate-300 overflow-hidden shrink-0 group"
                                  >
                                    <span className="absolute inset-0 bg-slate-950/35 group-hover:bg-slate-950/55 flex items-center justify-center text-white">
                                      <ZoomIn className="w-3.5 h-3.5" />
                                    </span>
                                    <span className="absolute bottom-0 right-0 px-1 bg-slate-950/80 text-[8px] font-black text-emerald-300 leading-tight">
                                      2.5
                                    </span>
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-0.5 truncate">
                                  PM0.3 (顆)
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
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-0.5 truncate">
                                  PM2.5 (可留空)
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
                                <label className="block text-[10px] font-bold text-slate-600 mb-0.5 truncate">
                                  甲醛 (可留空)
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
                  </div>

                  {/* 基本資料、機型與時間 */}
                  <div className="bg-slate-50 rounded-2xl border border-slate-200 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black text-slate-900 text-xs">
                        實測地點與基本資料
                      </span>

                      <button
                        type="button"
                        onClick={handleAutoLocate}
                        disabled={isLocating}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-extrabold disabled:opacity-60 transition"
                      >
                        <LocateFixed
                          className={`w-3.5 h-3.5 ${
                            isLocating ? 'animate-spin' : ''
                          }`}
                        />
                        <span>{isLocating ? '定位中...' : '目前定位自動填寫'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">
                          縣市
                        </label>
                        <div className="relative flex items-center">
                          <select
                            value={form.city}
                            onChange={(e) =>
                              setForm({ ...form, city: e.target.value })
                            }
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
                          {isAmwayOnly ? '坪數（選填）' : '濾網使用時間（選填）'}
                        </label>
                        <input
                          type="text"
                          value={form.filterAge}
                          onChange={(e) =>
                            setForm({ ...form, filterAge: e.target.value })
                          }
                          placeholder={
                            isAmwayOnly ? '例：約 12 坪' : '例：使用約 6 個月'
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
                              onClick={() =>
                                setForm({ ...form, brandAlias: preset })
                              }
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
                        <span>
                          實測機型：逸新 {form.amwayModel}（單機過濾前後實測）
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-600 text-white font-black shrink-0">
                          無他牌對照
                        </span>
                      </div>
                    )}

                    {/* 逸新機型選擇（SKY / MINI） */}
                    <div className="rounded-2xl bg-white border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-black text-slate-800">
                          逸新實測機型
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {isAmwayOnly
                            ? '將顯示為案例主要機型名稱'
                            : '標記本次對照測試使用的逸新機型'}
                        </div>
                      </div>
                      <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                        {(['SKY', 'MINI'] as const).map((model) => (
                          <button
                            key={model}
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                amwayModel: model,
                                brandAlias:
                                  prev.scenario === 'amway_only'
                                    ? `逸新 ${model}（單機前後實測）`
                                    : prev.brandAlias
                              }))
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-black transition ${
                              form.amwayModel === model
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            逸新 {model}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 經過時間設定 */}
                    <div className="rounded-2xl bg-white border border-slate-200 p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-black text-slate-800">
                          <Clock className="w-4 h-4 text-emerald-600" />
                          <span>淨化經過時間（換機實測後顯示）</span>
                        </div>

                        <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                          <button
                            type="button"
                            onClick={() =>
                              setForm({ ...form, elapsedMode: 'text' })
                            }
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                              form.elapsedMode === 'text'
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-600'
                            }`}
                          >
                            填寫經過文字
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setForm({ ...form, elapsedMode: 'exact' })
                            }
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                              form.elapsedMode === 'exact'
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-600'
                            }`}
                          >
                            準確時間自動計算
                          </button>
                        </div>
                      </div>

                      {form.elapsedMode === 'text' ? (
                        <div className="space-y-1.5">
                          <input
                            type="text"
                            value={form.elapsedText}
                            onChange={(e) =>
                              setForm({ ...form, elapsedText: e.target.value })
                            }
                            placeholder="例：經過了 10 分鐘、當天 30 分鐘後、1 週後"
                            className={inputBaseClass}
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {ELAPSED_TEXT_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() =>
                                  setForm({ ...form, elapsedText: preset })
                                }
                                className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold transition ${
                                  form.elapsedText === preset
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                {isAmwayOnly
                                  ? '① 過濾前時間'
                                  : '① 實測前 / 他牌時間'}
                              </label>
                              <input
                                type="datetime-local"
                                value={form.stages.competitor_or_before.measuredAt}
                                onChange={(e) =>
                                  updateStageField(
                                    'competitor_or_before',
                                    'measuredAt',
                                    e.target.value
                                  )
                                }
                                className={inputBaseClass}
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-emerald-700 mb-1">
                                ② 逸新 {form.amwayModel} 過濾後時間
                              </label>
                              <input
                                type="datetime-local"
                                value={form.stages.amway_after.measuredAt}
                                onChange={(e) =>
                                  updateStageField(
                                    'amway_after',
                                    'measuredAt',
                                    e.target.value
                                  )
                                }
                                className={inputBaseClass}
                              />
                            </div>
                          </div>
                          <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5">
                            {calculatedElapsed
                              ? `⏱ 自動計算時間差：${calculatedElapsed}`
                              : '💡 填入前後兩階段時間（或上傳含 EXIF 拍攝時間的照片）將自動計算差距'}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 備註：另外開彈窗編輯，維持主頁面精簡 */}
                    <div className="rounded-2xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 font-black text-slate-800">
                          <FileText className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>現場異味與實測備註（選填）</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {form.odorDescription.trim() ||
                            '尚未填寫備註，點擊右側按鈕開啟視窗填寫'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowNoteEditor(true)}
                        aria-label="開啟備註填寫彈窗"
                        className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-black shrink-0 transition"
                      >
                        {form.odorDescription.trim() ? '編輯備註' : '填寫備註'}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.flags.hasOdor}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              flags: {
                                ...form.flags,
                                hasOdor: e.target.checked
                              }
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
                                flags: {
                                  ...form.flags,
                                  filterIsNew: e.target.checked
                                }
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
                </div>
              )}
            </div>

            <div className="shrink-0 px-4 py-3 border-t border-slate-100 bg-white flex gap-2">
              {wizardStep > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setWizardStep((prev) => (prev === 3 ? 2 : 1))
                  }
                  className="min-h-[42px] px-4 py-2.5 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>上一步</span>
                </button>
              )}

              {wizardStep < 3 ? (
                <button
                  type="button"
                  onClick={() =>
                    setWizardStep((prev) => (prev === 1 ? 2 : 3))
                  }
                  className="flex-1 min-h-[42px] bg-slate-900 hover:bg-slate-800 text-white font-black text-xs py-2.5 rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition"
                >
                  <span>
                    {wizardStep === 1
                      ? '下一步：上傳實測圖片'
                      : '下一步：補齊實測資料'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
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
              )}

              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-4 py-2.5 border border-slate-200 rounded-xl font-bold text-slate-600"
              >
                取消
              </button>
            </div>
          </form>
        </div>
      </div>

      {showNoteEditor && (
        <NoteEditorModal
          initialValue={form.odorDescription}
          isAmwayOnly={isAmwayOnly}
          onSave={(nextNote) => {
            setForm((prev) => ({ ...prev, odorDescription: nextNote }));
            setShowNoteEditor(false);
          }}
          onClose={() => setShowNoteEditor(false)}
        />
      )}

      {cropTarget && (
        <ImageCropModal
          imageUrl={cropTarget.imageUrl}
          initialPosition={cropTarget.position}
          onApply={cropTarget.onApply}
          onClose={() => setCropTarget(null)}
        />
      )}

      {blurTarget && (
        <ImageBlurModal
          imageUrl={blurTarget.imageUrl}
          onApply={blurTarget.onApply}
          onClose={() => setBlurTarget(null)}
        />
      )}
    </>
  );
}
