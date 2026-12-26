'use server';
import { ensureAcknowledgementVolume } from '@/services/collection/generation';
import { createDonation } from '@/services/collection/donation';
import { resolveDemoDonationTarget } from '@/services/demo';
import { requireGroundAccess } from '@/services/ground/access';
import { countNotifiableFollowers, notifyFollowers } from '@/services/notification/followers';
import { getPrisma } from '@/libraries/prisma';
import {
  canNotifyFollowers,
  createManualJob,
  finishManualJob,
  ManualJobError,
  readManualJob,
  runNextJobStep,
} from '@/system/operator/manual';
import { readDonationStages, runNextStage, stageNotifies } from '@/system/operator/stages';
import { ensureScheduler } from '@/system/scheduling/scheduler';
import type { ScheduledTaskInput } from '@/system/scheduling/types';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { z } from 'zod';

export type GroundState =
  | { message: string }
  | { error: string }
  /** Nothing ran yet: real people may be notified, so the same request must be confirmed. */
  | { confirm: { followers: number; mode: string } }
  | undefined;

const id = z.coerce.number().int().positive();
const JobSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('rotate-acknowledgement'), partnershipId: id }),
  z.object({ type: z.literal('issue-merchant-remittance'), merchantId: id }),
  z.object({ type: z.literal('simulate-merchant-remittance'), merchantId: id }),
  z.object({ type: z.literal('collect-overdue-remittances'), merchantId: id }),
  z.object({ type: z.literal('reconcile-trustee'), bankAccountId: id }),
  z.object({ type: z.literal('issue-trustee-settlements'), bankAccountId: id }),
  z.object({ type: z.literal('simulate-trustee-settlement'), bankAccountId: id }),
  z.object({ type: z.literal('settle-overdue-settlements'), bankAccountId: id }),
]) satisfies z.ZodType<ScheduledTaskInput>;

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function record(action: string, details: Record<string, unknown>) {
  console.log(JSON.stringify({ message: 'ground action', action, ...details }));
}

function describeError(action: string, error: unknown, details: Record<string, unknown>) {
  const message = error instanceof Error ? error.message : String(error);
  if (error instanceof ManualJobError) record(action, { ...details, refused: message });
  else console.error('Ground action failed', { action, ...details, error });
  return { error: message };
}

/** A notification problem never undoes or hides the financial work that caused it. */
async function notify() {
  try {
    const { sent } = await notifyFollowers();
    return sent === 0 ? '' : ` Sent ${sent} ${sent === 1 ? 'notification' : 'notifications'}.`;
  } catch (error) {
    console.error('Failed to notify followers', error);
    return ' Some notifications could not be sent.';
  }
}

export async function handleGroundDonate(
  _previous: GroundState,
  formData: FormData,
): Promise<GroundState> {
  await requireGroundAccess();
  const [demoKey, amount] = text(formData, 'demo').split(':');
  let tag: string;
  try {
    const target = await resolveDemoDonationTarget(demoKey);
    const result = await createDonation({ ...target, amount: Number(amount) });
    if (!result.ok) return { error: result.message };
    tag = result.data.tag;
    // Waits for the report to fill, so the next stage cannot close it half full.
    await ensureAcknowledgementVolume({
      tag: result.data.acknowledgementTag,
      trigger: 'post-donation',
    });
  } catch (error) {
    return describeError('donate', error, { demoKey });
  }
  record('donate', { demoKey, tag });
  after(async () => {
    try {
      await ensureScheduler();
    } catch (error) {
      console.error('Scheduler ensure after donation failed', error);
    }
  });
  redirect(`/ground?donation=${encodeURIComponent(tag)}`);
}

export async function handleRunStage(
  _previous: GroundState,
  formData: FormData,
): Promise<GroundState> {
  const { shared } = await requireGroundAccess();
  const client = getPrisma();
  const tag = text(formData, 'tag');
  const mode = text(formData, 'mode');
  const done: string[] = [];
  let notified = '';
  try {
    let donation = await readDonationStages(client, tag);
    if (donation === null) return { error: 'There is no donation with that tag.' };

    const ahead = donation.stages.slice(donation.reached + 1);
    const planned = mode === 'all' ? ahead : ahead.slice(0, 1);
    if (shared && !formData.has('confirmed') && planned.some(({ key }) => stageNotifies(key))) {
      return { confirm: { followers: await countNotifiableFollowers(), mode } };
    }

    for (let count = 0; count < planned.length && donation.next !== null; count += 1) {
      const stage = donation.next;
      const result = await runNextStage(client, tag);
      record('stage', { stage: stage.key, tag, jobId: result.jobId });
      done.push(stage.title);
      if (stageNotifies(stage.key)) notified += await notify();
      donation = result.donation;
    }
  } catch (error) {
    revalidatePath('/ground');
    const { error: message } = describeError('stage', error, { tag });
    return { error: done.length === 0 ? message : `Done: ${done.join(', ')}. Then: ${message}` };
  }
  revalidatePath('/ground');
  return { message: `Done: ${done.join(', ') || 'nothing left to run'}.${notified}` };
}

export async function handleCreateJob(
  _previous: GroundState,
  formData: FormData,
): Promise<GroundState> {
  await requireGroundAccess();
  const [type, entity] = text(formData, 'job').split(':');
  const parsed = JobSchema.safeParse({
    type,
    partnershipId: entity,
    merchantId: entity,
    bankAccountId: entity,
  });
  if (!parsed.success) return { error: 'Choose a job.' };
  let jobId: string;
  try {
    jobId = await createManualJob(getPrisma(), parsed.data);
  } catch (error) {
    return describeError('create-job', error, parsed.data);
  }
  record('create-job', { ...parsed.data, jobId });
  revalidatePath('/ground');
  return { message: `Added ${jobId}. Run it from the table below.` };
}

export async function handleRunJob(
  _previous: GroundState,
  formData: FormData,
): Promise<GroundState> {
  const { shared } = await requireGroundAccess();
  const client = getPrisma();
  const jobId = text(formData, 'jobId');
  const mode = text(formData, 'mode');
  let message: string;
  try {
    const before = await readManualJob(client, jobId);
    const reaches =
      mode === 'finish' ||
      before.nextStep === 'reconciliation-advices' ||
      before.nextStep === 'mark-overdue';
    if (shared && !formData.has('confirmed') && reaches && canNotifyFollowers(before.type)) {
      return { confirm: { followers: await countNotifiableFollowers(), mode } };
    }

    const step = mode === 'finish' ? 'finish' : await runNextJobStep(client, jobId);
    if (mode === 'finish') await finishManualJob(client, jobId);
    record('run-job', { jobId, type: before.type, step });
    const { nextStep } = await readManualJob(client, jobId);
    message = nextStep === null ? 'Finished.' : `Ran ${step}.`;
    if (nextStep === null && canNotifyFollowers(before.type)) message += await notify();
  } catch (error) {
    revalidatePath('/ground');
    return describeError('run-job', error, { jobId });
  }
  revalidatePath('/ground');
  return { message };
}
