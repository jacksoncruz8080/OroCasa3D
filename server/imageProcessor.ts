import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

export type ImageThumbVariant = 'card' | 'avatar';

export const THUMB_SPECS: Record<
  ImageThumbVariant,
  { maxWidth: number; maxHeight: number; quality: number }
> = {
  // 800px WebP keeps furniture textures sharp on desktop & Retina while dropping 5-15MB originals to ~40-90KB
  card: { maxWidth: 800, maxHeight: 800, quality: 84 },
  // 360px WebP stays crisp inside circular avatars even at 250% framing zoom (~15-35KB)
  avatar: { maxWidth: 360, maxHeight: 360, quality: 84 },
};

const PROCESSABLE_EXTS = new Set(['.jpg', '.jpeg', '.jfif', '.png', '.webp', '.avif', '.bmp']);

const inFlightGenerations = new Map<string, Promise<string | null>>();

export function isProcessableRasterImage(fileName: string): boolean {
  const ext = path.extname(fileName).toLowerCase();
  return PROCESSABLE_EXTS.has(ext);
}

export function isValidThumbVariant(value: unknown): value is ImageThumbVariant {
  return value === 'card' || value === 'avatar';
}

export function getThumbOutputPath(thumbsDir: string, cacheKey: string, variant: ImageThumbVariant): string {
  const safeKey = cacheKey.replace(/[^a-zA-Z0-9._-]/g, '_');
  return path.join(thumbsDir, `${variant}_${safeKey}.webp`);
}

export async function ensureThumbnail(
  sourcePath: string,
  cacheKey: string,
  variant: ImageThumbVariant,
  thumbsDir: string
): Promise<string | null> {
  if (!isProcessableRasterImage(sourcePath)) {
    return null;
  }
  if (!fs.existsSync(sourcePath)) {
    return null;
  }

  if (!fs.existsSync(thumbsDir)) {
    fs.mkdirSync(thumbsDir, { recursive: true });
  }

  const outPath = getThumbOutputPath(thumbsDir, cacheKey, variant);
  if (fs.existsSync(outPath)) {
    try {
      const srcStat = fs.statSync(sourcePath);
      const outStat = fs.statSync(outPath);
      if (outStat.size > 0 && outStat.mtimeMs >= srcStat.mtimeMs) {
        return outPath;
      }
    } catch {
      // fall through and regenerate
    }
  }

  const flightKey = `${variant}:${outPath}`;
  const existingJob = inFlightGenerations.get(flightKey);
  if (existingJob) {
    return existingJob;
  }

  const spec = THUMB_SPECS[variant];
  const job = (async () => {
    try {
      const tempPath = `${outPath}.${process.pid}.${Date.now()}.tmp`;
      await sharp(sourcePath)
        .rotate() // respect EXIF orientation from smartphones
        .resize({
          width: spec.maxWidth,
          height: spec.maxHeight,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: spec.quality, effort: 4 })
        .toFile(tempPath);

      fs.renameSync(tempPath, outPath);
      return outPath;
    } catch (err) {
      console.error(`[ImageProcessor] Failed to generate ${variant} thumbnail for ${cacheKey}:`, err);
      return null;
    } finally {
      inFlightGenerations.delete(flightKey);
    }
  })();

  inFlightGenerations.set(flightKey, job);
  return job;
}

export async function generateAllThumbnailsForUpload(
  originalPath: string,
  fileName: string,
  thumbsDir: string
): Promise<{ card: boolean; avatar: boolean }> {
  if (!isProcessableRasterImage(fileName)) {
    return { card: false, avatar: false };
  }

  const [cardPath, avatarPath] = await Promise.all([
    ensureThumbnail(originalPath, fileName, 'card', thumbsDir),
    ensureThumbnail(originalPath, fileName, 'avatar', thumbsDir),
  ]);

  return {
    card: Boolean(cardPath),
    avatar: Boolean(avatarPath),
  };
}
