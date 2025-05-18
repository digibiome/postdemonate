'use client';
import clsx from 'clsx';
import { useRef } from 'react';

export default function QRDialog({
  children,
  className,
  tag,
}: {
  children: React.ReactNode;
  className?: string;
  tag: string;
}) {
  const qrRef = useRef<HTMLDialogElement>(null);
  return (
    <dialog className={clsx(className)} ref={qrRef} id="qr-dialog">
      <section className="dialog__bg">
        <button className="dialog__bgclose" onClick={() => qrRef.current?.close()}>
          Close
        </button>
        <article className="dialog__fg grid">
          <h4 className="dialog__title">QR Code</h4>
          <div className="mx-3 grid place-items-center py-6">{children}</div>
          <button
            className="mx-3 rounded-xl bg-blue-600 p-4 text-blue-100"
            onClick={async () => {
              await navigator.clipboard.writeText(tag);
              qrRef.current?.close();
            }}
          >
            Copy tracking number
          </button>
          <button
            className="mx-3 mb-3 rounded-xl border border-stone-300 p-4"
            onClick={() => qrRef.current?.close()}
          >
            Close
          </button>
        </article>
      </section>
    </dialog>
  );
}
