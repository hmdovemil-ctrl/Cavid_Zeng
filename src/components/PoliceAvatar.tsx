import { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { POLICE_AVATAR_URL } from '../engine/scenarios';

interface PoliceAvatarProps {
  variant: 'list' | 'call';
  sizeClass?: string;
  avatarUrl?: string;
  alt?: string;
}

export function PoliceAvatar({
  variant,
  sizeClass,
  avatarUrl = POLICE_AVATAR_URL,
  alt = 'Polis',
}: PoliceAvatarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  const isDefaultPolicePhoto = avatarUrl === POLICE_AVATAR_URL;
  const hasValidImage = Boolean(avatarUrl) && !imgError;
  const initialLetter = alt.trim().charAt(0).toUpperCase();

  if (variant === 'list') {
    return (
      <div
        className={`relative overflow-hidden rounded-full bg-[#1e293b] border border-white/15 shrink-0 ${
          sizeClass ?? 'w-11 h-11'
        }`}
      >
        {hasValidImage ? (
          <img
            src={avatarUrl}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`w-full h-full object-cover object-top select-none pointer-events-none ${
              isDefaultPolicePhoto ? 'scale-[1.4] origin-[50%_4%]' : ''
            }`}
            draggable={false}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#1e40af] text-white font-display font-bold text-[16px]">
            {initialLetter || <Shield className="w-5 h-5" aria-hidden="true" />}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-full bg-[#e2f2ff] border-4 border-white/85 shadow-[0_10px_30px_rgba(0,0,0,0.45),inset_0_0_20px_rgba(14,35,68,0.18)] ${
        sizeClass ?? 'w-40 h-40 sm:w-44 sm:h-44'
      }`}
    >
      {hasValidImage ? (
        <img
          src={avatarUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover object-top select-none pointer-events-none ${
            isDefaultPolicePhoto ? 'scale-[1.24] origin-[50%_5%]' : ''
          }`}
          draggable={false}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-[#1e40af] text-white font-display font-bold text-[44px]">
          {initialLetter || <Shield className="w-16 h-16" aria-hidden="true" />}
        </div>
      )}
    </div>
  );
}
