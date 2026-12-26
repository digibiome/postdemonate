'use server';

import type { ActionResult, ActionState } from '@/domain/types';
import { auth } from '@/libraries/better-auth/server';
import { ensureSession } from '@/services/account/session/server';
import { updateNotifications } from '@/services/account/tracker/notification';
import { isAPIError } from 'better-auth/api';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

async function requireActivatedUser() {
  const { user } = await ensureSession();
  if (user.isAnonymous) redirect('/activate?redirect=/profile');
  return user;
}

export async function handleNotificationPreference(
  _previous: ActionResult<boolean> | undefined,
  formData: FormData,
): Promise<ActionResult<boolean>> {
  const user = await requireActivatedUser();
  const enabled = formData.get('notificationsEnabled') === 'on';
  const profile = await updateNotifications(user.id, enabled);
  revalidatePath('/profile');
  return {
    ok: true,
    data: profile.notificationsEnabled,
    message: enabled ? 'Notifications enabled.' : 'Notifications paused.',
  };
}

export async function handleDeleteAccount(
  _previous: ActionState | undefined,
  _formData: FormData,
): Promise<ActionState> {
  void _previous;
  void _formData;
  await requireActivatedUser();
  try {
    await auth.api.deleteUser({ body: {}, headers: await headers() });
  } catch (error) {
    if (isAPIError(error)) {
      return {
        errorCode: 'ACCOUNT_DELETE_FAILED',
        message: 'Unable to delete this account. Sign out, sign in, and try again.',
      };
    }
    throw error;
  }
  redirect('/');
}
