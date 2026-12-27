/** Pictures drawn for the tracking page. Everyone else there uses their usual logo or hero. */
const TRACKING_PICTURES: Record<string, string> = {
  '/assets/merchants/mcgyver/logo.png': '/assets/donation/mcgyver.svg',
  '/assets/charities/learning/logo.png': '/assets/donation/learning-foundation.svg',
  '/assets/campaigns/books/hero.jpg': '/assets/donation/tracking-hero.jpg',
};

export function trackingPicture(
  path: 'merchants' | 'charities' | 'campaigns',
  slug: string,
  picture: 'logo.png' | 'hero.jpg',
) {
  const usual = `/assets/${path}/${slug}/${picture}`;
  return TRACKING_PICTURES[usual] ?? usual;
}
