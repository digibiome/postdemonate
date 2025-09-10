'use client';
import Forward from '@/components/graphics/forward';
import { cn } from '@sglara/cn';
import { useState } from 'react';
export default function AirMalaysia({
  formAction,
  isPending,
}: {
  formAction: (payload: FormData) => void;
  isPending: boolean;
}) {
  const [dialogOpen, setDialogOpen] = useState(true);
  return (
    <article className="relative grid max-h-full grid-rows-[auto_1fr_auto] overflow-y-auto rounded-md bg-stone-200 text-stone-700">
      <header className="bg-red-500 px-4 pt-4 pb-3 text-center text-2xl leading-none text-red-50">
        <h4 className="font-extrabold italic">AirMalaysia</h4>
      </header>
      <section>
        <h5 className={`p-4 text-center text-lg font-extrabold uppercase`}>Boarding pass</h5>
        <article className="grid gap-y-2 px-4">
          <dl className="grid grid-cols-[1fr_auto_1fr]">
            <div className="text-end">
              <dt>From</dt>
              <dd className="text-4xl font-bold">KUL</dd>
              <dd>Kuala Lumpur</dd>
              <dd>10:50 AM</dd>
            </div>
            <Forward className="mb-4 size-6 self-center" strokeWidth={5} />
            <div>
              <dt>To</dt>
              <dd className="text-4xl font-bold">BKK</dd>
              <dd>Bangkok</dd>
              <dd>12:10 PM</dd>
            </div>
          </dl>
          <dl>
            <dt className="font-bold">Passenger</dt>
            <dd>Donald Aiden</dd>
          </dl>
          <dl className="grid grid-flow-col">
            <div>
              <dt className="font-bold">Flight</dt>
              <dd>A707</dd>
            </div>
            <div>
              <dt className="font-bold">Seat</dt>
              <dd>12A</dd>
            </div>
            <div>
              <dt className="font-bold">Gate</dt>
              <dd>A12</dd>
            </div>
          </dl>
          <dl>
            <div>
              <dt className="font-bold">Terminal</dt>
              <dd>1C</dd>
            </div>
            <div>
              <dt className="font-bold">Class</dt>
              <dd>Economy</dd>
            </div>
          </dl>
        </article>
      </section>
      <footer className="mt-auto grid items-end gap-y-1.5 px-4 pt-2 pb-4 text-end">
        <p>
          <span>SST (8%) </span>1.72
        </p>
        <p>
          <span>Total </span>23.22
        </p>
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="mt-3 rounded bg-red-600 px-4 py-3.5 text-white"
        >
          Checkout
        </button>
      </footer>
      <aside>
        <dialog
          onClick={(event) => event.target instanceof HTMLDialogElement && setDialogOpen(false)}
          className={cn(
            'absolute inset-0 h-full max-h-full w-full max-w-full grid-rows-1 items-end bg-stone-700/50 transition transition-discrete backdrop:bg-transparent open:grid starting:opacity-0',
            dialogOpen ? 'opacity-100' : 'opacity-0',
          )}
          open={dialogOpen}
        >
          <form
            className={cn(
              'grid gap-y-2 bg-stone-200 p-4 transition transition-discrete starting:translate-y-full',
              dialogOpen ? 'translate-y-0' : 'translate-y-full',
            )}
            action={formAction}
          >
            <p className="mb-2 text-center text-stone-500">
              You have earned 771 air miles. Would you like to donate them to School Breakfast
              Programme by Penang Orphanage?
            </p>
            <button
              disabled={isPending}
              type="submit"
              name="amount"
              className="rounded bg-red-600 p-4 text-center text-red-100 disabled:bg-transparent disabled:text-inherit"
              value={771}
            >
              {isPending ? 'Processing...' : 'Donate'}
            </button>
          </form>
        </dialog>
      </aside>
    </article>
  );
}
