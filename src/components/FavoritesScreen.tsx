import { Menu, Phone, Star } from 'lucide-react';
import { CharacterDefinition, CharacterId } from '../engine/scenarios';
import { PoliceAvatar } from './PoliceAvatar';

interface FavoritesScreenProps {
  characters: readonly CharacterDefinition[];
  isLoopActive: boolean;
  onOpenSettings: () => void;
  onCallCharacter: (characterId: CharacterId, number?: string) => void;
}

export function FavoritesScreen({
  characters,
  isLoopActive,
  onOpenSettings,
  onCallCharacter,
}: FavoritesScreenProps) {
  const favorites = characters.filter((c) => c.isFavorite);

  return (
    <div
      data-testid="favorites-screen"
      className="flex-1 flex flex-col bg-[#000000] text-white min-h-0 overflow-hidden"
    >
      {/* Top Header */}
      <header className="safe-top px-4 pb-4 flex items-center justify-between gap-3 shrink-0">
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
            Sevimlilər
          </h1>
        </div>
      </header>

      {/* Favorite Contacts List */}
      <div className="flex-1 overflow-y-auto px-4 pb-8 flex flex-col gap-3">
        {favorites.map((char) => (
          <div
            key={char.id}
            className="rounded-3xl bg-[#16171a] border border-white/10 p-5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4 min-w-0">
              <PoliceAvatar
                variant="list"
                sizeClass="w-16 h-16"
                avatarUrl={char.avatarUrl}
                alt={char.name}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display font-bold text-[20px] text-white">
                    {char.name}
                  </span>
                  <Star
                    className="w-4 h-4 text-[#f59e0b] fill-current shrink-0"
                    aria-hidden="true"
                  />
                </div>
                <div className="text-[14px] text-[#9aa0a6] mt-0.5">
                  Mobil • {char.number}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onCallCharacter(char.id, char.number)}
              data-testid={`favorite-call-${char.id}`}
              aria-label={`${char.name} zəng et`}
              className="h-12 px-5 rounded-full bg-[#38b85b] hover:bg-[#31a751] active:scale-95 text-[#051b0b] flex items-center gap-2 font-display font-bold text-[15px] whitespace-nowrap shrink-0 transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#38b85b]/50"
            >
              <Phone className="w-4.5 h-4.5 fill-current" aria-hidden="true" />
              <span>Zəng et</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
