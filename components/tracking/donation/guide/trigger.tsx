'use client';

import { CircleHelp } from 'lucide-react';

export default function GuideTrigger() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event('open-tracking-guide'))}
      className="inline-flex items-center gap-px rounded border-[0.5px] border-stone-400 py-[3px] pr-[3px] pl-1.5 text-xs leading-[1.05] font-normal text-stone-700"
    >
      View Guide <CircleHelp className="size-4" strokeWidth={1.25} />
    </button>
  );
}
