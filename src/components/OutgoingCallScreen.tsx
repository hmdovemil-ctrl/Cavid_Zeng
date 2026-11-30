import { Phone } from 'lucide-react';
import { CharacterDefinition } from '../engine/scenarios';
import { PoliceAvatar } from './PoliceAvatar';

interface OutgoingCallScreenProps {
  character: CharacterDefinition;
  onCancel: () => void;
}

export function OutgoingCallScreen({
  character,
  onCancel,
}: OutgoingCallScreenProps) {
  return (
    <main
      data-testid="outgoing-call-screen"
      className="min-h-dvh w-full bg-gradient-to-b from-[#060b18] via-[#0b111d] to-[#000000] text-white flex flex-col items-center justify-between safe-area-screen select-none overflow-hidden"
    >
      {/* Top Caller Identity */}
      <div className="flex flex-col items-center pt-10 sm:pt-14">
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[#a8b8ff]/20 animate-ring-ripple"
          />
          <div className="p-3.5 rounded-full bg-white/8">
            <div className="p-3 rounded-full bg-white/12">
              <PoliceAvatar
                variant="call"
                sizeClass="w-40 h-40 sm:w-44 sm:h-44"
                avatarUrl={character.avatarUrl}
                alt={character.name}
              />
            </div>
          </div>
        </div>

        <h1 className="font-display font-bold text-[38px] leading-tight text-white mt-6 tracking-wide">
          {character.name}
        </h1>
        <p className="font-body font-bold text-[18px] leading-snug text-[#a8b8ff] mt-1">
          Zəng edilir...
        </p>
        <p className="font-body font-semibold text-[15px] leading-snug text-white/70 mt-1">
          Qudok gedir...
        </p>
      </div>

      {/* Cancel / End Outgoing Call */}
      <div className="w-full max-w-[320px] flex flex-col items-center pb-8 sm:pb-12">
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            aria-label="Zəngi bitir"
            className="w-[82px] h-[82px] rounded-full bg-[#c91c1c] hover:bg-[#dc2626] text-white shadow-[0_10px_26px_rgba(201,28,28,0.48)] flex items-center justify-center transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ff9b9b]"
          >
            <Phone className="w-8 h-8 stroke-[2.4] rotate-[135deg]" aria-hidden="true" />
          </button>
          <span className="font-body font-bold text-[17px] text-white">
            Zəngi bitir
          </span>
        </div>
      </div>
    </main>
  );
}
