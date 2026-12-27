import Menu from '@/components/shared/header/menu';
import PostdonateSmall from '@/components/graphics/postdonateSmall';
import { cn } from '@sglara/cn';
import Link from 'next/link';

export default function Header({
  suffix,
  className,
  menuClassName,
}: {
  suffix?: string;
  className?: string;
  menuClassName?: string;
}) {
  return (
    <header
      className={cn('bg-page flex items-center justify-between rounded-tr-xl p-5', className)}
    >
      <h2 className="bg-page flex rounded-t">
        <Link
          className="text-brand flex items-baseline gap-x-[0.2em] text-[1.25rem] font-bold xl:text-[2rem]"
          href="/"
        >
          Postdonate
          <PostdonateSmall className="inline-block h-[0.7em] w-auto align-baseline" />
          {suffix}
        </Link>
      </h2>
      <Menu className={menuClassName} />
    </header>
  );
}
