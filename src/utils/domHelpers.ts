/** 解除目前輸入欄焦點，避免 iOS PWA 在表單卸載時殘留鍵盤與鑰匙圈自動填寫面板 */
export const blurActiveElement = (): void => {
  if (
    typeof document !== 'undefined' &&
    document.activeElement instanceof HTMLElement
  ) {
    document.activeElement.blur();
  }
};
