'use client';

import type { TrackingTimelineNode } from '@/services/tracking/presentation';
import { ChevronRight, Minus, Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

function dateParts(date: Date, timezone: string) {
  const value = new Date(date);
  return {
    date: new Intl.DateTimeFormat('en-MY', {
      timeZone: timezone,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(value),
    time: new Intl.DateTimeFormat('en-MY', {
      timeZone: timezone,
      hour: 'numeric',
      minute: '2-digit',
    }).format(value),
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
    <ol className="relative grid gap-0" aria-label="Donation timeline">
      {nodes.map((node, index) => {
        const stamp = dateParts(node.date, timezone);
        const expanded = open[node.code];
        return (
          <li key={node.code} className="grid grid-cols-[4.75rem_1.25rem_minmax(0,1fr)] gap-x-2">
            <p className="pt-4 text-right text-[0.68rem] leading-tight text-stone-500">
              <span className="block font-semibold text-stone-700">{stamp.date}</span>
              {stamp.time}
            </p>
            <div className="relative flex justify-center">
              {index < nodes.length - 1 && (
                <span className="absolute top-5 bottom-0 w-px bg-stone-400" aria-hidden="true" />
              )}
              <span
                className={`relative mt-4 size-2.5 rounded-full border-2 border-stone-200 ${node.state === 'future' ? 'bg-stone-400' : 'bg-brand-500'}`}
              />
            </div>
            <article className="border-b border-stone-300 py-3 last:border-0">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setOpen((current) => ({ ...current, [node.code]: !expanded }))}
                className="flex w-full items-start gap-3 py-1 text-left"
              >
                <span className="grow">
                  <span className="block text-[0.68rem] font-semibold tracking-wider text-stone-500">
                    {node.code}
                  </span>
                  <span className="font-semibold">{node.title}</span>
                </span>
                <span
                  className="mt-1 grid size-7 shrink-0 place-items-center rounded-full border border-stone-300"
                  aria-hidden="true"
                >
                  {expanded ? <Minus className="size-3.5" /> : <Plus className="size-3.5" />}
                </span>
              </button>
              {expanded && (
                <div className="grid gap-2 pb-2 text-sm leading-relaxed text-stone-600">
                  <p>{node.description}</p>
                  {node.links.map((link) => (
                    <Link
                      key={link.href}
                      className="text-brand-600 decoration-brand-200 flex items-center gap-1 font-semibold underline underline-offset-4"
                      href={link.href}
                    >
                      {link.label}
                      <ChevronRight className="size-3.5" />
                    </Link>
                  ))}
                </div>
              )}
            </article>
          </li>
        );
      })}
    </ol>
  );
}
