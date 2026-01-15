import { SystemError } from '@/system/errors';

export function requireEnv(name: string): string {
  const value = process.env[name];

  if (value === undefined || value === '') {
    throw new SystemError(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function assertEnv(...names: string[]): void {
  const missing = names.filter((name) => !process.env[name] || process.env[name] === '');

  if (missing.length > 0) {
    throw new SystemError(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
