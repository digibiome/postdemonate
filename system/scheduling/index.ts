import CronJobManager from 'cron-job-manager';
import { scheduleMerchants } from '@/system/scheduling/merchants';
import { scheduleTrusteeAccount } from '@/system/scheduling/trustees';
import { SystemError } from '@/system/errors/index';
import { recordDomainFailure, recordSystemFailure } from '@/system/telemetry';
import { DomainError } from '@/domain/errors';

const scheduler = new CronJobManager();
try {
  await Promise.allSettled([scheduleMerchants(scheduler), scheduleTrusteeAccount(scheduler)]);
} catch (error) {
  if (error instanceof DomainError)
    recordDomainFailure(error, { operation: 'Scheduling registration error' });
  if (error instanceof SystemError)
    recordSystemFailure(error, { operation: 'Scheduling registration error' });
  throw error;
}
