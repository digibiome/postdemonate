'use client';
import { arrow, autoPlacement, FloatingArrow, offset, size, useFloating } from '@floating-ui/react';
import { useContext, useEffect, useRef, useState } from 'react';
import { AckContext } from './context';
export default function Report() {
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
    if (current === 'report') {
      setOpen(true);
    } else {
      setOpen(false);
    }
  }, [current, open]);
  return (
    <>
      <p
        ref={refs.setReference}
        className="xs:text-base ms-4 border-s border-s-stone-400 ps-4 text-sm leading-none"
      >
        Acknowledgement Report <span className="text-xs">v0</span>
      </p>
      {open && (
        <div
          ref={refs.setFloating}
          className="rounded bg-stone-700 px-4 py-3 text-base text-stone-300 shadow-2xl"
          style={floatingStyles}
        >
          <FloatingArrow
            ref={arrowRef}
            context={floatingContext}
            tipRadius={4}
            width={12}
            height={8}
            className="fill-stone-700"
          />
          <h2 className="font-semibold">Introduction</h2>
          <p>
            An acknowledgement report lists all donations for a charity campaign accepted by a
            fundraising partner within time period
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
                Skip
              </button>
            </li>
            <li className="flex flex-grow">
              <button
                onClick={() => {
                  setOpen(false);
                  setCurrent('period');
                }}
                type="button"
                className="flex-grow rounded-xl border border-stone-300 px-4 py-3 text-center"
              >
                Start tour
              </button>
            </li>
          </menu>
        </div>
      )}
    </>
  );
}
