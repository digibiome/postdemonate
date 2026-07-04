// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore -- OpenNext generates this module before Wrangler bundles the Worker.
import handler from './.open-next/worker.js';
import { getDonationScheduler } from '@/system/scheduling/scheduler';

export { DonationScheduler } from '@/system/scheduling/scheduler';
export { DonationJobWorkflow } from '@/system/scheduling/workflow';

export default {
  fetch: handler.fetch,
  scheduled(controller, env, ctx) {
    ctx.waitUntil(
      getDonationScheduler(env)
        .ensureAlarm(controller.scheduledTime)
        .then((alarm) => {
          console.dir({
            message: 'durable scheduler watchdog completed',
            scheduledTime: new Date(controller.scheduledTime).toISOString(),
            alarm,
          });
        }),
    );
  },
} satisfies ExportedHandler<CloudflareEnv>;
