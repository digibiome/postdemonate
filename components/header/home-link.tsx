import Link from 'next/link';
import PostdonateSmall from '@/components/graphics/postdonateSmall';

export default function HomeLink({ className }: { className?: string }) {
  const url = process.env.NEXT_PUBLIC_HOME_URL || '/';
  return (
    <Link href={url} className={`inline-flex lg:text-lg ${className}`}>
      <span className="dark:text-brand-300 py-[0.5em] font-bold tracking-[-0.5] text-blue-700">
        <PostdonateSmall className="me-[0.2em] inline-block h-[0.7em] w-auto align-baseline" />
        Postdonate
      </span>
    </Link>
  );
}
