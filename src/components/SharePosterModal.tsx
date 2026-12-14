import { useEffect, useState } from 'react';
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

  const handleDownload = () => {
    if (!poster) return;
    const link = document.createElement('a');
    link.href = poster.dataUrl;
    link.download = buildDownloadFilename(item);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify('📥 已下載高解析實測分享圖');
  };

  const handleNativeShare = async () => {
    if (!poster) return;
    try {
      const response = await fetch(poster.dataUrl);
      const blob = await response.blob();
      const file = new File([blob], buildDownloadFilename(item), {
        type: 'image/png'
      });

      if (
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: `${item.brandAlias} 實測結果`,
          text: `${item.location.city}・${item.location.district} 空氣品質檢測+ 現場實測分享`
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
          new ClipboardItem({ 'image/png': blob })
        ]);
        onNotify('📋 已將分享圖片複製到剪貼簿，可直接貼上至 LINE');
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return;
      }
    }

    handleDownload();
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
                已自動將「{contact.name}」與專屬永久 LINE QR Code 嵌入海報底部（手機長按圖片也可儲存）
              </span>
            </div>
          ) : (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-bold text-amber-800">
              {contact
                ? `目前「${contact.name}」尚未設定 LINE 加好友連結，海報底部僅顯示暱稱；至設定補上連結後即可自動生成永久 QR Code。`
                : '登入夥伴帳號並設定 LINE 連結後，即可在海報底部自動顯示您的名字與永久 LINE QR Code。'}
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
            onClick={handleDownload}
            disabled={!poster || isGenerating}
            className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-black flex items-center justify-center gap-1.5 transition"
          >
            <Download className="w-4 h-4" />
            <span>下載 PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
