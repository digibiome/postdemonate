'use client';

import { useDialogNavigation } from '@/components/shared/dialog/handler';
import { useEffect, useRef } from 'react';

export default function DonationSummaryDialog({ children }: { children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { handleCancel } = useDialogNavigation();

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      element.showModal();
      element.focus();
    }
  }, []);

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-label="Donation summary"
      className="m-0 h-dvh max-h-dvh w-full max-w-full snap-y snap-mandatory overflow-y-auto bg-transparent p-0 text-left outline-none backdrop:bg-stone-900/60 sm:m-auto sm:h-[466px] sm:max-h-[calc(100dvh-3rem)] sm:w-[720px] sm:max-w-[calc(100vw-3rem)] sm:snap-none sm:overflow-y-auto"
      onCancel={(event) => {
        event.preventDefault();
        handleCancel();
      }}
    >
      <form id="donation-summary-dismiss" method="dialog" onSubmit={handleCancel} />
      <button
        type="button"
        tabIndex={-1}
        aria-label="Dismiss donation summary"
        className="block h-[calc(50dvh+6px)] w-full snap-start border-0 bg-transparent p-0 sm:hidden"
        onClick={handleCancel}
      />
      <div className="w-full snap-start snap-always sm:contents">{children}</div>
    </dialog>
  );
}
