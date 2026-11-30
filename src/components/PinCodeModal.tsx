import { useEffect, useState } from 'react';
import { Delete, Lock } from 'lucide-react';
import { ADMIN_PIN, verifyAdminPin } from '../engine/scenarios';
import { triggerHaptic } from '../utils/haptics';

interface PinCodeModalProps {
  isOpen: boolean;
  title?: string;
  onCancel: () => void;
  onUnlock: () => void;
}

const PIN_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const;

export function PinCodeModal({
  isOpen,
  title = 'Ssenari — PIN kod',
  onCancel,
  onUnlock,
}: PinCodeModalProps) {
  const [pin, setPin] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [shakeCount, setShakeCount] = useState<number>(0);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setErrorMessage('');
      setShakeCount(0);
    }
  }, [isOpen]);

  const handleDigit = (digit: string) => {
    if (!isOpen) return;
    triggerHaptic('dialpad-key');
    setErrorMessage('');

    const nextPin = pin.length < ADMIN_PIN.length ? pin + digit : digit;
    setPin(nextPin);

    if (nextPin.length === ADMIN_PIN.length) {
      if (verifyAdminPin(nextPin)) {
        triggerHaptic('dialpad-call');
        setPin('');
        onUnlock();
      } else {
        triggerHaptic('call-decline');
        setShakeCount((prev) => prev + 1);
        setErrorMessage('Yanlış PIN kod. Yenidən cəhd edin.');
        window.setTimeout(() => {
          setPin((current) => (current === nextPin ? '' : current));
        }, 420);
      }
    }
  };

  const handleBackspace = () => {
    if (pin.length > 0) {
      triggerHaptic('dialpad-backspace');
    }
    setErrorMessage('');
    setPin((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isOpen) return null;

  return (
    <div
      data-testid="pin-code-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-[360px] rounded-3xl bg-[#121316] border border-white/12 p-6 text-white shadow-2xl flex flex-col items-center">
        <div className="w-12 h-12 rounded-full bg-[#38b85b]/15 text-[#38b85b] flex items-center justify-center mb-3">
          <Lock className="w-5.5 h-5.5" aria-hidden="true" />
        </div>

        <h3
          id="pin-modal-title"
          className="font-display font-bold text-[20px] text-white text-center"
        >
          {title}
        </h3>
        <p className="text-[13px] text-[#9aa0a6] mt-1 text-center">
          Daxil olmaq üçün 7 rəqəmli şifrəni yazın
        </p>

        {/* 7-digit PIN Indicator Dots */}
        <div
          key={shakeCount}
          className={`flex items-center justify-center gap-2.5 my-5 ${
            shakeCount > 0 ? 'animate-pin-shake' : ''
          }`}
          aria-label={`${pin.length} / ${ADMIN_PIN.length} rəqəm daxil edilib`}
        >
          {Array.from({ length: ADMIN_PIN.length }, (_, idx) => {
            const filled = idx < pin.length;
            return (
              <span
                key={idx}
                data-testid={`pin-dot-${idx}`}
                className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                  errorMessage
                    ? 'bg-[#ef4444] scale-105'
                    : filled
                    ? 'bg-[#38b85b] scale-110'
                    : 'bg-[#2a2d33] border border-white/15'
                }`}
              />
            );
          })}
        </div>

        <div className="min-h-[20px] mb-3 flex items-center justify-center">
          {errorMessage && (
            <p
              data-testid="pin-error-message"
              role="alert"
              className="text-[13px] font-semibold text-[#f87171] text-center"
            >
              {errorMessage}
            </p>
          )}
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5 w-full max-w-[264px]">
          {PIN_KEYS.map((key, index) => {
            if (key === '') {
              return <div key={`empty-${index}`} aria-hidden="true" />;
            }
            if (key === 'del') {
              return (
                <button
                  key="del"
                  type="button"
                  onClick={handleBackspace}
                  data-testid="pin-backspace-button"
                  aria-label="Sil"
                  className="h-14 rounded-2xl bg-[#1e2024] hover:bg-[#2a2d33] active:scale-95 text-[#c4c7cc] flex items-center justify-center transition-transform"
                >
                  <Delete className="w-5 h-5" aria-hidden="true" />
                </button>
              );
            }
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleDigit(key)}
                data-testid={`pin-key-${key}`}
                className="h-14 rounded-2xl bg-[#1e2024] hover:bg-[#2a2d33] active:scale-95 font-display font-bold text-[22px] text-white flex items-center justify-center transition-transform"
              >
                {key}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onCancel}
          data-testid="pin-cancel-button"
          className="mt-5 w-full h-11 rounded-full bg-[#222428] hover:bg-[#2d3036] text-white font-semibold text-[15px] transition-colors"
        >
          Ləğv et
        </button>
      </div>
    </div>
  );
}
