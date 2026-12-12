import { X } from 'lucide-react';

interface ImagePreviewModalProps {
  imageUrl: string;
  title?: string;
  onClose: () => void;
}

export function ImagePreviewModal({
  imageUrl,
  title,
  onClose
}: ImagePreviewModalProps) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[98] bg-slate-950/95 backdrop-blur-xs flex flex-col items-center justify-center p-3 sm:p-6 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
    >
      <div className="w-full max-w-5xl flex items-center justify-between gap-3 mb-2 shrink-0">
        <span className="text-xs sm:text-sm font-black text-white truncate">
          {title || '原始完整照片檢視'}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="關閉全圖檢視"
          className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center shrink-0 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className="flex-1 min-h-0 w-full max-w-5xl flex items-center justify-center"
      >
        <img
          src={imageUrl}
          alt={title || '實測照片全圖'}
          className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl"
        />
      </div>
    </div>
  );
}
