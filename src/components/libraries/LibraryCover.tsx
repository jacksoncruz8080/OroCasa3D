import React, { useEffect, useState } from 'react';
import { getThumbnailUrl } from '../../lib/imageUtils.ts';

interface LibraryCoverProps {
  coverImage?: string | null;
  previewImages?: string[];
  ownerName?: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  hoverZoom?: boolean;
}

const ARCHITECTURAL_BG_PALETTE = [
  '#E8E1D5',
  '#E2DBD0',
  '#DFD6C7',
  '#E6DFD3',
  '#DDD5C8',
  '#E5DDD2',
];

function getInitials(name?: string): string {
  const cleaned = (name || '').trim();
  if (!cleaned) return 'OC';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function getToneForOwner(name?: string): string {
  const key = (name || 'ORO CASA').trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return ARCHITECTURAL_BG_PALETTE[hash % ARCHITECTURAL_BG_PALETTE.length];
}

export const LibraryCover: React.FC<LibraryCoverProps> = ({
  coverImage,
  previewImages,
  ownerName,
  alt,
  size = 'md',
  hoverZoom = false,
}) => {
  const [coverFailed, setCoverFailed] = useState(false);

  const trimmedCover = (coverImage || '').trim();

  useEffect(() => {
    setCoverFailed(false);
  }, [trimmedCover]);

  const zoomClass = hoverZoom
    ? 'group-hover:scale-105 transition-transform duration-500'
    : '';

  const resolveSrc = (url: string) => (size === 'lg' ? url : getThumbnailUrl(url, 'card'));
  const imgLoading = size === 'lg' ? 'eager' : 'lazy';

  // 1. User-selected cover image
  if (trimmedCover && !coverFailed) {
    return (
      <img
        src={resolveSrc(trimmedCover)}
        alt={alt}
        loading={imgLoading}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setCoverFailed(true)}
        className={`w-full h-full object-cover ${zoomClass}`}
      />
    );
  }

  // 2. Automatic collage grid from the library's catalog product images
  const validPreviews = (previewImages || [])
    .map((u) => (typeof u === 'string' ? u.trim() : ''))
    .filter(Boolean)
    .slice(0, 4);

  if (validPreviews.length > 0) {
    if (validPreviews.length === 1) {
      return (
        <img
          src={resolveSrc(validPreviews[0])}
          alt={alt}
          loading={imgLoading}
          decoding="async"
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover ${zoomClass}`}
        />
      );
    }

    const gapClass = size === 'sm' ? 'gap-[1px]' : 'gap-0.5';

    if (validPreviews.length === 2) {
      return (
        <div
          className={`w-full h-full grid grid-cols-2 ${gapClass} bg-[#D9D1C5]/60 ${zoomClass}`}
        >
          {validPreviews.map((src, idx) => (
            <div key={`${src}-${idx}`} className="w-full h-full overflow-hidden bg-[#EFECE6]">
              <img
                src={getThumbnailUrl(src, 'card')}
                alt={`${alt} - foto ${idx + 1}`}
                loading={imgLoading}
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      );
    }

    if (validPreviews.length === 3) {
      return (
        <div
          className={`w-full h-full grid grid-cols-2 grid-rows-2 ${gapClass} bg-[#D9D1C5]/60 ${zoomClass}`}
        >
          <div className="row-span-2 w-full h-full overflow-hidden bg-[#EFECE6]">
            <img
              src={getThumbnailUrl(validPreviews[0], 'card')}
              alt={`${alt} - foto 1`}
              loading={imgLoading}
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          {validPreviews.slice(1, 3).map((src, idx) => (
            <div key={`${src}-${idx + 1}`} className="w-full h-full overflow-hidden bg-[#EFECE6]">
              <img
                src={getThumbnailUrl(src, 'card')}
                alt={`${alt} - foto ${idx + 2}`}
                loading={imgLoading}
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      );
    }

    return (
      <div
        className={`w-full h-full grid grid-cols-2 grid-rows-2 ${gapClass} bg-[#D9D1C5]/60 ${zoomClass}`}
      >
        {validPreviews.slice(0, 4).map((src, idx) => (
          <div key={`${src}-${idx}`} className="w-full h-full overflow-hidden bg-[#EFECE6]">
            <img
              src={getThumbnailUrl(src, 'card')}
              alt={`${alt} - foto ${idx + 1}`}
              loading={imgLoading}
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        ))}
      </div>
    );
  }

  // 3. Empty state: solid architectural color background + owner's initials
  const initials = getInitials(ownerName);
  const bgColor = getToneForOwner(ownerName);

  if (size === 'sm') {
    return (
      <div
        style={{ backgroundColor: bgColor }}
        className="w-full h-full flex items-center justify-center border border-[#D9D1C5]/60"
        aria-label={alt}
      >
        <span className="font-serif text-xs font-semibold text-[#242424] tracking-wider select-none">
          {initials}
        </span>
      </div>
    );
  }

  const badgeClasses =
    size === 'lg'
      ? 'w-24 h-24 text-3xl'
      : 'w-16 h-16 text-2xl';

  return (
    <div
      style={{ backgroundColor: bgColor }}
      className="w-full h-full flex items-center justify-center"
      aria-label={alt}
    >
      <div
        className={`${badgeClasses} rounded-full bg-[#F7F6F2]/90 border border-[#D9D1C5] flex items-center justify-center shadow-2xs`}
      >
        <span className="font-serif font-semibold text-[#242424] tracking-wider select-none">
          {initials}
        </span>
      </div>
    </div>
  );
};
