import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CircleAlert,
  Info,
  Menu,
  Phone,
} from 'lucide-react';
import {
  CallLogEntry,
  CharacterDefinition,
  CharacterId,
  clampCallRowSwipeLeft,
  filterCallLogs,
  getCharacterById,
  shouldTriggerCallRowSwipe,
} from '../engine/scenarios';
import { PoliceAvatar } from './PoliceAvatar';

interface PhoneLogScreenProps {
  logs: readonly CallLogEntry[];
  characters: readonly CharacterDefinition[];
  isLoopActive: boolean;
  onOpenSettings: () => void;
  onOpenDialpad: () => void;
  onCallCharacter: (characterId: CharacterId, number?: string) => void;
  onShowCharacterInfo: (characterId: CharacterId) => void;
}

interface SwipeableCallRowProps {
  entry: CallLogEntry;
  characters: readonly CharacterDefinition[];
  isExpanded: boolean;
  onToggleExpand: () => void;
  onCall: () => void;
  onShowInfo: () => void;
}

function SwipeableCallRow({
  entry,
  characters,
  isExpanded,
  onToggleExpand,
  onCall,
  onShowInfo,
}: SwipeableCallRowProps) {
  const character = getCharacterById(entry.characterId, characters);
  const isMissed = entry.direction === 'missed';

  const startXRef = useRef<number>(0);
  const startYRef = useRef<number>(0);
  const pointerDownRef = useRef<boolean>(false);
  const isHorizontalDragRef = useRef<boolean>(false);
  const offsetXRef = useRef<number>(0);

  const [offsetX, setOffsetX] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Do not start row swipe when pressing nested action buttons
    const target = e.target as HTMLElement;
    if (target.closest('button[data-row-action="true"]')) {
      return;
    }
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    pointerDownRef.current = true;
    isHorizontalDragRef.current = false;
    offsetXRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDownRef.current) return;
    const dx = e.clientX - startXRef.current;
    const dy = e.clientY - startYRef.current;

    if (!isHorizontalDragRef.current) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        isHorizontalDragRef.current = true;
        setIsDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
      } else if (Math.abs(dy) > 12) {
        pointerDownRef.current = false;
        return;
      } else {
        return;
      }
    }

    const clamped = clampCallRowSwipeLeft(dx, 136);
    offsetXRef.current = clamped;
    setOffsetX(clamped);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDownRef.current) return;
    pointerDownRef.current = false;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const draggedHorizontally = isHorizontalDragRef.current;
    const finalOffset = offsetXRef.current;
    isHorizontalDragRef.current = false;
    setIsDragging(false);
    offsetXRef.current = 0;
    setOffsetX(0);

    if (draggedHorizontally) {
      if (shouldTriggerCallRowSwipe(finalOffset, 72)) {
        onCall();
      }
      return;
    }

    onToggleExpand();
  };

  return (
    <li className="border-b border-white/8 last:border-b-0">
      <div className="relative overflow-hidden rounded-xl">
        {/* Green Reveal Background on Left Swipe */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#38b85b] flex items-center justify-end pr-5 rounded-xl"
          style={{
            opacity: offsetX < -8 ? Math.min(1, Math.abs(offsetX) / 72) : 0,
          }}
        >
          <div className="flex items-center gap-2 text-[#051b0b] font-display font-bold text-[15px]">
            <Phone className="w-4.5 h-4.5 fill-current" />
            <span>Zəng et</span>
          </div>
        </div>

        {/* Foreground Swipeable & Tappable Row */}
        <div
          data-testid={`call-log-row-${entry.id}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          style={{
            transform: `translateX(${offsetX}px)`,
          }}
          className={`relative bg-[#000000] flex items-center gap-3 py-3 px-1 touch-pan-y select-none ${
            isDragging ? '' : 'transition-transform duration-200 ease-out'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              // Click handled cleanly via keyboard or fallback if pointer events didn't fire
              if (e.detail === 0) {
                onToggleExpand();
              }
            }}
            aria-expanded={isExpanded}
            className="flex-1 min-w-0 flex items-center gap-3.5 text-left rounded-xl py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38b85b]"
          >
            <PoliceAvatar
              variant="list"
              sizeClass="w-11 h-11"
              avatarUrl={character.avatarUrl}
              alt={character.name}
            />

            <div className="flex-1 min-w-0">
              <div
                className={`text-[16px] font-medium leading-snug truncate ${
                  isMissed ? 'text-[#f28b82]' : 'text-white'
                }`}
              >
                {character.name}
              </div>

              <div className="flex items-center gap-1.5 text-[13px] text-[#8e9196] mt-0.5">
                {entry.direction === 'incoming' && (
                  <span
                    data-testid="call-icon-incoming"
                    aria-label="Gələn zəng"
                    className="inline-flex items-center justify-center w-4.5 h-4.5 rounded-full bg-[#3b82f6]/15 text-[#60a5fa] shrink-0"
                  >
                    <ArrowDown className="w-3.5 h-3.5 stroke-[2.6]" aria-hidden="true" />
                  </span>
                )}
                {entry.direction === 'outgoing' && (
                  <span
                    data-testid="call-icon-outgoing"
                    aria-label="Gedən zəng"
                    className="inline-flex items-center justify-center w-4.5 h-4.5 rounded-full bg-[#38b85b]/15 text-[#38b85b] shrink-0"
                  >
                    <ArrowUp className="w-3.5 h-3.5 stroke-[2.6]" aria-hidden="true" />
                  </span>
                )}
                {entry.direction === 'missed' && (
                  <span
                    data-testid="call-icon-missed"
                    aria-label="Cavabsız zəng"
                    className="inline-flex items-center justify-center w-4.5 h-4.5 rounded-full bg-[#ef4444]/15 text-[#ef4444] shrink-0"
                  >
                    <CircleAlert className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                  </span>
                )}
                <span className="truncate">
                  {entry.location} • {entry.number}
                </span>
              </div>
            </div>

            <span className="text-[13px] text-[#8e9196] whitespace-nowrap shrink-0">
              {entry.dateLabel}
            </span>
          </button>

          <button
            type="button"
            data-row-action="true"
            onClick={(e) => {
              e.stopPropagation();
              onShowInfo();
            }}
            aria-label={`${character.name} haqqında məlumat`}
            className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-[#9aa0a6] shrink-0"
          >
            <Info className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Expanded Action Bar on Row Tap */}
      {isExpanded && (
        <div
          data-testid={`call-row-actions-${entry.id}`}
          className="pb-3 pt-1 px-2 flex items-center justify-end gap-2 bg-[#0c0d10] rounded-b-xl"
        >
          <button
            type="button"
            data-row-action="true"
            data-testid={`call-row-button-${entry.id}`}
            onClick={onCall}
            className="h-11 px-5 rounded-full bg-[#38b85b] hover:bg-[#31a751] active:scale-95 text-[#051b0b] flex items-center gap-2 font-display font-bold text-[15px] whitespace-nowrap transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38b85b]"
          >
            <Phone className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Zəng et</span>
          </button>
        </div>
      )}
    </li>
  );
}

export function PhoneLogScreen({
  logs,
  characters,
  isLoopActive,
  onOpenSettings,
  onOpenDialpad,
  onCallCharacter,
  onShowCharacterInfo,
}: PhoneLogScreenProps) {
  const [filter, setFilter] = useState<'all' | 'missed'>('all');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const visibleLogs = filterCallLogs(logs, filter);

  return (
    <div
      data-testid="phone-log-screen"
      className="relative flex-1 flex flex-col bg-[#000000] text-white min-h-0 overflow-hidden"
    >
      {/* Top Header */}
      <header className="safe-top px-4 pb-3 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Ayarlar menyusunu aç"
            data-testid="hamburger-menu-button"
            className="relative w-11 h-11 -ml-1.5 rounded-full hover:bg-white/10 active:bg-white/15 flex items-center justify-center text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38b85b]"
          >
            <Menu className="w-6 h-6" aria-hidden="true" />
            {isLoopActive && (
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#38b85b]"
              />
            )}
          </button>

          <h1 className="font-display font-semibold text-[24px] leading-tight text-white">
            Telefon
          </h1>
        </div>
      </header>

      {/* Segmented Filter Pills: Hamısı / Cavabsız */}
      <div className="px-4 pb-3 shrink-0">
        <div
          role="tablist"
          aria-label="Zəng tarixçəsi filtri"
          className="w-full bg-[#202124] rounded-full p-1 grid grid-cols-2 gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            onClick={() => setFilter('all')}
            className={`h-9 rounded-full text-[14px] font-semibold transition-colors ${
              filter === 'all'
                ? 'bg-[#383a3f] text-white'
                : 'text-[#9aa0a6] hover:text-white'
            }`}
          >
            Hamısı
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'missed'}
            onClick={() => setFilter('missed')}
            className={`h-9 rounded-full text-[14px] font-semibold transition-colors ${
              filter === 'missed'
                ? 'bg-[#383a3f] text-white'
                : 'text-[#9aa0a6] hover:text-white'
            }`}
          >
            Cavabsız
          </button>
        </div>
      </div>

      {/* Call History List */}
      <div className="flex-1 overflow-y-auto px-4 pb-24">
        {visibleLogs.length === 0 ? (
          <div className="py-16 text-center text-[#8e9196] text-[15px]">
            Cavabsız zəng yoxdur
          </div>
        ) : (
          <ul>
            {visibleLogs.map((entry) => (
              <SwipeableCallRow
                key={entry.id}
                entry={entry}
                characters={characters}
                isExpanded={expandedRowId === entry.id}
                onToggleExpand={() =>
                  setExpandedRowId((prev) =>
                    prev === entry.id ? null : entry.id
                  )
                }
                onCall={() => onCallCharacter(entry.characterId, entry.number)}
                onShowInfo={() => onShowCharacterInfo(entry.characterId)}
              />
            ))}
          </ul>
        )}
      </div>

      {/* Floating Green Dialpad FAB */}
      <button
        type="button"
        onClick={onOpenDialpad}
        data-testid="open-dialpad-fab"
        aria-label="Klaviatura aç"
        className="absolute bottom-5 right-5 w-15 h-15 rounded-full bg-[#38b85b] hover:bg-[#31a751] active:scale-95 text-white shadow-[0_8px_24px_rgba(56,184,91,0.4)] flex items-center justify-center transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#38b85b]/50"
      >
        <svg
          viewBox="0 0 24 24"
          className="w-7 h-7 fill-current"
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
      </button>
    </div>
  );
}
