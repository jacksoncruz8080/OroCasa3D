export type ImageVariant = 'card' | 'avatar';

const SKIP_THUMB_EXT_REGEX = /\.(svg|gif)(\?.*)?$/i;

/**
 * Returns the optimized WebP thumbnail URL for local/uploaded images while leaving
 * original full-resolution URLs intact for detail views and external links untouched.
 */
export function getThumbnailUrl(
  url: string | null | undefined,
  variant: ImageVariant = 'card'
): string {
  const clean = (url || '').trim();
  if (!clean) return '';

  // Never alter data URIs, blob URLs, external HTTP URLs, SVGs, or animated GIFs
  if (
    clean.startsWith('data:') ||
    clean.startsWith('blob:') ||
    clean.startsWith('http://') ||
    clean.startsWith('https://') ||
    SKIP_THUMB_EXT_REGEX.test(clean)
  ) {
    return clean;
  }

  // Uploaded server images: /uploads/images/<fileName> -> /uploads/images/<fileName>?variant=card|avatar
  if (clean.startsWith('/uploads/images/')) {
    const [basePath, queryStr] = clean.split('?');
    const params = new URLSearchParams(queryStr || '');
    params.set('variant', variant);
    return `${basePath}?${params.toString()}`;
  }

  // Bundled local catalog images: /src/assets/images/... or /assets/... -> /api/thumb?src=...&variant=...
  if (clean.startsWith('/src/assets/images/') || clean.startsWith('/assets/')) {
    return `/api/thumb?src=${encodeURIComponent(clean)}&variant=${variant}`;
  }

  return clean;
}
