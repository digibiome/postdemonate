import type { Metadata } from 'next';

/**
 * The name iPhones and iPads suggest when someone saves the site to their home screen. Only the
 * name: how the saved site opens is up to `app/manifest.json`.
 */
export const appleWebApp: Metadata['appleWebApp'] = { title: 'Postdonate', capable: false };
