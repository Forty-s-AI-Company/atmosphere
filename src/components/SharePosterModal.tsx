import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Loader2,
  QrCode,
  Share2,
  Sparkles,
  X
} from 'lucide-react';
import type { CaseReporter } from '../types/auth';
import type { AirPurifierCase } from '../types/case';
import {
  generateSharePoster,
  type SharePosterResult
} from '../utils/sharePoster';

interface SharePosterModalProps {
  item: AirPurifierCase;
  contact: CaseReporter | null;
  isContainedInFrame: boolean;
  onNotify: (message: string) => void;
  onClose: () => void;
}

const buildDownloadFilename = (item: AirPurifierCase): string => {
  const loc = `${item.location.city}-${item.location.district}`.replace(
    /[^\w\u4e00-\u9fa5-]/g,
    ''
  );
  return `空氣品質檢測-${loc}-${item.testDate}.png`;
};

const dataUrlToBlobSync = (dataUrl: string): Blob => {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mimeType = mimeMatch?.[1] ?? 'image/png';
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
};

const isMobileOrTabletDevice = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIpadOs =
    navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return /iPhone|iPad|iPod|Android|Mobile|Tablet/i.test(ua) || isIpadOs;
};

export function SharePosterModal({
  item,
  contact,
  isContainedInFrame,
  onNotify,
  onClose
}: SharePosterModalProps) {
  const [poster, setPoster] = useState<SharePosterResult | null>(null);
  const [isGenerating, setIsGenerating] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    setIsGenerating(true);
    setErrorMessage('');

    generateSharePoster(item, contact)
      .then((result) => {
        if (active) {
          setPoster(result);
        }
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : '分享圖片產生失敗'
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsGenerating(false);
        }
      });

    return () => {
      active = false;
    };
  }, [item, contact]);

  const preparedFile = useMemo(() => {
    if (!poster) return null;
    try {
      const blob = dataUrlToBlobSync(poster.dataUrl);
      const file = new File([blob], buildDownloadFilename(item), {
        type: blob.type || 'image/png'
      });
      return { blob, file };
    } catch {
      return null;
    }
  }, [poster, item]);

  const triggerDesktopDownload = () => {
    if (!poster) return;
    const blob = preparedFile?.blob;
    const href = blob ? URL.createObjectURL(blob) : poster.dataUrl;
    const link = document.createElement('a');
    link.href = href;
    link.download = buildDownloadFilename(item);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (blob) {
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    }
    onNotify('📥 已下載高解析實測分享圖');
  };

  /** 手機／平板優先呼叫系統「儲存影像」原生相簿選單，避免開出檔案下載預覽頁 */
  const handleDownloadOrSaveToPhotos = async () => {
    if (!poster) return;

    if (isMobileOrTabletDevice()) {
      if (
        preparedFile &&
        typeof navigator.share === 'function' &&
        (typeof navigator.canShare !== 'function' ||
          navigator.canShare({ files: [preparedFile.file] }))
      ) {
        try {
          await navigator.share({
            files: [preparedFile.file]
          });
          onNotify('✅ 請在選單中點選「儲存影像」，即可存入手機／平板相片');
          return;
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError') {
            return;
          }
        }
      }

      onNotify('👆 請直接長按上方海報圖片 → 點選「儲存到照片 / 儲存影像」');
      return;
    }

    triggerDesktopDownload();
  };

  const handleNativeShare = async () => {
    if (!poster || !preparedFile) return;
    try {
      if (
        typeof navigator.share === 'function' &&
        (typeof navigator.canShare !== 'function' ||
          navigator.canShare({ files: [preparedFile.file] }))
      ) {
        await navigator.share({
          files: [preparedFile.file],
          title: `${item.brandAlias} 實測結果`
        });
        onNotify('✅ 已開啟系統分享面板');
        return;
      }

      if (
        typeof ClipboardItem !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.write === 'function'
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': preparedFile.blob })
        ]);
        onNotify('📋 已將分享圖片複製到剪貼簿，可直接貼上至 LINE');
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return;
      }
    }

    if (isMobileOrTabletDevice()) {
      onNotify('👆 請直接長按上方海報圖片 → 點選「儲存到照片 / 傳送」');
      return;
    }
    triggerDesktopDownload();
  };

  return (
    <div
      onClick={onClose}
      className={`${
        isContainedInFrame ? 'absolute inset-0' : 'fixed inset-0'
      } z-[92] bg-slate-950/85 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[92dvh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
      >
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-sm font-black truncate">
              產生實測見證分享圖
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉分享海報"
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 bg-slate-100 space-y-3">
          {contact?.lineUrl ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] font-bold text-emerald-800 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                已嵌入「{contact.name}」與專屬永久 LINE QR Code（手機／平板點「下載圖片」後選「儲存影像」，或直接長按圖片即可存入相片）
              </span>
            </div>
          ) : (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-bold text-amber-800">
              {contact
                ? `目前「${contact.name}」尚未設定 LINE 加好友連結，海報底部僅顯示暱稱；手機／平板點「下載圖片」選「儲存影像」或長按圖片即可存入相片。`
                : '手機／平板點「下載圖片」選「儲存影像」或長按圖片即可存入相片（登入並設定 LINE 連結可嵌入永久 QR Code）。'}
            </div>
          )}

          {isGenerating ? (
            <div className="h-80 rounded-2xl bg-white border border-slate-200 flex flex-col items-center justify-center gap-2.5 text-slate-600">
              <Loader2 className="w-7 h-7 animate-spin text-emerald-600" />
              <span className="text-xs font-extrabold">
                正在排版實測數據、照片與 LINE QR Code...
              </span>
            </div>
          ) : errorMessage ? (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-xs font-bold text-red-700 text-center">
              {errorMessage}
            </div>
          ) : (
            poster && (
              <div className="rounded-2xl overflow-hidden shadow-md border border-slate-200 bg-white">
                <img
                  src={poster.dataUrl}
                  alt="空氣品質檢測+ 實測分享海報"
                  style={{ WebkitTouchCallout: 'default', userSelect: 'auto' }}
                  className="w-full h-auto block select-auto"
                />
              </div>
            )
          )}
        </div>

        <div className="shrink-0 px-4 py-2.5 border-t border-slate-200 bg-white flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={handleNativeShare}
            disabled={!poster || isGenerating}
            className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#06C755] hover:bg-[#05b34c] disabled:opacity-50 text-white font-black flex items-center justify-center gap-1.5 shadow-xs transition"
          >
            <Share2 className="w-4 h-4" />
            <span>分享圖片 / 傳送 LINE</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadOrSaveToPhotos}
            disabled={!poster || isGenerating}
            className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-black flex items-center justify-center gap-1.5 transition"
          >
            <Download className="w-4 h-4" />
            <span>下載圖片</span>
          </button>
        </div>
      </div>
    </div>
  );
}
