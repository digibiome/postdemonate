/** Checked in order: Edge, Opera and Samsung Internet also call themselves Chrome, and all but Firefox claim Safari. */
const BROWSERS: [RegExp, string][] = [
  [/Edg(e|A|iOS)?\//, 'Edge'],
  [/OPR\//, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/(Firefox|FxiOS)\//, 'Firefox'],
  [/(Chrome|CriOS)\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];

const DEVICES: [RegExp, string][] = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Macintosh/, 'Mac'],
  [/Windows/, 'Windows'],
  [/CrOS/, 'Chromebook'],
  [/Linux/, 'Linux'],
];

const MAX_NAME_LENGTH = 40;

/** Names a browser for its owner, such as "Safari on Mac". */
export function browserName(userAgent: string, maxTouchPoints = 0) {
  const match = (list: [RegExp, string][]) =>
    list.find(([pattern]) => pattern.test(userAgent))?.[1];
  const device = match(DEVICES);
  // iPads ask for desktop pages by default and then report themselves as a Mac.
  const place = device === 'Mac' && maxTouchPoints > 1 ? 'iPad' : device;
  // A site opened from the iPhone or iPad Home Screen leaves "Safari" out of its user agent.
  const browser =
    match(BROWSERS) ?? (place === 'iPhone' || place === 'iPad' ? 'Safari' : 'Browser');
  return place ? `${browser} on ${place}` : browser;
}

/** Reads a browser name sent by the page. Only its owner ever sees it. */
export function parseBrowserName(value: unknown) {
  if (typeof value !== 'string') return undefined;
  return value.trim().slice(0, MAX_NAME_LENGTH) || undefined;
}
