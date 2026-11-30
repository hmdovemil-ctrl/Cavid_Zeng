import { Phone, X } from 'lucide-react';
import { CharacterDefinition } from '../engine/scenarios';
import { PoliceAvatar } from './PoliceAvatar';

interface PoliceInfoSheetProps {
  character: CharacterDefinition | null;
  onClose: () => void;
  onCall: (character: CharacterDefinition) => void;
}

export function PoliceInfoSheet({
  character,
  onClose,
  onCall,
}: PoliceInfoSheetProps) {
  if (!character) return null;

  return (
    <div
      data-testid="police-info-sheet"
      role="dialog"
      aria-modal="true"
      aria-labelledby="police-sheet-title"
      className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
    >
      <div className="w-full max-w-[380px] rounded-3xl bg-[#18191d] border border-white/10 p-6 flex flex-col items-center text-center shadow-2xl">
        <div className="w-full flex justify-end -mt-2 -mr-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="w-10 h-10 rounded-full hover:bg-white/10 text-[#9aa0a6] flex items-center justify-center"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <PoliceAvatar
          variant="call"
          sizeClass="w-28 h-28"
          avatarUrl={character.avatarUrl}
          alt={character.name}
        />

        <h2
          id="police-sheet-title"
          className="font-display font-bold text-[26px] text-white mt-4"
        >
          {character.name}
        </h2>
        <p className="text-[15px] text-[#9aa0a6] mt-0.5">
          Mobil • {character.number}
        </p>

        <button
          type="button"
          onClick={() => onCall(character)}
          data-testid="sheet-call-police-button"
          className="mt-6 w-full h-14 rounded-full bg-[#38b85b] hover:bg-[#31a751] active:scale-[0.98] text-[#051b0b] flex items-center justify-center gap-2.5 font-display font-bold text-[18px] transition-transform"
        >
          <Phone className="w-5 h-5 fill-current" aria-hidden="true" />
          <span>Zəng et</span>
        </button>
      </div>
    </div>
  );
}
