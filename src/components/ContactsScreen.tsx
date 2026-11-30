import { Menu, Plus } from 'lucide-react';
import {
  CharacterDefinition,
  CharacterId,
} from '../engine/scenarios';
import { PoliceAvatar } from './PoliceAvatar';

interface ContactsScreenProps {
  characters: readonly CharacterDefinition[];
  isLoopActive: boolean;
  onOpenSettings: () => void;
  onSelectCharacter: (characterId: CharacterId) => void;
}

const ALPHABET_RAIL = [
  '#',
  'A',
  'B',
  'D',
  'F',
  'H',
  'İ',
  'K',
  'M',
  'P',
  'R',
  'S',
  'Ş',
  'T',
  'V',
  'Y',
  'Z',
];

function groupCharactersByInitial(
  characters: readonly CharacterDefinition[]
): [string, CharacterDefinition[]][] {
  const map = new Map<string, CharacterDefinition[]>();
  const sorted = [...characters].sort((a, b) => a.name.localeCompare(b.name, 'az'));
  for (const char of sorted) {
    const letter = char.name.charAt(0).toUpperCase();
    const list = map.get(letter) ?? [];
    list.push(char);
    map.set(letter, list);
  }
  return Array.from(map.entries());
}

export function ContactsScreen({
  characters,
  isLoopActive,
  onOpenSettings,
  onSelectCharacter,
}: ContactsScreenProps) {
  const sections = groupCharactersByInitial(characters);
  const activeInitials = new Set(sections.map(([letter]) => letter));

  return (
    <div
      data-testid="contacts-screen"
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
            Əlaqələr
          </h1>
        </div>
      </header>

      {/* Alphabetical Contacts List — Strictly Defined Characters Only */}
      <div className="relative flex-1 overflow-y-auto px-4 pr-8 pb-24">
        {sections.map(([letter, chars]) => (
          <div key={letter} className="pt-2">
            <div className="pb-1 text-[14px] font-semibold text-[#9aa0a6]">
              {letter}
            </div>
            <div className="divide-y divide-white/10">
              {chars.map((char) => (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => onSelectCharacter(char.id)}
                  data-testid={`contact-${char.id}-row`}
                  className="w-full py-3.5 flex items-center gap-4 text-left hover:bg-white/5 active:bg-white/10 rounded-xl px-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38b85b]"
                >
                  <PoliceAvatar
                    variant="list"
                    sizeClass="w-12 h-12"
                    avatarUrl={char.avatarUrl}
                    alt={char.name}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-[17px] font-medium text-white">
                      {char.name}
                    </div>
                    <div className="text-[13px] text-[#9aa0a6] mt-0.5">
                      {char.number}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Right-Edge Alphabet Index Rail */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-1.5 top-24 bottom-24 flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-[#6b7280] select-none"
      >
        {ALPHABET_RAIL.map((char) => (
          <span
            key={char}
            className={
              activeInitials.has(char)
                ? 'w-4 h-4 rounded-full bg-[#38b85b] text-black flex items-center justify-center font-bold'
                : ''
            }
          >
            {char}
          </span>
        ))}
      </div>

      {/* Floating Green Quick-Open Button */}
      {characters[0] && (
        <button
          type="button"
          onClick={() => onSelectCharacter(characters[0].id)}
          aria-label={`${characters[0].name} əlaqəsini aç`}
          className="absolute bottom-5 right-5 w-14 h-14 rounded-full bg-[#38b85b] hover:bg-[#31a751] active:scale-95 text-white shadow-[0_8px_24px_rgba(56,184,91,0.4)] flex items-center justify-center transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#38b85b]/50"
        >
          <Plus className="w-7 h-7 stroke-[2.4]" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
