'use server';
import { describeDonationFailure } from '@/actions/collection/errors';
import type { GroundResult } from '@/actions/ground/types';
import type { ActionFailure } from '@/actions/result';
import { ensureAcknowledgementVolume } from '@/services/collection/generation';
import { createDonation } from '@/services/collection/donation';
import type { RecordedDonation } from '@/services/collection/types';
import { resolveDemoDonationTarget } from '@/services/demo';
import { requireGroundAccess } from '@/services/ground/access';
import { countNotifiableFollowers, notifyFollowers } from '@/services/notification/followers';
import {
  canNotifyFollowers,
  createManualJob,
  finishManualJob,
  ManualJobError,
  readManualJob,
  runNextJobStep,
} from '@/system/operator/manual';
import { readDonationStages, runNextStage, stageNotifies } from '@/system/operator/stages';
import { ensureScheduler, switchJobs } from '@/system/scheduling/alarm/scheduler';
import { isJobType } from '@/system/scheduling/jobs';
import { taskInputFor } from '@/system/scheduling/queue/tasks';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { z } from 'zod';
import { log } from '@/system/telemetry';

const JobSchema = z.object({
  type: z.string().refine(isJobType),
  entityId: z.coerce.number().int().positive(),
});

function refuse(message: string): ActionFailure {
  return { ok: false, errorCode: 'GROUND_REFUSED', message };
}

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function record(action: string, details: Record<string, unknown>) {
  log.info('ground action', { action, ...details });
}

function describeError(action: string, error: unknown, details: Record<string, unknown>) {
  const message = error instanceof Error ? error.message : String(error);
  if (error instanceof ManualJobError) record(action, { ...details, refused: message });
  else log.error('Ground action failed', error, { action, ...details });
  return refuse(message);
}

/** A notification problem never undoes or hides the financial work that caused it. */
async function notify() {
  try {
    const { sent } = await notifyFollowers();
    return sent === 0 ? '' : ` Sent ${sent} ${sent === 1 ? 'notification' : 'notifications'}.`;
  } catch (error) {
    log.error('Failed to notify followers', error);
    return ' Some notifications could not be sent.';
  }
}

export async function handleGroundDonate(
  _previous: GroundResult | undefined,
  formData: FormData,
): Promise<GroundResult> {
  const { staffId } = await requireGroundAccess();
  const [demoKey, amount] = text(formData, 'demo').split(':');
  let tag: string;
  try {
    const target = await resolveDemoDonationTarget(demoKey);
    let donation: RecordedDonation;
    try {
      donation = await createDonation({ ...target, amount: Number(amount) });
    } catch (error) {
      return describeDonationFailure(error);
    }
    tag = donation.tag;
    // Waits for the report to fill, so the next stage cannot close it half full.
    await ensureAcknowledgementVolume({
      tag: donation.acknowledgementTag,
      trigger: 'post-donation',
    });
  } catch (error) {
    return describeError('donate', error, { staffId, demoKey });
  }
  record('donate', { staffId, demoKey, donationTag: tag });
  after(async () => {
    try {
      await ensureScheduler();
    } catch (error) {
      log.error('Scheduler ensure after donation failed', error);
    }
  });
  redirect(`/ground?donation=${encodeURIComponent(tag)}`);
}

export async function handleSwitchJobs(
  _previous: GroundResult | undefined,
  formData: FormData,
): Promise<GroundResult> {
  const { staffId } = await requireGroundAccess();
  const mode = text(formData, 'mode');
  if (mode !== 'on' && mode !== 'off') return refuse('Choose on or off.');
  try {
    await switchJobs(mode === 'on');
  } catch (error) {
    return describeError('switch-jobs', error, { staffId, mode });
  }
  record('switch-jobs', { staffId, mode });
  revalidatePath('/ground');
  return { ok: true, data: null, message: `Scheduled jobs are ${mode}.` };
}

export async function handleRunStage(
  _previous: GroundResult | undefined,
  formData: FormData,
): Promise<GroundResult> {
  const { shared, staffId } = await requireGroundAccess();
  const tag = text(formData, 'tag');
  const mode = text(formData, 'mode');
  const done: string[] = [];
  let notified = '';
  try {
    let donation = await readDonationStages(tag);
    if (donation === null) return refuse('There is no donation with that tag.');

    const ahead = donation.stages.slice(donation.reached + 1);
    const planned = mode === 'all' ? ahead : ahead.slice(0, 1);
    if (shared && !formData.has('confirmed') && planned.some(({ key }) => stageNotifies(key))) {
      return { ok: true, data: { confirm: { followers: await countNotifiableFollowers(), mode } } };
    }

    for (let count = 0; count < planned.length && donation.next !== null; count += 1) {
      const stage = donation.next;
      const result = await runNextStage(tag);
      record('stage', { staffId, stage: stage.key, donationTag: tag, jobId: result.jobId });
      done.push(stage.title);
      if (stageNotifies(stage.key)) notified += await notify();
      donation = result.donation;
    }
  } catch (error) {
    revalidatePath('/ground');
    const { message } = describeError('stage', error, { staffId, donationTag: tag });
    return refuse(done.length === 0 ? message : `Done: ${done.join(', ')}. Then: ${message}`);
  }
  revalidatePath('/ground');
  return {
    ok: true,
    data: null,
    message: `Done: ${done.join(', ') || 'nothing left to run'}.${notified}`,
  };
}

export async function handleCreateJob(
  _previous: GroundResult | undefined,
  formData: FormData,
): Promise<GroundResult> {
  const { staffId } = await requireGroundAccess();
  const [type, entityId] = text(formData, 'job').split(':');
  const parsed = JobSchema.safeParse({ type, entityId });
  if (!parsed.success) return refuse('Choose a job.');
  const input = taskInputFor(parsed.data.type, parsed.data.entityId);
  let jobId: string;
  try {
    jobId = await createManualJob(input);
  } catch (error) {
    return describeError('create-job', error, { staffId, ...input });
  }
  record('create-job', { staffId, ...input, jobId });
  revalidatePath('/ground');
  return { ok: true, data: null, message: `Added ${jobId}. Run it from the table below.` };
}

export async function handleRunJob(
  _previous: GroundResult | undefined,
  formData: FormData,
): Promise<GroundResult> {
  const { shared, staffId } = await requireGroundAccess();
  const jobId = text(formData, 'jobId');
  const mode = text(formData, 'mode');
  let message: string;
  try {
    const before = await readManualJob(jobId);
    const reaches =
      mode === 'finish' ||
      before.nextStep === 'reconciliation-payments' ||
      before.nextStep === 'mark-overdue';
    if (shared && !formData.has('confirmed') && reaches && canNotifyFollowers(before.type)) {
      return { ok: true, data: { confirm: { followers: await countNotifiableFollowers(), mode } } };
    }

    const step = mode === 'finish' ? 'finish' : await runNextJobStep(jobId);
    if (mode === 'finish') await finishManualJob(jobId);
    record('run-job', { staffId, jobId, type: before.type, step });
    const { nextStep } = await readManualJob(jobId);
    message = nextStep === null ? 'Finished.' : `Ran ${step}.`;
    if (nextStep === null && canNotifyFollowers(before.type)) message += await notify();
  } catch (error) {
    revalidatePath('/ground');
    return describeError('run-job', error, { staffId, jobId });
  }
  revalidatePath('/ground');
  return { ok: true, data: null, message };
}
