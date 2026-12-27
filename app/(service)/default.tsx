import { notFound } from 'next/navigation';

/**
 * The catch-all in `@modal` matches every address, so this group needs a page for each of them.
 * Without this file, Next.js drops the shops, reports and staff pages from the routes.
 */
export default function Default() {
  notFound();
}
