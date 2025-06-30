'use client';
import { useFloating, autoPlacement, arrow, offset, FloatingArrow, size } from '@floating-ui/react';
import { useContext, useState, useRef, useEffect } from 'react';
import { AckContext } from './context';
import clsx from 'clsx';
import { WorkSansType } from '@/libraries/fonts';

export default function Total({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const context = useContext(AckContext);
  if (!context) {
    throw new Error('No tour context found');
  }
  const [current, setCurrent] = context;
  const [open, setOpen] = useState(false);
  const arrowRef = useRef(null);
  const {
    refs,
    floatingStyles,
    context: floatingContext,
  } = useFloating({
    placement: 'bottom-start',
    open,
    strategy: 'absolute',
    middleware: [
      autoPlacement({
        alignment: 'start',
      }),
      offset({ mainAxis: 7 }),
      size({
        apply({ availableWidth, elements }) {
          elements.floating.style.maxWidth = `${Math.min(Math.max(0, availableWidth), 300)}px`;
        },
      }),
      arrow({
        element: arrowRef,
      }),
    ],
  });
  useEffect(() => {
    if (current === 'total') {
      setOpen(true);
    } else {
      setOpen(false);
    }
  }, [current, open]);
  return (
    <div ref={refs.setReference} className={className}>
      {children}
      {open && (
        <span
          ref={refs.setFloating}
          style={floatingStyles}
          className={clsx(
            WorkSansType.className,
            'rounded bg-stone-700 px-4 py-3 text-base text-stone-300',
          )}
        >
          <FloatingArrow
            ref={arrowRef}
            context={floatingContext}
            className="fill-stone-700"
            width={12}
            height={8}
            tipRadius={4}
          />
          <h3 className="font-semibold">Total donations</h3>
          <p>The total donation amount and count listed on this report</p>
          <menu className="xs:flex-row mt-4 flex flex-col-reverse">
            <li className="flex flex-grow">
              <button
                onClick={() => {
                  setOpen(false);
                  setCurrent('start');
                }}
                type="button"
                className="flex-grow px-4 py-3 text-center"
              >
                Dismiss
              </button>
            </li>
            <li className="flex flex-grow">
              <button
                onClick={() => {
                  setOpen(false);
                  setCurrent('charity');
                }}
                type="button"
                className="flex-grow rounded-xl border border-stone-300 px-4 py-3 text-center"
              >
                5/6 · Next
              </button>
            </li>
          </menu>
        </span>
      )}
    </div>
  );
}
