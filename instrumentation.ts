import { startScheduling } from '@/services/schedule';
export const runtime = 'nodejs';
export async function register() {
  console.log(process.env.NEXT_RUNTIME);
  if (process.env.NEXT_RUNTIME === 'edge') return;
  await startScheduling()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {});
}
