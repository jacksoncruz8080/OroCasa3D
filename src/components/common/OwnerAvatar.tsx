import React, { useEffect, useState } from 'react';
import type { AvatarPosition } from '../../types/index.ts';
import { getThumbnailUrl } from '../../lib/imageUtils.ts';

export const DEFAULT_AVATAR_POSITION: AvatarPosition = {
  x: 50,
  y: 50,
  scale: 1,
};

export function getOwnerInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

export function normalizeAvatarPosition(pos?: AvatarPosition | null): AvatarPosition {
  if (!pos) return DEFAULT_AVATAR_POSITION;
  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
  return {
    x: Number.isFinite(pos.x) ? clamp(pos.x, 0, 100) : 50,
    y: Number.isFinite(pos.y) ? clamp(pos.y, 0, 100) : 50,
    scale: Number.isFinite(pos.scale) ? clamp(pos.scale, 1, 2.5) : 1,
  };
}

interface OwnerAvatarProps {
  name: string;
  photoUrl?: string | null;
  photoPosition?: AvatarPosition | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<OwnerAvatarProps['size']>, { box: string; text: string }> = {
  xs: { box: 'w-7 h-7', text: 'text-[10px]' },
  sm: { box: 'w-9 h-9', text: 'text-xs' },
  md: { box: 'w-10 h-10', text: 'text-xs' },
  lg: { box: 'w-16 h-16', text: 'text-xl' },
  xl: { box: 'w-24 h-24', text: 'text-2xl' },
};

export const OwnerAvatar: React.FC<OwnerAvatarProps> = ({
  name,
  photoUrl,
  photoPosition,
  size = 'sm',
  className = '',
}) => {
  const cleanUrl = (photoUrl || '').trim();
  const displayUrl = getThumbnailUrl(cleanUrl, 'avatar');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [displayUrl]);

  const pos = normalizeAvatarPosition(photoPosition);
  const { box, text } = SIZE_CLASSES[size];

  return (
    <div
      className={`${box} rounded-full bg-[#EFECE6] border border-[#D9D1C5] overflow-hidden flex items-center justify-center shrink-0 relative ${className}`}
    >
      {displayUrl && !imgFailed ? (
        <img
          src={displayUrl}
          alt={name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImgFailed(true)}
          style={{
            objectFit: 'cover',
            objectPosition: `${pos.x}% ${pos.y}%`,
            transform: pos.scale !== 1 ? `scale(${pos.scale})` : undefined,
            transformOrigin: `${pos.x}% ${pos.y}%`,
          }}
          className="w-full h-full select-none pointer-events-none"
        />
      ) : (
        <span className={`${text} font-serif text-[#242424] font-semibold select-none`}>
          {getOwnerInitials(name)}
        </span>
      )}
    </div>
  );
};
