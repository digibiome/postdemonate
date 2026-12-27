import { sendEmail } from '@/libraries/resend/client';
import { requireSetting } from '@/system/settings';

export async function sendResetEmail(to: string, token: string) {
  // Built from configuration, never from the request, so a forged host cannot redirect the link.
  const link = new URL('/reset-password', requireSetting('BETTER_AUTH_URL'));
  link.searchParams.set('token', token);

  await sendEmail({
    to,
    subject: 'Reset your Postdonate password',
    text: `Someone asked to reset the password for your Postdonate account.

Choose a new password:
${link.href}

The link works once, for one hour. If you did not ask for this, ignore this email and your password stays the same.
`,
    html: `<div style="max-width:480px;margin:0 auto;padding:24px;font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#44403c">
<p>Someone asked to reset the password for your Postdonate account.</p>
<p><a href="${link.href}">Choose a new password</a></p>
<p>The link works once, for one hour. If you did not ask for this, ignore this email and your password stays the same.</p>
</div>`,
  });
}
