'use client';

import type { TrackingTimelineNode } from '@/components/donation';
import Minus from '@/components/graphics/minus';
import Next from '@/components/graphics/next';
import Plus from '@/components/graphics/plus';
import { cn } from '@sglara/cn';
import Link from 'next/link';
import { useState } from 'react';

function dateParts(date: Date, timezone: string) {
  const value = new Date(date);
  const dateParts = new Intl.DateTimeFormat('en-MY', {
    timeZone: timezone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(value);
  const timeParts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(value);
  const time = Object.fromEntries(timeParts.map(({ type, value }) => [type, value]));
  return {
    date: dateParts,
    time: `${time.hour}:${time.minute}${time.dayPeriod.toUpperCase()}`,
  };
}

export default function TrackingTimeline({
  nodes,
  timezone,
}: {
  nodes: TrackingTimelineNode[];
  timezone: string;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(nodes.map((node) => [node.code, node.defaultOpen])),
  );

  return (
    <ol
      className="w-full overflow-x-clip pb-6 pl-5 sm:ml-[50%] sm:w-[50%] sm:overflow-x-visible sm:pb-0 sm:pl-0"
      aria-label="Donation timeline"
    >
      {nodes.map((node) => {
        const stamp = dateParts(node.date, timezone);
        const expanded = open[node.code] ?? false;
        const current = node.state === 'current';
        return (
          <li
            key={node.code}
            className={cn(
              'relative border-l-[0.5px] px-5 py-6',
              node.state === 'current'
                ? 'border-brand-300'
                : node.state === 'past'
                  ? 'border-stone-400'
                  : 'border-stone-300',
            )}
          >
            <button
              type="button"
              aria-expanded={expanded}
              aria-label={`${expanded ? 'Collapse' : 'Expand'} ${node.title}`}
              onClick={() =>
                setOpen((currentOpen) => ({
                  ...currentOpen,
                  [node.code]: !expanded,
                }))
              }
              className="block w-full text-left"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-6 -left-[8.5px] grid size-4 place-items-center rounded-full border-[0.5px]',
                  current
                    ? 'border-brand-500 bg-brand-500 text-white'
                    : node.state === 'past'
                      ? 'border-stone-500 bg-stone-500 text-white'
                      : 'border-stone-300 bg-stone-100 text-stone-400',
                )}
              >
                {expanded ? (
                  <Minus className="size-2.5" strokeWidth={1.5} />
                ) : (
                  <Plus className="size-2.5" strokeWidth={1.5} />
                )}
              </span>
              <span className="flex items-center gap-1.5 text-sm leading-none whitespace-nowrap">
                <span
                  className={cn(
                    'font-medium tracking-[-0.03em] tabular-nums',
                    current ? 'text-stone-700' : 'text-stone-500',
                  )}
                >
                  {stamp.date}
                  {node.state === 'future' ? '' : `, ${stamp.time}`}
                </span>
                <span className="font-normal tracking-[-0.05em] text-stone-500">{node.title}</span>
              </span>
            </button>

            {expanded && node.details.length > 0 && (
              <div className="mt-2.5 grid gap-3 text-sm leading-[1.35] tracking-[-0.02em]">
                {node.details.map((detail, index) => (
                  <div className="grid gap-1" key={`${node.code}-${index}`}>
                    <p className={detail.tone === 'muted' ? 'text-stone-500' : 'text-stone-700'}>
                      {detail.description}
                    </p>
                    {detail.link && (
                      <Link
                        className="text-brand-600 flex w-fit items-center font-medium"
                        href={detail.link.href}
                      >
                        {detail.link.label}
                        <Next className="size-2" strokeWidth={2} />
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
