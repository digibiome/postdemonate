import { PrismaClientKnownRequestError } from '@/database/resources/internal/prismaNamespace';

export function isPrismaNotFound(err: unknown): err is PrismaClientKnownRequestError {
  return err instanceof PrismaClientKnownRequestError && err.code === 'P2025';
}

/** Whether a record of this model already exists with the same unique value. */
export function isUniqueConflict(error: unknown, modelName: string) {
  return (
    error instanceof PrismaClientKnownRequestError &&
    error.code === 'P2002' &&
    error.meta?.modelName === modelName
  );
}
