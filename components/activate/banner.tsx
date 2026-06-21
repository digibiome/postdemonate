import WhatsApp from '@/components/graphics/whatsapp';
import { GochiHandType } from '@/libraries/google-fonts';
import { ensureSession } from '@/services/account/session/server';
import { cn } from '@sglara/cn';
import Link from 'next/link';

export default async function ActivateBanner({
  className,
  tag,
}: {
  className?: string;
  tag?: string;
}) {
  const { user } = await ensureSession();
  if (!user.isAnonymous) return;
  return (
    <aside
      className={cn(
        'bg-brand-500 -mb-2.5 flex items-center gap-2 px-5 pt-3 pb-6 text-white',
        className,
      )}
    >
      <p className="leading-[1.1] text-balance">
        Get <span className={cn(GochiHandType.className, 'text-[1.3em] leading-0')}>notified</span>{' '}
        on the progress of this donation
      </p>
      <Link
        className="flex items-center gap-1 rounded-md bg-stone-200 px-3 py-1 text-stone-700"
        href={`/activate${tag && '?redirect=' + encodeURIComponent('donations/' + tag)}`}
      >
        WhatsApp
        <WhatsApp className="size-6" />
      </Link>
    </aside>
  );
}
