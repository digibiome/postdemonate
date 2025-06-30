'use client';
import { useFloating, autoPlacement, arrow, offset, FloatingArrow, size } from '@floating-ui/react';
import { useContext, useState, useRef, useEffect } from 'react';
import { AckContext } from './context';
import Clock from '@/components/graphics/clock';
import clsx from 'clsx';
import { WorkSansType } from '@/libraries/fonts';

export default function Period() {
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
      arrow({
        element: arrowRef,
      }),
      offset({ mainAxis: 7 }),
      size({
        apply({ availableWidth, elements }) {
          elements.floating.style.maxWidth = `${Math.min(Math.max(0, availableWidth), 300)}px`;
        },
      }),
    ],
  });
  useEffect(() => {
    if (current === 'period') {
      setOpen(true);
    } else {
      setOpen(false);
    }
  }, [current, open]);
  return (
    <th className="flex items-center gap-1 self-stretch border-y border-y-stone-300 py-1 ps-4 md:ps-9">
      <span ref={refs.setReference}>
        <Clock className="box-content h-3 w-3 px-1.5 py-1" />
      </span>
      <span className="hidden pe-6 sm:inline">Period</span>
      {open && (
        <div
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
          <h3 className="font-semibold">Time Period</h3>
          <p>
            Time period between this report is opened to record donations until it is then closed
          </p>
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
                  setCurrent('status');
                }}
                type="button"
                className="flex-grow rounded-xl border border-stone-300 px-4 py-3 text-center"
              >
                1/6 · Next
              </button>
            </li>
          </menu>
        </div>
      )}
    </th>
  );
}
