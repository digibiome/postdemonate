'use client';

import {
  readNotificationState,
  removeBrowser,
  subscribeBrowser,
  testBrowser,
  thisBrowserName,
  type NotificationState,
} from '@/components/notifications/browser';
import type { ActionResult } from '@/domain/types';
import { handleNotifyMe } from '@/services/tracking/actions/following';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useState, useTransition } from 'react';

export type FollowState = ActionResult<boolean> | undefined;

/** This browser's notifications for a donation: whether they are on, switching them, and a test. */
export function useNotifications({
  tag,
  following,
  firstVisit,
  vapidPublicKey,
}: {
  tag: string;
  following: boolean;
  firstVisit: boolean;
  vapidPublicKey?: string;
}) {
  const router = useRouter();
  // Only the browser knows its own subscription, so this is undefined until it has been checked.
  const [state, setState] = useState<NotificationState>();
  useEffect(() => {
    readNotificationState()
      .catch((error): NotificationState => {
        console.error('Failed to check notifications', error);
        return 'off';
      })
      .then((result) => setState((current) => current ?? result));
  }, []);

  const [testMessage, setTestMessage] = useState<string>();
  const [result, toggle, pending] = useActionState<FollowState, FormData>(
    async (previous, formData) => {
      setTestMessage(undefined);
      if (following && state === 'on') {
        try {
          await removeBrowser();
        } catch (error) {
          console.error('Failed to turn off notifications', error);
          const message = 'Notifications could not be turned off. Try again.';
          return { ok: false, errorCode: 'NOTIFICATIONS', message };
        }
        setState('off');
        return undefined;
      }
      const subscribed = await subscribeBrowser(vapidPublicKey);
      if (!subscribed.ok) {
        if (subscribed.blocked) {
          setState('blocked');
          return undefined;
        }
        return { ok: false, errorCode: 'NOTIFICATIONS', message: subscribed.message };
      }
      formData.set('subscription', JSON.stringify(subscribed.subscription));
      formData.set('browser', thisBrowserName());
      const result = await handleNotifyMe(previous, formData);
      if (result.ok) {
        setState('on');
        if (firstVisit) router.refresh();
      }
      return result;
    },
    undefined,
  );
  const [testPending, startTest] = useTransition();
  const test = () =>
    startTest(async () => {
      const result = await testBrowser(tag);
      if (result.ok && !result.data) setState('off');
      setTestMessage(result.message);
    });

  return { state, result, toggle, pending, test, testPending, testMessage };
}
