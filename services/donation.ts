'use server';

// TODO: Restore this legacy donation writer after migrating it to the collection service.
export async function add(..._args: unknown[]): Promise<string> {
  throw new Error('TODO: migrate legacy donation add operation');
}
