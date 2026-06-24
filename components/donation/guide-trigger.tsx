'use client';

import { CircleHelp } from 'lucide-react';

export default function GuideTrigger() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event('open-tracking-guide'))}
      className="text-brand-600 inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4"
    >
      View Guide <CircleHelp className="size-3.5" />
    </button>
  );
}
