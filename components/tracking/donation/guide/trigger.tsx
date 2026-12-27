'use client';

import { CircleHelp } from 'lucide-react';

export default function GuideTrigger() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event('open-tracking-guide'))}
      className="border-line-strong text-ink inline-flex items-center gap-px rounded border-[0.5px] py-[3px] pr-[3px] pl-1.5 text-xs leading-[1.05] font-normal"
    >
      View Guide <CircleHelp className="size-4" strokeWidth={1.25} />
    </button>
  );
}
