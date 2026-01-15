import { startScheduling } from '@/system/scheduling';
import { SystemError } from './system/errors/index';
import { recordDomainFailure, recordSystemFailure } from '@/system/telemetry';
import { DomainError } from '@/domain/errors';
export const runtime = 'nodejs';
let registered = false;
export async function register() {
  if (process.env.NEXT_RUNTIME === 'edge') return;
  if (registered) return;
  try {
    await startScheduling();
    registered = true;
  } catch (error) {
    if (error instanceof DomainError)
      recordDomainFailure(error, { operation: 'Scheduling registration error' });
    if (error instanceof SystemError)
      recordSystemFailure(error, { operation: 'Scheduling registration error' });
    throw error;
  }
}
