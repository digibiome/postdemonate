'use client';
import { useContext } from 'react';
import { HighlightContext, DonationContext } from './context';
import clsx from 'clsx';
import { useSearchParams } from 'next/navigation';

export default function HighlightableRow({
  className = 'relative text-sm whitespace-nowrap [&_td]:border-b-[0.5px] [&_td]:border-b-stone-300',
  children,
  tag,
}: {
  className?: string;
  children: React.ReactNode;
  tag?: string;
}) {
  const searchParams = useSearchParams();
  const donationTag = searchParams.get('tag');
  const highlight = useContext(HighlightContext);
  const [donation] = useContext(DonationContext) || [null];
  return (
    <tr
      ref={donationTag === tag ? highlight : null}
      className={clsx(
        className,
        donationTag === tag && donation === null
          ? '[&_td]:bg-blue-300/50 [&_td]:text-blue-950 [&:hover_td]:bg-blue-400 [&:hover_td]:text-blue-50'
          : donation?.tag === tag
            ? '[&_td]:bg-stone-300'
            : '[&_td]:bg-stone-100 [&:hover_td]:bg-stone-200',
      )}
      onClick={(event) => event.currentTarget.querySelector('button')?.click()}
    >
      {children}
    </tr>
  );
}
