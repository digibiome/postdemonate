import CronJobManager from 'cron-job-manager';
import { scheduleMerchants } from '@/system/scheduling/merchants';
import { scheduleTrusteeAccount } from '@/system/scheduling/trustees';

const scheduler = new CronJobManager();
export async function startScheduling() {
  await Promise.allSettled([scheduleMerchants(scheduler), scheduleTrusteeAccount(scheduler)]);
}
