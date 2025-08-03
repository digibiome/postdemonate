'use client';
import Para from '@/components/graphics/para';
import Print from '@/components/graphics/print';
import Share from '@/components/graphics/share';
import { SummaryContext } from '@/components/reports/context';
import Start from '@/components/reports/start';
import clsx from 'clsx';
import { useContext, useEffect, useState } from 'react';

export default function SummaryFooter({
  children,
  caption,
}: {
  children: React.ReactNode;
  caption: string;
}) {
  return (
    <footer className="sticky bottom-0 flex max-w-full gap-2 overflow-x-auto bg-gradient-to-t from-stone-200 via-stone-200 to-stone-200/0 px-4 py-5 text-sm sm:px-5 print:hidden">
      <SummaryButton />
      <ShareButton caption={caption} />
      <PrintButton />
      <Start className="rounded-xl bg-stone-700 px-3 py-1 text-stone-300 sm:px-4" />
      <SummaryDialog className="grid gap-y-2 px-4 py-5 leading-[1.35] text-stone-600 sm:max-w-md">
        {children}
      </SummaryDialog>
    </footer>
  );
}
function SummaryButton() {
  const summary = useContext(SummaryContext);
  return (
    <button
      type="button"
      className="flex flex-grow items-center gap-2 rounded-xl border border-stone-300 bg-stone-200 px-3 py-1 text-start sm:px-4"
      onClick={() => summary?.current?.showModal()}
    >
      <Para className="size-[1em]" />
      <span className="w-0 min-w-full overflow-x-hidden overflow-ellipsis whitespace-nowrap">
        Report Summary
      </span>
    </button>
  );
}
function PrintButton() {
  return (
    <button
      type="button"
      className="rounded-xl border border-stone-300 bg-stone-200 px-2 py-1"
      onClick={() => {
        window.print();
      }}
      title="Print Report"
    >
      <Print className="size-[1em]" />
      <span className="sr-only">Print</span>
    </button>
  );
}
function ShareButton({ caption }: { caption: string }) {
  const [shareable, setShareable] = useState(false);
  useEffect(() => {
    // Check if the Web Share API is supported
    if ('share' in navigator) {
      setShareable(true); // If the browser does not support the Web Share API, do not render the button
    }
  }, []);

  return (
    shareable && (
      <button
        type="button"
        className="rounded-xl border border-stone-300 bg-stone-200 px-2 py-1"
        onClick={() =>
          navigator
            .share({
              title: 'DonAid Report',
              text: caption,
              url: window.location.href,
            })
            .catch((error) => {
              console.error('Error sharing:', error);
            })
        }
        title="Share Report"
      >
        <Share className="size-[1em]" />
        <span className="sr-only">Share</span>
      </button>
    )
  );
}
function SummaryDialog({ children, className }: { children: React.ReactNode; className?: string }) {
  const summary = useContext(SummaryContext);
  return (
    <dialog ref={summary} className="group">
      <section className="dialog__bg">
        <button className="dialog__bgclose" onClick={() => summary?.current?.close()}>
          Close
        </button>
        <section className={clsx(className, 'dialog__fg')}>{children}</section>
      </section>
    </dialog>
  );
}
