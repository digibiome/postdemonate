import { createAuth } from '@/libraries/better-auth/server';
import { mergeAnonymousProfile } from '@/services/account/merge';
import { sendResetEmail } from '@/services/account/reset-email';
import { endOpenResets } from '@/services/account/reset-links';
import { recordProfileUse } from '@/services/account/use';

/** Better Auth with this application's account rules. */
export const auth = createAuth({
  sendResetEmail,
  onPasswordReset: endOpenResets,
  onProfileUse: recordProfileUse,
  onAnonymousLinked: mergeAnonymousProfile,
});
