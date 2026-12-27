'use client';

import { FileCheck2, HandHeart, Landmark, Route, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const sections = [
  [
    HandHeart,
    'Roles',
    'Partner acknowledges and remits the donation, Trustee receives and schedules it, and Charity receives the released funds.',
  ],
  [
    Landmark,
    'Statuses',
    'The status card shows who currently owns the next action. Notified means a partner remittance or trustee delivery is delayed.',
  ],
  [
    Route,
    'Timeline',
    'Open any DON, RMD, REM, or DLV row to review that stage. Past and future stages stay collapsed by default.',
  ],
  [
    FileCheck2,
    'Reports',
    'Linked reports are the audit trail for acknowledgement, remittance, reminders, payment advice, schedules, and reconciliation.',
  ],
] as const;

export default function TrackingGuide() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const openGuide = () => setOpen(true);
    window.addEventListener('open-tracking-guide', openGuide);
    return () => window.removeEventListener('open-tracking-guide', openGuide);
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
    if (!open && element?.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="tracking-guide-title"
      className="bg-panel text-ink m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100%-2rem))] overflow-y-auto rounded-2xl p-0 shadow-2xl backdrop:bg-stone-900/60"
      onCancel={(event) => {
        event.preventDefault();
        setOpen(false);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <header className="border-line bg-panel sticky top-0 flex items-center justify-between border-b px-5 py-4">
        <div>
          <h2 id="tracking-guide-title" className="font-semibold">
            Tracking Guide
          </h2>
          <p className="text-ink-muted mt-0.5 text-xs">How to read this donation journey</p>
        </div>
        <button type="button" aria-label="Close Tracking Guide" onClick={() => setOpen(false)}>
          <X className="size-5" />
        </button>
      </header>
      <div className="grid gap-5 p-5 sm:p-7">
        {sections.map(([Icon, title, copy]) => (
          <section key={title} className="grid grid-cols-[2.5rem_1fr] gap-3">
            <span className="bg-brand-tint text-brand-600 dark:text-brand-300 grid size-10 place-items-center rounded-full">
              <Icon className="size-5" />
            </span>
            <div>
              <h3 className="font-semibold">{title}</h3>
              <p className="text-ink-soft mt-1 text-sm leading-relaxed">{copy}</p>
            </div>
          </section>
        ))}
      </div>
    </dialog>
  );
}
