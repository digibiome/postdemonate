'use server';

// TODO: Restore the legacy scheduling service after its Prisma workflows are migrated.
export async function startScheduling(): Promise<never> {
  throw new Error('TODO: migrate legacy scheduling service');
}
