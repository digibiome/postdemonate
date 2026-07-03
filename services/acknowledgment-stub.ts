'use server';

type DisabledAcknowledgementResult = Record<string, never>;

function disabled(operation: string): never {
  throw new Error(`TODO: migrate legacy acknowledgement operation: ${operation}`);
}

// TODO: Restore these implementations after migrating their queries to the current Prisma schema.
export async function open(..._args: unknown[]): Promise<DisabledAcknowledgementResult> {
  return disabled('open');
}

export async function close(..._args: unknown[]): Promise<DisabledAcknowledgementResult> {
  return disabled('close');
}

export async function reconcile(..._args: unknown[]): Promise<DisabledAcknowledgementResult> {
  return disabled('reconcile');
}

export async function compile(..._args: unknown[]): Promise<DisabledAcknowledgementResult> {
  return disabled('compile');
}

export async function issued(..._args: unknown[]): Promise<DisabledAcknowledgementResult> {
  return disabled('issued');
}

export type AckReport = DisabledAcknowledgementResult;

export async function report(..._args: unknown[]): Promise<AckReport> {
  return disabled('report');
}
