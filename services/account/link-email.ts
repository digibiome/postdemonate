import { sendEmail } from '@/libraries/resend/client';
import { requireSetting } from '@/system/settings';

type LinkEmail = {
  subject: string;
  intro: string;
  /** What the link does, such as "Choose a new password". */
  action: string;
  path: `/${string}`;
  token: string;
  note: string;
};

/** Sends an email with one link that carries a token. */
export async function sendLinkEmail(
  to: string,
  { subject, intro, action, path, token, note }: LinkEmail,
) {
  // Built from configuration, never from the request, so a forged host cannot redirect the link.
  const link = new URL(path, requireSetting('BETTER_AUTH_URL'));
  link.searchParams.set('token', token);

  await sendEmail({
    to,
    subject,
    text: `${intro}

${action}:
${link.href}

${note}
`,
    html: `<div style="max-width:480px;margin:0 auto;padding:24px;font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#44403c">
<p>${intro}</p>
<p><a href="${link.href}">${action}</a></p>
<p>${note}</p>
</div>`,
  });
}
