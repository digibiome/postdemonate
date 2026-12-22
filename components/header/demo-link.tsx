import Link from 'next/link';
import PostdonateSmall from '../graphics/postdonateSmall';
import clsx from 'clsx';

export default function DemoLink({ className }: { className?: string }) {
  const url = process.env.NEXT_PUBLIC_DEMO_URL || '/';
  return (
    <Link className={clsx('text-stone-500', className)} href={url}>
      <PostdonateSmall className="inline-block h-[0.7em] w-auto align-baseline" />{' '}
      <span className="xs:inline hidden font-bold tracking-[-0.5] text-blue-700">PostDonate</span>{' '}
      Demo
    </Link>
  );
}
