/** Widths the built-in image optimizer serves (Next.js default imageSizes + deviceSizes). */
const OPTIMIZER_WIDTHS = [64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920];

/**
 * A smaller, modern-format version of a picture, sized for where it is shown.
 * `width` is the widest the picture is displayed, in device pixels (about twice its CSS width).
 *
 * - Pictures uploaded in admin (Sanity CDN) are resized by the CDN.
 * - Pictures in /public go through the site's image optimizer.
 * - Anything else (other hosts, SVG, data URLs) is returned unchanged.
 */
export function sized(url: string | undefined | null, width: number): string {
  if (!url) return '';
  if (url.startsWith('https://cdn.sanity.io/images/')) {
    return url.includes('?') ? url : `${url}?w=${Math.round(width)}&fit=max&auto=format&q=75`;
  }
  if (url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/_next/') && !/\.svg$/i.test(url)) {
    const w = OPTIMIZER_WIDTHS.find((x) => x >= width) ?? OPTIMIZER_WIDTHS[OPTIMIZER_WIDTHS.length - 1];
    return `/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=75`;
  }
  return url;
}
