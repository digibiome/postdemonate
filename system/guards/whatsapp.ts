import { SystemError } from '@/system/errors';
export function assertWhatsAppResponseOk(response: Response, data: unknown): void {
  if (!response.ok) {
    throw new SystemError(
      (data as any)?.error?.message ?? `WhatsApp API error (${response.status})`,
      data,
    );
  }
}
