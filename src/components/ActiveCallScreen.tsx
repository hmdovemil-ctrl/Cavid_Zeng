import { Mic, MicOff, Phone, Volume2 } from 'lucide-react';
import { CharacterDefinition, formatCallTimer } from '../engine/scenarios';
import { PoliceAvatar } from './PoliceAvatar';

interface ActiveCallScreenProps {
  character: CharacterDefinition;
  elapsedSeconds: number;
  isCallMuted: boolean;
  isSpeakerOn: boolean;
  onToggleCallMute: () => void;
  onToggleSpeaker: () => void;
  onEndCall: () => void;
}

export function ActiveCallScreen({
  character,
  elapsedSeconds,
  isCallMuted,
  isSpeakerOn,
  onToggleCallMute,
  onToggleSpeaker,
  onEndCall,
}: ActiveCallScreenProps) {
  return (
    <main
      data-testid="active-call-screen"
      className="min-h-dvh w-full bg-gradient-to-b from-[#060b18] via-[#0b111d] to-[#000000] text-white flex flex-col items-center justify-between safe-area-screen select-none overflow-hidden"
    >
      {/* Top Caller Identity & Live Timer — no subtitles, no scripts, no step counters */}
      <div className="flex flex-col items-center pt-10 sm:pt-14">
        <div className="p-3 rounded-full bg-white/8">
          <div className="p-2.5 rounded-full bg-white/12">
            <PoliceAvatar
              variant="call"
              sizeClass="w-40 h-40 sm:w-44 sm:h-44"
              avatarUrl={character.avatarUrl}
              alt={character.name}
            />
          </div>
        </div>

        <h1 className="font-display font-bold text-[36px] leading-tight text-white mt-6 tracking-wide">
          {character.name}
        </h1>

        <p
          data-testid="call-timer"
          aria-live="off"
          className="font-display font-bold text-[22px] leading-snug text-[#a8b8ff] tabular-nums mt-1"
        >
          {formatCallTimer(elapsedSeconds)}
        </p>
      </div>

      {/* Call Controls: Səs & Dinamik + Zəngi bitir */}
      <div className="w-full max-w-[320px] flex flex-col items-center gap-10 pb-8 sm:pb-12">
        <div className="w-full flex items-center justify-center gap-12">
          {/* Səs (Mute/Unmute) */}
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={onToggleCallMute}
              aria-pressed={isCallMuted}
              aria-label={isCallMuted ? 'Səsi aç' : 'Səsi bağla'}
              className={`w-[74px] h-[74px] rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#a8b8ff] ${
                isCallMuted
                  ? 'bg-white text-[#0c1e26] shadow-[0_8px_20px_rgba(255,255,255,0.25)]'
                  : 'bg-white/15 hover:bg-white/22 text-white'
              }`}
            >
              {isCallMuted ? (
                <MicOff className="w-7 h-7" aria-hidden="true" />
              ) : (
                <Mic className="w-7 h-7" aria-hidden="true" />
              )}
            </button>
            <span className="font-body font-bold text-[17px] text-white">
              Səs
            </span>
          </div>

          {/* Dinamik (Speaker Toggle) */}
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={onToggleSpeaker}
              aria-pressed={isSpeakerOn}
              aria-label={isSpeakerOn ? 'Dinamiki söndür' : 'Dinamiki yandır'}
              className={`w-[74px] h-[74px] rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#a8b8ff] ${
                isSpeakerOn
                  ? 'bg-[#2b4bb8] text-white ring-2 ring-[#a8b8ff]/60 shadow-[0_8px_20px_rgba(30,64,175,0.45)]'
                  : 'bg-white/12 hover:bg-white/20 text-white/80'
              }`}
            >
              <Volume2 className="w-7 h-7" aria-hidden="true" />
            </button>
            <span className="font-body font-bold text-[17px] text-white">
              Dinamik
            </span>
          </div>
        </div>

        {/* Zəngi bitir (End Call) */}
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onEndCall}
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
