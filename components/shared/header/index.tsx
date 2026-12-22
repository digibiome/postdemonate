import Menu from '@/components/shared/header/menu';
import PostdonateSmall from '@/components/graphics/postdonateSmall';
import { cn } from '@sglara/cn';
import Link from 'next/link';

export default function Header({
  suffix = 'Verify',
  className,
  menuClassName,
}: {
  suffix?: string;
  className?: string;
  menuClassName?: string;
}) {
  return (
    <header
      className={cn('flex items-center justify-between rounded-tr-xl bg-stone-200 p-5', className)}
    >
      <h2 className="flex rounded-t bg-stone-200">
        <Link
          className="text-brand-500 flex items-baseline gap-x-[0.2em] text-[1.25rem] font-bold xl:text-[2rem]"
          href="/"
        >
          PostDonate
          <PostdonateSmall className="inline-block h-[0.7em] w-auto align-baseline" />
          {suffix}
        </Link>
      </h2>
      <Menu className={menuClassName} />
    </header>
  );
}
