import { PrismaClientKnownRequestError } from '@/database/resources/internal/prismaNamespace';

export function isPrismaNotFound(err: unknown): err is PrismaClientKnownRequestError {
  return err instanceof PrismaClientKnownRequestError && err.code === 'P2025';
}
