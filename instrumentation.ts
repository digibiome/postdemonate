import { startScheduling } from '@/services/schedule';

export async function register() {
  await startScheduling()
    .catch((e) => {
      console.error(e);
      process.env.NEXT_RUNTIME === 'nodejs' && process.exit(1);
    })
    .finally(async () => {});
}
