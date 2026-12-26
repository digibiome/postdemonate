import { resolveDeliveryMode, writeToOutbox } from '@/system/delivery';
import { SystemError } from '@/system/errors';
import { requireEnv } from '@/system/guards';

export type EmailMessage = { to: string; subject: string; text: string; html: string };

/** Whether an email could be sent now. Live delivery needs an API key and a sender address. */
export function canSendEmail() {
  return (
    resolveDeliveryMode('EMAIL') === 'local' ||
    Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)
  );
}

export async function sendEmail(message: EmailMessage) {
  if (resolveDeliveryMode('EMAIL') === 'local') {
    await writeToOutbox('EMAIL', message);
    return;
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${requireEnv('RESEND_API_KEY')}`,
      'Content-Type': 'application/json',
      'User-Agent': 'postdonate',
    },
    body: JSON.stringify({ from: requireEnv('EMAIL_FROM'), ...message }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    // The response body can repeat the recipient, so only the status is reported.
    throw new SystemError(`Resend refused an email with status ${response.status}`);
  }
}
