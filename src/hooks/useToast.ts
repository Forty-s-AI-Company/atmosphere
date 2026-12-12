import { useCallback, useEffect, useRef, useState } from 'react';

export function useToast(durationMs = 2800) {
  const [toastMessage, setToastMessage] = useState('');
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (message: string) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      setToastMessage(message);
      timerRef.current = window.setTimeout(() => {
        setToastMessage('');
        timerRef.current = null;
      }, durationMs);
    },
    [durationMs]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return { toastMessage, showToast };
}
