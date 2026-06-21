'use server';

type DisabledRemittanceResult = Record<string, never>;

function disabled(operation: string): never {
  throw new Error(`TODO: migrate legacy remittance operation: ${operation}`);
}

// TODO: Restore these implementations after migrating their queries to the current Prisma schema.
export async function advise(..._args: unknown[]): Promise<DisabledRemittanceResult> {
  return disabled('advise');
}

export async function reconcile(..._args: unknown[]): Promise<DisabledRemittanceResult> {
  return disabled('reconcile');
}

export type RemReceipt = DisabledRemittanceResult;

export async function receipt(..._args: unknown[]): Promise<RemReceipt> {
  return disabled('receipt');
}

export type RemReport = DisabledRemittanceResult;

export async function report(..._args: unknown[]): Promise<RemReport> {
  return disabled('report');
}

export type RemReminder = DisabledRemittanceResult;

export async function reminder(..._args: unknown[]): Promise<RemReminder> {
  return disabled('reminder');
}

export async function simulate(..._args: unknown[]): Promise<DisabledRemittanceResult> {
  return disabled('simulate');
}
