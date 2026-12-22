/**
 * Absolute URL on the public demo site, for links that leave the page
 * (receipt QR codes, printed receipts).
 *
 * Uses NEXT_PUBLIC_DEMO_URL when set. On a Vercel deployment without it
 * (such as a preview), falls back to that deployment's own URL. Otherwise
 * returns the path alone, which resolves against the current origin.
 */
export function publicDemoUrl(path: string) {
  const base =
    process.env.NEXT_PUBLIC_DEMO_URL ||
    (process.env.NEXT_PUBLIC_VERCEL_URL ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}` : '');
  return `${base.replace(/\/+$/, '')}${path}`;
}
