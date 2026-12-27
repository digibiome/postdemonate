'use client';

import { accountPath } from '@/components/activate/utilities';
import Next from '@/components/graphics/next';
import {
  LONGEST_UNBLOCK_STEPS,
  unblockSteps,
  type NotificationState,
} from '@/components/notifications/browser';
import { useNotifications, type FollowState } from '@/components/tracking/donation/hooks';
import { DEFAULT_TIMEZONE } from '@/domain/timezone';
import { handleFollowingToggle } from '@/services/tracking/actions/following';
import { cn } from '@sglara/cn';
import { Bell, BellOff } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useActionState, type ReactNode } from 'react';

const buttonStyle =
  'rounded border-[0.5px] border-line-strong bg-control px-3 py-1.5 text-sm leading-[1.1] font-normal text-ink disabled:opacity-50';

function describeBlocked(following: boolean, steps: string) {
  const intro = following ? 'You’re following this donation, but notifications' : 'Notifications';
  return `${intro} are blocked in this browser. ${steps}`;
}

function describe(following: boolean, state: NotificationState | undefined) {
  if (state === 'blocked') return describeBlocked(following, unblockSteps());
  if (!following) {
    return 'Get notified when this donation moves, or follow it to keep it in your list.';
  }
  if (state === undefined) return 'You’re following this donation.';
  return state === 'on'
    ? 'You’ll get a notification in this browser when this donation moves.'
    : 'You’re following this donation. Notifications are off in this browser.';
}

/**
 * The status card with its follow and notification controls. Following belongs to the
 * visitor's list; the bell belongs to this browser and covers every donation they follow.
 */
export default function FollowCard({
  tag,
  following,
  anonymous,
  firstVisit,
  vapidPublicKey,
  children,
}: {
  tag: string;
  following: boolean;
  anonymous: boolean;
  /** The page was opened without a session, so it was not rendered for the visitor's own user. */
  firstVisit: boolean;
  vapidPublicKey?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const notifications = useNotifications({ tag, following, firstVisit, vapidPublicKey });
  const { state, toggle: notify, pending: notifyPending, testMessage } = notifications;
  const notified = state === 'on';
  const [toggleState, toggle, togglePending] = useActionState<FollowState, FormData>(
    async (previous, formData) => {
      const result = await handleFollowingToggle(previous, formData);
      // On a first visit the action creates the session, too late for the page it returns.
      // Only then, because leaving during a refresh sends Firefox back to this page.
      if (result.ok && firstVisit) router.refresh();
      return result;
    },
    undefined,
  );
  const error = [notifications.result, toggleState].find((state) => state?.ok === false);
  const bellLabel = notified ? 'Turn off notifications' : 'Turn on notifications';
  const BellIcon = notified ? Bell : BellOff;
  const context = (
    <>
      <input type="hidden" name="donationTag" value={tag} />
      <input type="hidden" name="following" value={String(!following)} />
      <input
        type="hidden"
        name="timezone"
        value={Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TIMEZONE}
        suppressHydrationWarning
      />
    </>
  );

  return (
    <div className="isolate flex w-full flex-col">
      <section
        aria-labelledby="current-status"
        className={cn(
          'relative z-20 -mb-3 flex w-full flex-col gap-3 rounded border-[0.5px] px-3.5 pt-2.5 pb-3.5 sm:pb-2.5',
          'sm:border-brand border-line bg-field sm:bg-panel',
        )}
      >
        {children}
        <div className="grid gap-2">
          {error?.ok === false && (
            <p className="text-danger text-xs" role="alert">
              {error.message}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            {!following && (
              <form action={notify}>
                {context}
                <button type="submit" disabled={notifyPending} className={buttonStyle}>
                  {notifyPending ? 'Turning on…' : 'Get notified'}
                </button>
              </form>
            )}
            {/* With the bell already on, following alone would notify too, so one button is enough. */}
            {(following || !notified) && (
              <form action={toggle}>
                {context}
                <button type="submit" disabled={togglePending} className={buttonStyle}>
                  {togglePending ? 'Updating…' : following ? 'Following' : 'Follow'}
                </button>
              </form>
            )}
            {following && (
              <form action={notify} className="flex">
                {context}
                <button
                  type="submit"
                  disabled={notifyPending || state === undefined}
                  aria-label={bellLabel}
                  title={bellLabel}
                  className={cn(buttonStyle, 'px-1.5', notified && 'text-brand-deep')}
                >
                  <BellIcon className="size-4" strokeWidth={1.25} aria-hidden="true" />
                </button>
              </form>
            )}
            <Link
              href={`/donations/${encodeURIComponent(tag)}/summary`}
              className="text-brand-deep flex items-center text-sm leading-[1.1] font-medium tracking-[-0.02em]"
            >
              Donation summary
              <Next className="size-2" strokeWidth={2} />
            </Link>
          </div>
        </div>
      </section>
      <div className="text-brand-deep border-brand bg-brand-tint relative z-10 grid gap-1 rounded-b border-[0.5px] px-3.5 pt-5 pb-2 text-xs leading-[1.2] font-normal">
        {/* Only the browser knows that it blocks notifications, and saying so takes the most lines.
            The hidden copy keeps that room from the start, so the timeline below never moves. */}
        <div
          data-longest={describeBlocked(following, LONGEST_UNBLOCK_STEPS)}
          className="grid *:[grid-area:1/1] before:invisible before:content-[attr(data-longest)] before:[grid-area:1/1]"
        >
          <div className="grid content-center gap-1">
            <p role="status">{describe(following, state)}</p>
            {following && notified && (
              <form action={notifications.test}>
                <button
                  type="submit"
                  disabled={notifications.testPending}
                  className="underline disabled:opacity-50"
                >
                  {notifications.testPending ? 'Sending…' : 'Send me a test'}
                </button>
              </form>
            )}
            {following && testMessage && <p role="status">{testMessage}</p>}
          </div>
        </div>
        {following && anonymous && (
          <Link href={accountPath(`/donations/${encodeURIComponent(tag)}`)} className="underline">
            Your list is saved in this browser only. Create an account to keep it.
          </Link>
        )}
      </div>
    </div>
  );
}
