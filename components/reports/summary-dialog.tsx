'use client';
import { useContext } from 'react';
import { SummaryContext } from './context';
import clsx from 'clsx';

export default function SummaryDialog({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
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
