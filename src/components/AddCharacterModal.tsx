import { useEffect, useRef, useState } from 'react';
import { Camera, Check, UserCog, UserPlus, X } from 'lucide-react';
import {
  CharacterDefinition,
  CustomCharacterRecord,
  PRESET_AVATARS,
} from '../engine/scenarios';
import { readImageFileAsDataUrl } from '../storage/scenarioStore';
import { PoliceAvatar } from './PoliceAvatar';

interface AddCharacterModalProps {
  isOpen: boolean;
  editingCharacter?: CharacterDefinition | null;
  isEditingCharacterActive?: boolean;
  totalCharactersCount?: number;
  onCancel: () => void;
  onSave: (
    record: CustomCharacterRecord,
    setAsActive: boolean
  ) => Promise<void>;
}

export function AddCharacterModal({
  isOpen,
  editingCharacter = null,
  isEditingCharacterActive = false,
  totalCharactersCount = 1,
  onCancel,
  onSave,
}: AddCharacterModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const isEditMode = Boolean(editingCharacter);

  useEffect(() => {
    if (!isOpen) return;
    if (editingCharacter) {
      setName(editingCharacter.name);
      setNumber(editingCharacter.number);
      setAvatarUrl(editingCharacter.avatarUrl);
      setIsActive(isEditingCharacterActive);
    } else {
      setName('');
      setNumber('');
      setAvatarUrl('');
      setIsActive(true);
    }
    setError('');
    setIsSaving(false);
  }, [isOpen, editingCharacter, isEditingCharacterActive]);

  if (!isOpen) return null;

  const handleAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      setAvatarUrl(dataUrl);
      setError('');
    } catch {
      setError('Şəkil yüklənmədi. Başqa şəkil seçin.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanNumber = number.trim();
    if (!cleanName) {
      setError('Personaj adını daxil edin.');
      return;
    }
    if (!cleanNumber) {
      setError('Telefon nömrəsini daxil edin.');
      return;
    }

    setIsSaving(true);
    setError('');
    try {
      const id = editingCharacter
        ? editingCharacter.id
        : (() => {
            const slug = cleanName
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '');
            return `char_${slug || 'custom'}_${Date.now()}`;
          })();

      await onSave(
        {
          id,
          name: cleanName,
          number: cleanNumber,
          avatarUrl,
          createdAt: Date.now(),
        },
        isActive
      );
    } catch {
      setError('Yadda saxlanarkən xəta baş verdi.');
      setIsSaving(false);
    }
  };

  const onlySingleCharacter = isEditMode && totalCharactersCount <= 1;

  return (
    <div
      data-testid={isEditMode ? 'edit-character-modal' : 'add-character-modal'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="character-modal-title"
      className="fixed inset-0 z-[75] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[390px] rounded-3xl bg-[#121316] border border-white/12 p-5 sm:p-6 text-white shadow-2xl flex flex-col gap-3.5 my-auto"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {isEditMode ? (
              <UserCog className="w-5 h-5 text-[#38b85b]" aria-hidden="true" />
            ) : (
              <UserPlus className="w-5 h-5 text-[#38b85b]" aria-hidden="true" />
            )}
            <h3
              id="character-modal-title"
              className="font-display font-bold text-[19px] text-white"
            >
              {isEditMode ? 'Personaj məlumatları' : 'Yeni personaj'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Bağla"
            className="w-9 h-9 rounded-full bg-[#222428] hover:bg-[#2d3036] flex items-center justify-center text-white"
          >
            <X className="w-4.5 h-4.5" aria-hidden="true" />
          </button>
        </div>

        {/* Avatar Picker */}
        <div className="flex flex-col items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Personaj şəkli seç"
            data-testid="character-avatar-upload-trigger"
            className="relative group focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#38b85b]/50 rounded-full"
          >
            <PoliceAvatar
              variant="list"
              sizeClass="w-20 h-20"
              avatarUrl={avatarUrl}
              alt={name || editingCharacter?.name || 'Yeni'}
            />
            <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#38b85b] text-[#051b0b] flex items-center justify-center border-2 border-[#121316]">
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </button>
          <span className="text-[12px] text-[#9aa0a6]">
            Cihazdan şəkil yüklə və ya aşağıdan seç
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarPick}
            data-testid="new-character-avatar-input"
            className="sr-only"
          />

          {/* Preset Avatars Row */}
          <div
            className="grid grid-cols-5 gap-2 w-full pt-1"
            role="group"
            aria-label="Hazır avatarlar"
          >
            {PRESET_AVATARS.map((preset) => {
              const isSelected = avatarUrl === preset.avatarUrl;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAvatarUrl(preset.avatarUrl)}
                  data-testid={`preset-avatar-${preset.id}`}
                  aria-pressed={isSelected}
                  className={`rounded-2xl py-1.5 px-1 flex flex-col items-center gap-1 border transition-colors ${
                    isSelected
                      ? 'bg-[#193021] border-[#38b85b] text-white'
                      : 'bg-[#1b1d22] border-white/8 text-[#9aa0a6] hover:bg-[#23262d]'
                  }`}
                >
                  <div className="relative">
                    <PoliceAvatar
                      variant="list"
                      sizeClass="w-9 h-9"
                      avatarUrl={preset.avatarUrl}
                      alt={name || preset.label}
                    />
                    {isSelected && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#38b85b] text-[#051b0b] flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  <span className="text-[10.5px] font-semibold truncate w-full text-center">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="new-char-name"
            className="text-[13px] font-semibold text-[#c4c7cc]"
          >
            Personaj adı
          </label>
          <input
            id="new-char-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="Məs: Şaxta baba"
            data-testid="new-character-name-input"
            className="h-11 rounded-2xl bg-[#1e2024] border border-white/10 px-4 text-[15px] text-white placeholder:text-[#6b7280] focus:outline-none focus:border-[#38b85b]"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="new-char-number"
            className="text-[13px] font-semibold text-[#c4c7cc]"
          >
            Telefon nömrəsi
          </label>
          <input
            id="new-char-number"
            type="tel"
            inputMode="tel"
            value={number}
            onChange={(e) => {
              setNumber(e.target.value);
              setError('');
            }}
            placeholder="Məs: 103"
            data-testid="new-character-number-input"
            className="h-11 rounded-2xl bg-[#1e2024] border border-white/10 px-4 text-[15px] text-white placeholder:text-[#6b7280] focus:outline-none focus:border-[#38b85b]"
          />
        </div>

        {/* Active Toggle */}
        <div className="rounded-2xl bg-[#1a1c20] border border-white/8 px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-white">
              Aktiv personaj
            </div>
            <div className="text-[11.5px] text-[#9aa0a6]">
              {onlySingleCharacter
                ? 'Yeganə personaj olduğu üçün aktiv qalır'
                : 'Avtomatik gələn zənglər bu personajdan gəlir'}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={onlySingleCharacter ? true : isActive}
            aria-label="Aktiv personaj"
            disabled={onlySingleCharacter}
            onClick={() => setIsActive((prev) => !prev)}
            data-testid="character-active-toggle"
            className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 disabled:opacity-60 ${
              onlySingleCharacter || isActive ? 'bg-[#38b85b]' : 'bg-[#32353d]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                onlySingleCharacter || isActive
                  ? 'translate-x-5'
                  : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {error && (
          <p
            role="alert"
            data-testid="character-form-error"
            className="text-[13px] font-semibold text-[#f87171]"
          >
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            data-testid="add-character-cancel"
            className="h-11 rounded-full bg-[#222428] hover:bg-[#2d3036] text-white font-semibold text-[15px]"
          >
            Ləğv et
          </button>
          <button
            type="submit"
            disabled={isSaving}
            data-testid={
              isEditMode ? 'edit-character-save' : 'add-character-save'
            }
            className="h-11 rounded-full bg-[#38b85b] hover:bg-[#31a751] disabled:opacity-60 text-[#051b0b] font-display font-bold text-[15px]"
          >
            {isSaving
              ? 'Saxlanır...'
              : isEditMode
              ? 'Yadda saxla'
              : 'Əlavə et'}
          </button>
        </div>
      </form>
    </div>
  );
}
