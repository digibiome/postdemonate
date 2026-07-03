'use client';

import { Drawer } from '@base-ui/react/drawer';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

function useDesktop() {
  const [desktop, setDesktop] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(min-width: 640px)');
    const update = () => setDesktop(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return desktop;
}

export default function ResponsiveOverlay({
  open,
  onOpenChange,
  title,
  description,
  children,
  snapPoints,
  className = '',
  hideHeader = false,
  desktopClassName = '',
  mobileClassName = '',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  snapPoints?: Drawer.Root.Props['snapPoints'];
  className?: string;
  hideHeader?: boolean;
  desktopClassName?: string;
  mobileClassName?: string;
}) {
  const desktop = useDesktop();
  const dialog = useRef<HTMLDialogElement>(null);
  const [snapPoint, setSnapPoint] = useState<Drawer.Root.SnapPoint | null>(snapPoints?.[0] ?? null);

  useEffect(() => {
    if (!desktop) return;
    const element = dialog.current;
    if (open && !element?.open) element?.showModal();
    if (!open && element?.open) element.close();
  }, [desktop, open]);

  const panel = (
    <div
      className={`relative min-h-0 overflow-y-auto bg-stone-100 text-stone-700 ${snapPoints ? 'h-full' : ''} ${className}`}
    >
      {!hideHeader && (
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-300 bg-stone-100/95 px-5 py-3 backdrop-blur">
          <div>
            <h2 className="font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-stone-500">{description}</p>}
          </div>
          <button
            type="button"
            className="grid size-9 place-items-center rounded-full border border-stone-300"
            aria-label={`Close ${title}`}
            onClick={() => onOpenChange(false)}
          >
            <X className="size-4" />
          </button>
        </div>
      )}
      {children}
    </div>
  );

  if (desktop) {
    return (
      <dialog
        ref={dialog}
        aria-label={title}
        className={`m-auto max-h-[calc(100dvh-3rem)] w-[min(46rem,calc(100%-3rem))] overflow-hidden rounded-2xl bg-transparent p-0 shadow-2xl backdrop:bg-stone-900/60 ${desktopClassName}`}
        onCancel={(event) => {
          event.preventDefault();
          onOpenChange(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) onOpenChange(false);
        }}
      >
        {panel}
      </dialog>
    );
  }

  return (
    <Drawer.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && snapPoints) setSnapPoint(snapPoints[0] ?? null);
        onOpenChange(nextOpen);
      }}
      snapPoints={snapPoints}
      snapPoint={snapPoints ? snapPoint : undefined}
      onSnapPointChange={setSnapPoint}
      swipeDirection="down"
    >
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-40 bg-stone-900/60 transition-opacity data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-end">
          <Drawer.Popup
            className={`responsive-drawer-popup relative w-full overflow-hidden rounded-t-3xl bg-stone-100 shadow-2xl transition-transform outline-none data-[ending-style]:translate-y-full data-[starting-style]:translate-y-full ${snapPoints ? 'responsive-drawer-popup--snap h-[calc(100dvh-0.75rem)]' : 'max-h-[calc(100dvh-0.75rem)]'} ${mobileClassName}`}
          >
            {snapPoints ? (
              <button
                type="button"
                aria-label={
                  Object.is(snapPoint, snapPoints.at(-1)) ? `Collapse ${title}` : `Expand ${title}`
                }
                className="absolute top-0 left-1/2 z-20 grid h-8 w-16 -translate-x-1/2 place-items-center"
                onClick={() =>
                  setSnapPoint((current) =>
                    Object.is(current, snapPoints.at(-1))
                      ? (snapPoints[0] ?? null)
                      : (snapPoints.at(-1) ?? null),
                  )
                }
              >
                <span className="h-1 w-10 rounded-full bg-stone-400" />
              </button>
            ) : !hideHeader ? (
              <div className="absolute top-2 left-1/2 z-20 h-1 w-10 -translate-x-1/2 rounded-full bg-stone-400" />
            ) : null}
            <Drawer.Title className="sr-only">{title}</Drawer.Title>
            {description && (
              <Drawer.Description className="sr-only">{description}</Drawer.Description>
            )}
            <Drawer.Content className="h-full">{panel}</Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
