const MAX_IMAGE_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_DIMENSION_PX = 1280;
const JPEG_QUALITY = 0.82;

/**
 * 驗證並壓縮上傳圖片為 Data URL，避免手機高畫質原圖撐爆記憶體或 localStorage
 */
export const readAndCompressImage = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('僅支援上傳圖片格式檔案（JPG / PNG / WebP）'));
      return;
    }

    if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
      reject(new Error('圖片檔案過大，請選擇 10MB 以內的圖片'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('讀取圖片檔案失敗'));
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('無法解析圖片內容'));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const scale = Math.min(
          1,
          MAX_DIMENSION_PX / Math.max(img.width, img.height)
        );
        const targetWidth = Math.round(img.width * scale);
        const targetHeight = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        resolve(canvas.toDataURL('image/jpeg', JPEG_QUALITY));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
