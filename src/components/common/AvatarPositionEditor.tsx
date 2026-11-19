import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Move, RotateCcw, Trash2, Upload, ZoomIn, ZoomOut } from 'lucide-react';
import type { AvatarPosition } from '../../types/index.ts';
import { DEFAULT_AVATAR_POSITION, getOwnerInitials, normalizeAvatarPosition } from './OwnerAvatar.tsx';

interface AvatarPositionEditorProps {
  label?: string;
  ownerName: string;
  photoUrl: string;
  position?: AvatarPosition | null;
  onPhotoUrlChange: (url: string) => void;
  onPositionChange: (pos: AvatarPosition) => void;
  onUploadFile?: (file: File) => void | Promise<void>;
  isUploading?: boolean;
  helperText?: string;
}

export const AvatarPositionEditor: React.FC<AvatarPositionEditorProps> = ({
  label = 'Foto do Arquiteto / Vendedor (opcional)',
  ownerName,
  photoUrl,
  position,
  onPhotoUrlChange,
  onPositionChange,
  onUploadFile,
  isUploading = false,
  helperText,
}) => {
  const cleanUrl = photoUrl.trim();
  const pos = normalizeAvatarPosition(position);

  const circleRef = useRef<HTMLDivElement | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  const [imgFailed, setImgFailed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [axisHint, setAxisHint] = useState<string | null>(null);

  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    scale: number;
    diameter: number;
  } | null>(null);

  useEffect(() => {
    setImgFailed(false);
    setAxisHint(null);
  }, [cleanUrl]);

  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

  const getCoverDimensions = (diameter: number) => {
    const ratio = naturalSize.w > 0 && naturalSize.h > 0 ? naturalSize.w / naturalSize.h : 1;
    if (ratio >= 1) {
      return { w0: diameter * ratio, h0: diameter };
    }
    return { w0: diameter, h0: diameter / ratio };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cleanUrl || imgFailed) return;
    e.preventDefault();
    e.stopPropagation();

    const rect = circleRef.current?.getBoundingClientRect();
    const diameter = rect?.width || 104;
    const { w0, h0 } = getCoverDimensions(diameter);

    let effectiveScale = pos.scale;
    const slackX = effectiveScale * w0 - diameter;
    const slackY = effectiveScale * h0 - diameter;

    // If photo is nearly square at 100%, gently bump zoom so dragging immediately works in all directions
    if (slackX < 3 && slackY < 3 && effectiveScale < 1.25) {
      effectiveScale = 1.25;
      onPositionChange({ x: pos.x, y: pos.y, scale: effectiveScale });
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture not supported
    }

    setIsDragging(true);
    setAxisHint(null);
    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: pos.x,
      startY: pos.y,
      scale: effectiveScale,
      diameter,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();

    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;

    const { w0, h0 } = getCoverDimensions(drag.diameter);
    const slackX = drag.scale * w0 - drag.diameter;
    const slackY = drag.scale * h0 - drag.diameter;

    let nextX = drag.startX;
    let nextY = drag.startY;

    if (slackX > 1) {
      nextX = clamp(drag.startX - (dx / slackX) * 100, 0, 100);
    } else if (Math.abs(dx) > 12) {
      setAxisHint('Aumente um pouco o zoom para mover para os lados.');
    }

    if (slackY > 1) {
      nextY = clamp(drag.startY - (dy / slackY) * 100, 0, 100);
    } else if (Math.abs(dy) > 12) {
      setAxisHint('Aumente um pouco o zoom para mover para cima ou para baixo.');
    }

    onPositionChange({
      x: Math.round(nextX * 10) / 10,
      y: Math.round(nextY * 10) / 10,
      scale: drag.scale,
    });
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      dragRef.current = null;
      setIsDragging(false);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!cleanUrl || imgFailed) return;
    e.preventDefault();
    e.stopPropagation();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    const nextScale = Math.round(clamp(pos.scale + delta, 1, 2.5) * 100) / 100;
    setAxisHint(null);
    onPositionChange({ ...pos, scale: nextScale });
  };

  const updateScale = (nextScale: number) => {
    const clamped = Math.round(clamp(nextScale, 1, 2.5) * 100) / 100;
    setAxisHint(null);
    onPositionChange({ ...pos, scale: clamped });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadFile) return;
    await onUploadFile(file);
    e.target.value = '';
  };

  const hasPhoto = Boolean(cleanUrl && !imgFailed);
  const isCustomPositioned =
    Math.abs(pos.x - 50) > 0.5 || Math.abs(pos.y - 50) > 0.5 || Math.abs(pos.scale - 1) > 0.01;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block uppercase text-xs tracking-wider text-[#5A5752] font-medium">
          {label}
        </label>
        {cleanUrl && (
          <button
            type="button"
            onClick={() => {
              onPhotoUrlChange('');
              onPositionChange(DEFAULT_AVATAR_POSITION);
              setAxisHint(null);
            }}
            className="text-xs text-red-700 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remover foto</span>
          </button>
        )}
      </div>

      <div className="p-3.5 bg-[#F7F6F2] border border-[#D9D1C5]/80 rounded space-y-3">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
          {/* Interactive Circular Frame */}
          <div className="flex flex-col items-center gap-1.5 shrink-0">
            <div className="relative">
              <div
                ref={circleRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                onWheel={handleWheel}
                title={hasPhoto ? 'Arraste para reposicionar o rosto na bolinha' : undefined}
                className={`w-24 h-24 rounded-full bg-[#EFECE6] border-2 overflow-hidden flex items-center justify-center relative select-none touch-none transition-colors ${
                  hasPhoto
                    ? isDragging
                      ? 'border-[#A58A60] cursor-grabbing ring-2 ring-[#A58A60]/30'
                      : 'border-[#D9D1C5] hover:border-[#A58A60] cursor-grab'
                    : 'border-[#D9D1C5]'
                }`}
              >
                {hasPhoto ? (
                  <>
                    <img
                      src={cleanUrl}
                      alt={ownerName}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      onLoad={(e) => {
                        const img = e.currentTarget;
                        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                          setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
                        }
                      }}
                      onError={() => setImgFailed(true)}
                      style={{
                        objectFit: 'cover',
                        objectPosition: `${pos.x}% ${pos.y}%`,
                        transform: pos.scale !== 1 ? `scale(${pos.scale})` : undefined,
                        transformOrigin: `${pos.x}% ${pos.y}%`,
                      }}
                      className="w-full h-full select-none pointer-events-none"
                    />
                    {/* Alignment crosshair while dragging */}
                    {isDragging && (
                      <div className="pointer-events-none absolute inset-0">
                        <div className="absolute inset-x-0 top-1/2 h-px bg-white/60" />
                        <div className="absolute inset-y-0 left-1/2 w-px bg-white/60" />
                      </div>
                    )}
                  </>
                ) : (
                  <span className="font-serif text-2xl text-[#242424] font-semibold select-none">
                    {getOwnerInitials(ownerName)}
                  </span>
                )}
              </div>

              {hasPhoto && (
                <div
                  className="pointer-events-none absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#242424] text-white border-2 border-[#F7F6F2] flex items-center justify-center shadow-xs"
                  aria-hidden="true"
                >
                  <Move className="w-3 h-3" />
                </div>
              )}
            </div>

            <span className="text-[11px] text-[#5A5752] text-center">
              {hasPhoto ? 'Arraste para ajustar' : 'Prévia na bolinha'}
            </span>
          </div>

          {/* Right Controls: URL + Upload + Zoom + Center */}
          <div className="flex-1 w-full space-y-2.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={photoUrl}
                onChange={(e) => {
                  onPhotoUrlChange(e.target.value);
                  if (!e.target.value.trim()) {
                    onPositionChange(DEFAULT_AVATAR_POSITION);
                  }
                }}
                placeholder="Cole uma URL ou envie uma foto (opcional)"
                className="flex-1 min-w-0 p-2 bg-white border border-[#D9D1C5] rounded text-[#242424] text-sm"
              />
              {onUploadFile && (
                <label className="px-3 py-2 bg-[#242424] hover:bg-[#A58A60] text-white rounded flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors text-xs uppercase tracking-wider font-medium">
                  {isUploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{isUploading ? 'Enviando...' : 'Enviar'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isUploading}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {hasPhoto ? (
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateScale(pos.scale - 0.1)}
                    disabled={pos.scale <= 1}
                    className="p-1.5 rounded border border-[#D9D1C5] bg-white hover:border-[#242424] text-[#242424] disabled:opacity-35 cursor-pointer"
                    title="Diminuir zoom"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={2.5}
                    step={0.05}
                    value={pos.scale}
                    onChange={(e) => updateScale(Number(e.target.value))}
                    aria-label="Zoom da foto na bolinha"
                    className="flex-1 accent-[#8C734B] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => updateScale(pos.scale + 0.1)}
                    disabled={pos.scale >= 2.5}
                    className="p-1.5 rounded border border-[#D9D1C5] bg-white hover:border-[#242424] text-[#242424] disabled:opacity-35 cursor-pointer"
                    title="Aumentar zoom"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-mono text-[#5A5752] w-11 text-right tabular-nums">
                    {Math.round(pos.scale * 100)}%
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A5752]">
                  <span>
                    {axisHint || 'Clique e arraste na bolinha para enquadrar o rosto.'}
                  </span>
                  {isCustomPositioned && (
                    <button
                      type="button"
                      onClick={() => {
                        onPositionChange(DEFAULT_AVATAR_POSITION);
                        setAxisHint(null);
                      }}
                      className="text-[#8C734B] hover:text-[#242424] font-medium flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Centralizar</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#5A5752] leading-relaxed">
                {helperText ||
                  'Se deixar sem foto, a bolinha ao lado do nome exibirá as iniciais do responsável.'}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
