import { useState } from 'react';
import { Delete, Home, Menu, Phone } from 'lucide-react';
import {
  CharacterDefinition,
  CharacterId,
  DIALPAD_KEYS,
} from '../engine/scenarios';
import { triggerHaptic } from '../utils/haptics';
import { PoliceAvatar } from './PoliceAvatar';

interface DialpadScreenProps {
  characters: readonly CharacterDefinition[];
  isLoopActive: boolean;
  onOpenSettings: () => void;
  onGoHome: () => void;
  onDialCharacter: (characterId: CharacterId, number: string) => void;
  onKeyPressTone: (digit: string) => void;
}

export function DialpadScreen({
  characters,
  isLoopActive,
  onOpenSettings,
  onGoHome,
  onDialCharacter,
  onKeyPressTone,
}: DialpadScreenProps) {
  const [dialedNumber, setDialedNumber] = useState<string>('');

  const handleDigitTap = (digit: string) => {
    triggerHaptic('dialpad-key');
    onKeyPressTone(digit);
    setDialedNumber((prev) => (prev.length < 18 ? prev + digit : prev));
  };

  const handleBackspace = () => {
    if (dialedNumber.length > 0) {
      triggerHaptic('dialpad-backspace');
    }
    setDialedNumber((prev) => prev.slice(0, -1));
  };

  const handleCallTap = () => {
    triggerHaptic('dialpad-call');
    const defaultChar = characters[0];
    const matched = characters.find(
      (c) => c.number === dialedNumber.trim()
    );
    const target = matched ?? defaultChar;
    onDialCharacter(target.id, dialedNumber.trim() || target.number);
  };

  return (
    <div
      data-testid="dialpad-screen"
      className="flex-1 flex flex-col bg-[#16171a] text-white min-h-0 overflow-hidden"
    >
      {/* Top Suggested Contacts Area — Strictly Defined Characters Only */}
      <div className="bg-[#121316] safe-top px-4 pb-2.5 shrink-0 border-b border-white/5">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Ayarlar menyusunu aç"
              data-testid="hamburger-menu-button"
              className="relative w-10 h-10 -ml-1.5 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
              {isLoopActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#38b85b]"
                />
              )}
            </button>
            <span className="text-[14px] font-semibold text-[#60a5fa]">
              Təklif edilib
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 pb-1">
          {characters.map((char) => (
            <button
              key={char.id}
              type="button"
              onClick={() => {
                triggerHaptic('dialpad-call');
                onDialCharacter(char.id, char.number);
              }}
              data-testid={`dialpad-suggested-${char.id}`}
              className="w-full rounded-2xl bg-[#1c1d21] hover:bg-[#24262b] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <PoliceAvatar
                  variant="list"
                  sizeClass="w-11 h-11"
                  avatarUrl={char.avatarUrl}
                  alt={char.name}
                />
                <div className="min-w-0">
                  <div className="text-[16px] font-medium text-white truncate">
                    {char.name}
                  </div>
                  <div className="text-[13px] text-[#9aa0a6] truncate">
                    Mobil {char.number}
                  </div>
                </div>
              </div>

              <div className="w-9 h-9 rounded-full flex items-center justify-center text-[#c4c7cc] shrink-0">
                <Phone className="w-4.5 h-4.5" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Keypad & Number Display Container */}
      <div className="flex-1 flex flex-col justify-end px-4 pt-2 pb-3 bg-[#1d1e22] rounded-t-3xl">
        {/* Entered Number & Backspace Row */}
        <div className="flex items-center justify-between h-11 px-2 mb-1">
          <div className="w-10" aria-hidden="true" />
          <div
            data-testid="dialpad-display"
            className="font-display font-semibold text-[26px] tracking-wider text-white tabular-nums truncate text-center"
          >
            {dialedNumber || ''}
          </div>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Son rəqəmi sil"
            data-testid="dialpad-backspace"
            className={`w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-[#9aa0a6] transition-opacity ${
              dialedNumber.length > 0 ? 'opacity-100' : 'opacity-45'
            }`}
          >
            <Delete className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Numeric Keypad Grid */}
        <div className="grid grid-cols-3 gap-x-3 gap-y-2.5 max-w-[360px] w-full mx-auto">
          {DIALPAD_KEYS.map(({ digit, letters }) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigitTap(digit)}
              aria-label={digit}
              className="h-[58px] sm:h-[64px] rounded-full bg-[#121316] hover:bg-[#27292e] active:bg-[#32353c] flex flex-col items-center justify-center transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4bc16a]"
            >
              <span className="font-display font-medium text-[24px] leading-none text-white">
                {digit}
              </span>
              {letters && (
                <span className="text-[10px] font-semibold tracking-widest text-[#9aa0a6] mt-0.5 leading-none">
                  {letters}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Big Green "Zəng" Pill Button */}
        <div className="flex justify-center mt-4 mb-2">
          <button
            type="button"
            onClick={handleCallTap}
            data-testid="dialpad-call-button"
            className="h-13 px-9 rounded-full bg-[#4bc16a] hover:bg-[#3eb35d] active:scale-95 text-[#082410] flex items-center justify-center gap-2.5 font-display font-bold text-[18px] shadow-[0_6px_18px_rgba(75,193,106,0.35)] transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#4bc16a]/50"
          >
            <Phone className="w-5 h-5 fill-current" aria-hidden="true" />
            <span>Zəng</span>
          </button>
        </div>
      </div>

      {/* Bottom Dialpad Bar */}
      <div className="bg-[#161718] border-t border-white/10 safe-bottom shrink-0">
        <div className="max-w-[480px] mx-auto grid grid-cols-2 h-[60px]">
          <button
            type="button"
            onClick={onGoHome}
            className="flex flex-col items-center justify-center gap-1 text-[#9aa0a6] hover:text-white transition-colors"
          >
            <Home className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] font-semibold leading-none">
              Əsas səhifə
            </span>
          </button>

          <div className="flex flex-col items-center justify-center gap-1 text-white">
            <div className="px-4 py-1 rounded-full bg-[#2b2f3a] flex items-center justify-center">
              <svg
                viewBox="0 0 24 24"
                className="w-4.5 h-4.5 fill-current text-white"
                aria-hidden="true"
              >
                <circle cx="7" cy="5" r="1.7" />
                <circle cx="12" cy="5" r="1.7" />
                <circle cx="17" cy="5" r="1.7" />
                <circle cx="7" cy="10" r="1.7" />
                <circle cx="12" cy="10" r="1.7" />
                <circle cx="17" cy="10" r="1.7" />
                <circle cx="7" cy="15" r="1.7" />
                <circle cx="12" cy="15" r="1.7" />
                <circle cx="17" cy="15" r="1.7" />
                <circle cx="12" cy="20" r="1.7" />
              </svg>
            </div>
            <span className="text-[11px] font-semibold leading-none">
              Klaviatura
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
