export const runtime = 'nodejs';
let registered = false;
export async function register() {
  if (process.env.NEXT_RUNTIME === 'edge') return;
  if (registered) return;
  await import('@/system/scheduling');
  registered = true;
}
