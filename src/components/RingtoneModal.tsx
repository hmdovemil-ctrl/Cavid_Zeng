import { useRef } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  Music,
  Play,
  Square,
  Upload,
} from 'lucide-react';
import { RINGTONE_OPTIONS, RingtoneId } from '../engine/scenarios';

interface RingtoneModalProps {
  isOpen: boolean;
  selectedRingtone: RingtoneId;
  customRingtoneName: string | null;
  isPreviewingRingtone: boolean;
  onClose: () => void;
  onSelectRingtone: (ringtone: RingtoneId) => void;
  onUploadCustomRingtone: (file: File) => void;
  onToggleRingtonePreview: () => void;
}

export function RingtoneModal({
  isOpen,
  selectedRingtone,
  customRingtoneName,
  isPreviewingRingtone,
  onClose,
  onSelectRingtone,
  onUploadCustomRingtone,
  onToggleRingtonePreview,
}: RingtoneModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadCustomRingtone(file);
    }
    e.target.value = '';
  };

  return (
    <div
      data-testid="ringtone-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ringtone-modal-title"
      className="fixed inset-0 z-[65] bg-black/85 backdrop-blur-sm flex justify-start"
    >
      <div className="w-full max-w-[420px] h-full bg-[#121316] text-white border-r border-white/10 flex flex-col safe-area-screen overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Ayarlara qayıt"
              data-testid="ringtone-modal-back"
              className="w-10 h-10 -ml-1 rounded-full bg-[#222428] hover:bg-[#2d3036] text-white flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h2
                id="ringtone-modal-title"
                className="font-display font-bold text-[20px] text-white truncate"
              >
                Zəng səsini seç
              </h2>
              <p className="text-[12px] text-[#9aa0a6]">
                Gələn zəng melodiyasını seçin və dinləyin
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleRingtonePreview}
            aria-pressed={isPreviewingRingtone}
            data-testid="ringtone-preview-button"
            className={`h-10 px-3.5 rounded-full flex items-center gap-1.5 text-[13px] font-bold whitespace-nowrap shrink-0 transition-colors ${
              isPreviewingRingtone
                ? 'bg-[#d93025] text-white'
                : 'bg-[#26282c] text-[#38b85b] hover:bg-[#303338]'
            }`}
          >
            {isPreviewingRingtone ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Dayandır</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Dinlə</span>
              </>
            )}
          </button>
        </div>

        {/* Built-in Ringtone Options */}
        <div className="py-5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#9aa0a6]">
            <Bell className="w-4 h-4 text-[#38b85b]" aria-hidden="true" />
            <span>Hazır zəng səsləri</span>
          </div>

          <div className="flex flex-col gap-2.5">
            {RINGTONE_OPTIONS.map((option) => {
              const isSelected = selectedRingtone === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onSelectRingtone(option.id)}
                  aria-pressed={isSelected}
                  data-testid={`ringtone-option-${option.id}`}
                  className={`h-14 rounded-2xl px-4 flex items-center justify-between gap-3 text-[15px] font-semibold border transition-colors ${
                    isSelected
                      ? 'bg-[#173320] border-[#38b85b] text-white'
                      : 'bg-[#1e2024] border-white/8 text-white/90 hover:bg-[#272a2f]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#38b85b] text-[#051b0b]'
                          : 'bg-[#282b31] text-[#9aa0a6]'
                      }`}
                    >
                      <Music className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <span className="truncate">{option.label}</span>
                  </div>

                  {isSelected && (
                    <span className="w-6 h-6 rounded-full bg-[#38b85b] text-[#051b0b] flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Audio File Upload */}
        <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
          <span className="text-[13px] font-semibold text-[#9aa0a6]">
            Telefondan xüsusi zəng səsi
          </span>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            data-testid="ringtone-upload-file-button"
            className="h-13 rounded-2xl bg-[#1e2024] hover:bg-[#272a2f] border border-dashed border-white/25 px-4 flex items-center justify-center gap-2 text-[14.5px] font-semibold text-[#38b85b] transition-colors"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Telefondan audio fayl seç</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleFileChange}
            data-testid="ringtone-file-input"
            className="sr-only"
          />

          {customRingtoneName && (
            <button
              type="button"
              onClick={() => onSelectRingtone('custom')}
              aria-pressed={selectedRingtone === 'custom'}
              data-testid="ringtone-option-custom"
              className={`h-14 rounded-2xl px-4 flex items-center justify-between gap-3 text-[15px] font-semibold border transition-colors ${
                selectedRingtone === 'custom'
                  ? 'bg-[#173320] border-[#38b85b] text-white'
                  : 'bg-[#1e2024] border-white/8 text-white/90 hover:bg-[#272a2f]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    selectedRingtone === 'custom'
                      ? 'bg-[#38b85b] text-[#051b0b]'
                      : 'bg-[#282b31] text-[#9aa0a6]'
                  }`}
                >
                  <Music className="w-4 h-4" aria-hidden="true" />
                </div>
                <span className="truncate">{customRingtoneName}</span>
              </div>

              {selectedRingtone === 'custom' && (
                <span className="w-6 h-6 rounded-full bg-[#38b85b] text-[#051b0b] flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                </span>
              )}
            </button>
          )}
        </div>

        <div className="mt-auto pt-6 pb-2">
          <button
            type="button"
            onClick={onClose}
            data-testid="ringtone-modal-done"
            className="w-full h-12 rounded-full bg-[#38b85b] hover:bg-[#31a751] text-[#051b0b] font-display font-bold text-[16px]"
          >
            Hazırdır
          </button>
        </div>
      </div>

      {/* Tap backdrop to close */}
      <button
        type="button"
        aria-label="Zəng səsi pəncərəsini bağla"
        onClick={onClose}
        className="flex-1 h-full cursor-default"
      />
    </div>
  );
}
