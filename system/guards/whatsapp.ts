import { SystemError } from '@/system/errors';

function getErrorMessage(data: unknown): string | undefined {
  if (typeof data !== 'object' || data === null || !('error' in data)) return undefined;
  const error = data.error;
  if (typeof error !== 'object' || error === null || !('message' in error)) return undefined;
  return typeof error.message === 'string' ? error.message : undefined;
}

export function assertWhatsAppResponseOk(response: Response, data: unknown): void {
  if (!response.ok) {
    throw new SystemError(getErrorMessage(data) ?? `WhatsApp API error (${response.status})`, data);
  }
}
