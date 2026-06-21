'use server';

type DisabledSettlementResult = Record<string, never>;

function disabled(operation: string): never {
  throw new Error(`TODO: migrate legacy settlement operation: ${operation}`);
}

// TODO: Restore these implementations after migrating their queries to the current Prisma schema.
export async function advise(..._args: unknown[]): Promise<DisabledSettlementResult> {
  return disabled('advise');
}

export async function reconcile(..._args: unknown[]): Promise<DisabledSettlementResult> {
  return disabled('reconcile');
}

export type PayReceipt = DisabledSettlementResult;

export async function receipt(..._args: unknown[]): Promise<PayReceipt> {
  return disabled('receipt');
}

export type AdvReport = DisabledSettlementResult;
export type PayReport = DisabledSettlementResult;

export async function report(..._args: unknown[]): Promise<PayReport> {
  return disabled('report');
}

export async function payment(..._args: unknown[]): Promise<DisabledSettlementResult> {
  return disabled('payment');
}

export async function simulate(..._args: unknown[]): Promise<DisabledSettlementResult> {
  return disabled('simulate');
}
