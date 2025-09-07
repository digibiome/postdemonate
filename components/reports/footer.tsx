'use client';
import Para from '@/components/graphics/para';
import Print from '@/components/graphics/print';
import Share from '@/components/graphics/share';
import { SummaryContext } from '@/components/reports/context';
import Start from '@/components/reports/start';
import { useContext, useEffect, useState } from 'react';

export default function SummaryFooter({
  children,
  caption,
}: {
  children: React.ReactNode;
  caption: string;
}) {
  return (
    <footer className="sticky bottom-0 flex max-w-full gap-2 overflow-x-auto bg-gradient-to-t from-stone-200 via-stone-200 to-stone-200/0 px-4 py-5 text-sm lg:px-0 print:hidden">
      <SummaryButton />
      <PrintButton />
      <ShareButton caption={caption} />
      <Start className="rounded-full border border-stone-300 bg-white p-3 sm:px-4" />
      <SummaryDialog>{children}</SummaryDialog>
    </footer>
  );
}
function SummaryButton() {
  const summary = useContext(SummaryContext);
  return (
    <button
      type="button"
      className="flex flex-1 items-center gap-2 overflow-x-hidden rounded-full border border-stone-300 bg-white p-3 text-start overflow-ellipsis whitespace-nowrap sm:px-4"
      onClick={() => summary?.current?.showModal()}
    >
      <Para className="size-[1.25em] shrink-0" strokeWidth={1.75} />
      <span className="min-w-0 flex-1 overflow-x-hidden font-medium overflow-ellipsis">
        Report Summary
      </span>
    </button>
  );
}
function PrintButton() {
  return (
    <button
      type="button"
      className="rounded-full border border-stone-300 bg-stone-200 p-3"
      onClick={() => {
        window.print();
      }}
      title="Print Report"
    >
      <Print className="size-[1.25em]" />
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
        className="rounded-full border border-stone-300 bg-stone-200 p-3"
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
        <Share className="size-[1.25em]" />
        <span className="sr-only">Share</span>
      </button>
    )
  );
}
function SummaryDialog({ children, className }: { children: React.ReactNode; className?: string }) {
  const summary = useContext(SummaryContext);
  return (
    <dialog ref={summary} className="group">
      <section className="fixed inset-0 isolate grid grid-rows-1 bg-stone-700/75">
        <button
          className="col-[1] row-[1] grid items-end px-4 py-2 text-center text-sm text-stone-50 sm:p-8"
          onClick={() => summary?.current?.close()}
        >
          Close
        </button>
        <section className="grid gap-y-2 bg-stone-200 px-4 py-5 leading-[1.35] text-stone-600 sm:col-[1] sm:row-[1] sm:max-w-lg sm:[place-self:safe_center]">
          {children}
        </section>
      </section>
    </dialog>
  );
}
