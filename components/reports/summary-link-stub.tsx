import Forward from '@/components/graphics/forward';
import Link from 'next/link';

export default function SummaryLink({
  children,
  href,
}: {
  children: React.ReactNode;
  href: string;
}) {
  return (
    <Link
      className="inline-flex items-center justify-between gap-x-1 rounded border border-stone-300 bg-stone-700 px-3 py-2 text-stone-100"
      href={href}
    >
      {children}
      <Forward className="size-2.5" />
    </Link>
  );
}
