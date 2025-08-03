'use client';
import clsx from 'clsx';
import Link from 'next/link';

export default function Timeline({
  stage,
  current,
  primaryLink,
  secondaryLink,
  tertiaryLink,
  details,
}: {
  stage: number;
  current: number;
  details: {
    datestamp: string;
    title: string;
    description: string;
  };
  primaryLink?: { href: string; text: string };
  secondaryLink?: { href: string; text: string };
  tertiaryLink?: { href: string; text: string };
}) {
  return (
    <details
      className={clsx('timeline text-xs', {
        'text-stone-500': current < stage,
        'text-stone-700': current >= stage,
      })}
      open={current === stage}
    >
      <summary className="flex gap-x-2.75">
        <span className="mx-0.5 flex flex-col items-center">
          <span
            className={clsx('h-4 w-px', {
              'bg-stone-300': current < stage,
              'bg-gradient-to-b from-stone-500 to-blue-900': current === stage,
              'bg-stone-500': current > stage,
            })}
          ></span>
          <svg
            className={clsx('rounded-full', {
              'border border-stone-300 bg-stone-200 text-stone-400': current < stage,
              'bg-blue-900 text-blue-200': current === stage,
              'border border-stone-700 bg-stone-200 text-stone-700': current > stage,
            })}
            stroke="currentColor"
            viewBox="0 0 20 20"
            width={20}
            height={20}
          >
            <line x1={10} y1={5} x2={10} y2={15} />
            <line
              className="origin-center transition [.timeline:open_&]:rotate-90"
              x1={5}
              y1={10}
              x2={15}
              y2={10}
            />
          </svg>
        </span>
        <span className="pt-4.5 leading-none">
          <span className={clsx(current >= stage && 'font-medium')}>{details.datestamp}</span>{' '}
          <span className="text-current/75 italic">{details.title}</span>
        </span>
      </summary>
      <div className="flex items-stretch gap-x-2.75 ps-[0.5px]">
        <span
          className={clsx('mx-2.75 w-px bg-gradient-to-b', {
            'from-stone-300 to-stone-300': current < stage,
            'from-blue-900 to-stone-300': current === stage,
            'from-stone-500 to-stone-300': current > stage,
          })}
        ></span>
        <div className="grid pb-2 text-current/80">
          {tertiaryLink ? (
            <>
              <p>Remittance was delayed</p>
              <p className="leading-[1.5]">
                {primaryLink && (
                  <Link className="text-blue-800" href={primaryLink.href}>
                    {primaryLink.text}
                  </Link>
                )}
                <span> · </span>
                <Link className="text-blue-800" href={tertiaryLink.href}>
                  {tertiaryLink.text}
                </Link>
              </p>
              <p>{details.description}</p>
              {secondaryLink && (
                <Link className="text-blue-800" href={secondaryLink.href}>
                  {secondaryLink.text}
                </Link>
              )}
            </>
          ) : (
            <>
              <p>{details.description}</p>
              <p className="leading-[1.5]">
                {primaryLink && (
                  <Link className="text-blue-800" href={primaryLink.href}>
                    {primaryLink.text}
                  </Link>
                )}
                {secondaryLink && <span> · </span>}
                {secondaryLink && (
                  <Link className="text-blue-800" href={secondaryLink.href}>
                    {secondaryLink.text}
                  </Link>
                )}
              </p>
            </>
          )}
        </div>
      </div>
    </details>
  );
}
