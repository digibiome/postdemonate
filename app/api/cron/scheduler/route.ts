import { ensureScheduler } from '@/system/scheduling/alarm/scheduler';
import { readSetting } from '@/system/settings';
import { log } from '@/system/telemetry';

/**
 * Weekly watchdog (see vercel.json). Restarts the scheduler chain if it has
 * stopped; it never runs business jobs itself. Vercel Cron sends
 * `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(request: Request) {
  const secret = readSetting('CRON_SECRET');
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const scheduler = await ensureScheduler();
  log.info('scheduler watchdog completed', { scheduler });
  return Response.json({ ok: true, scheduler });
}
