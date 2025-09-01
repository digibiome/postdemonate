'use client';
import { GochiHandType } from '@/libraries/fonts';
import { authClient } from '@/libraries/globals';
import clsx from 'clsx';
import FollowButton from './follow-trigger';
export default function CTA({ className, tag }: { className?: string; tag: string }) {
  const { data: session } = authClient.useSession();
  const isFollowing = session?.tracking?.some(({ donation }) => donation.tag === tag) || false;
  return (
    <p
      className={clsx(
        className,
        'grid grid-cols-[1fr_auto] gap-1 rounded-sm bg-stone-800 px-3 py-2.5 leading-[1.15] text-stone-200 sm:grid-cols-1 sm:gap-4 sm:rounded-none sm:bg-transparent sm:py-0 sm:text-[1.4rem] sm:text-stone-700',
      )}
    >
      {session && isFollowing ? (
        <span>
          {"You're "}
          <span className={`${GochiHandType.className} text-[1.225em] leading-0`}>
            already following
          </span>
          {' the progress of this donation'}
        </span>
      ) : (
        <span>
          {'Get '}
          <span className={`${GochiHandType.className} text-[1.225em] leading-0`}>notified</span>
          {' on the progress of this donation'}
        </span>
      )}
      <FollowButton
        className="flex items-center justify-center gap-2 self-center rounded-lg border border-stone-600 bg-stone-900/50 px-3 py-1.5 text-sm leading-none font-medium sm:justify-self-start sm:border-stone-300 sm:bg-stone-100"
        tag={tag}
      />
    </p>
  );
}
