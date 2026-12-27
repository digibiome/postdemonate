import { z } from 'zod';

/** A bank payment that the demo makes on someone's behalf. Its key keeps it from repeating. */
export const simulatedPaymentSchema = z.object({
  simulationKey: z.string(),
  sourceTag: z.string(),
  amount: z.int(),
  bankAccountId: z.int(),
});

type SimulatedPayment = z.infer<typeof simulatedPaymentSchema>;

/** The table of credits or debits, as far as simulated payments need it. */
type BankRecordTable = {
  upsert(args: {
    where: { simulationKey: string };
    create: { bankAccountId: number; amount: number; detailOne: string; simulationKey: string };
    update: Record<string, never>;
  }): PromiseLike<unknown>;
  findMany(args: { where: { simulationKey: { in: string[] } } }): PromiseLike<
    {
      simulationKey: string | null;
      amount: number;
      bankAccountId: number;
      detailOne: string | null;
    }[]
  >;
};

export async function recordSimulatedPayments(table: BankRecordTable, items: SimulatedPayment[]) {
  for (const { simulationKey, sourceTag, amount, bankAccountId } of items) {
    await table.upsert({
      where: { simulationKey },
      create: { bankAccountId, amount, detailOne: sourceTag, simulationKey },
      update: {},
    });
  }
}

/** Checks that every planned payment was made as planned, and returns how many were found. */
export async function verifySimulatedPayments(table: BankRecordTable, items: SimulatedPayment[]) {
  const records = await table.findMany({
    where: { simulationKey: { in: items.map(({ simulationKey }) => simulationKey) } },
  });
  for (const { simulationKey, sourceTag, amount, bankAccountId } of items) {
    const record = records.find((candidate) => candidate.simulationKey === simulationKey);
    if (record === undefined) throw new Error(`Simulated payment ${simulationKey} is missing`);
    if (
      record.amount !== amount ||
      record.bankAccountId !== bankAccountId ||
      record.detailOne !== sourceTag
    ) {
      throw new Error(`Simulated payment ${simulationKey} does not match its plan`);
    }
  }
  return records.length;
}
