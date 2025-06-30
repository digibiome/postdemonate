'use client';
import { useFloating, autoPlacement, arrow, offset, FloatingArrow, size } from '@floating-ui/react';
import { useContext, useState, useRef, useEffect } from 'react';
import { AckContext } from './context';
import clsx from 'clsx';
import { WorkSansType } from '@/libraries/fonts';
import News from '@/components/graphics/news';

export default function Status() {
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
        apply({ availableWidth, availableHeight, elements }) {
          elements.floating.style.maxWidth = `${Math.min(Math.max(0, availableWidth), 300)}px`;
          elements.floating.style.maxHeight = `${Math.max(0, availableHeight)}px`;
        },
      }),
    ],
  });
  useEffect(() => {
    if (current === 'status') {
      setOpen(true);
    } else {
      setOpen(false);
    }
  }, [current, open]);
  return (
    <th className="flex items-baseline gap-1 py-1 ps-4 md:ps-9">
      <span className="self-center" ref={refs.setReference}>
        <News className="box-content h-3 w-3 px-1.5" />
      </span>
      <span className="hidden pe-6 sm:inline">Status</span>
      {open && (
        <div
          ref={refs.setFloating}
          style={floatingStyles}
          className={clsx(
            WorkSansType.className,
            'overflow-y-auto rounded bg-stone-700 px-4 py-3 text-base text-stone-300',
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
          <h3 className="font-semibold">Report Status</h3>
          <ul>
            <li>
              <h4 className="font-bold">Open</h4>
              <p>
                The report is still open to log incoming donations. It will close at the end of the
                specified time period
              </p>
            </li>
            <li>
              <h4 className="font-bold">Closed</h4>
              <p>
                When the report is closed from logging incoming donations, it will later be compiled
                with other acknowledgement reports in a remittance advice
              </p>
            </li>
            <li>
              <h4 className="font-bold">Issued</h4>
              <p>
                The report has been compiled in a remittance advice linked next to the report status
                for the fundraising partner to send the total donation amount to the trustees
              </p>
            </li>
            <li>
              <h4 className="font-bold">Remitted</h4>
              <p>
                The trustees have received the total donation amount. Refer the remittance advice
                for further audit trail
              </p>
            </li>
          </ul>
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
                  setCurrent('campaign');
                }}
                type="button"
                className="flex-grow rounded-xl border border-stone-300 px-4 py-3 text-center"
              >
                2/6 · Next
              </button>
            </li>
          </menu>
        </div>
      )}
    </th>
  );
}
