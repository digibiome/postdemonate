/**
 * Settings that the build copies into browser code. Next.js only replaces names that are
 * written out in full, so these cannot be read through `system/settings`.
 */
export const demoUrl = process.env.NEXT_PUBLIC_DEMO_URL;
/** The deployment's own host, set by Vercel. */
export const deploymentHost = process.env.NEXT_PUBLIC_VERCEL_URL;
