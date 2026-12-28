import { sendLinkEmail } from '@/services/account/link-email';

export async function sendResetEmail(to: string, token: string) {
  await sendLinkEmail(to, {
    subject: 'Reset your Postdonate password',
    intro: 'Someone asked to reset the password for your Postdonate account.',
    action: 'Choose a new password',
    path: '/reset-password',
    token,
    note: 'The link works once, for one hour. If you did not ask for this, ignore this email and your password stays the same.',
  });
}
