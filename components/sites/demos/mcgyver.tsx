'use client';
import { cn } from '@sglara/cn';
import Image from 'next/image';
import { useState, type MouseEvent } from 'react';
export default function McGyver({
  formAction,
  isPending,
}: {
  formAction: (payload: FormData) => void;
  isPending: boolean;
}) {
  const [dialogOpen, setDialogOpen] = useState(true);
  const handleClick = (event: MouseEvent) =>
    ((event.target as HTMLButtonElement).textContent = '...');
  return (
    <article className="relative grid grid-rows-[auto_1fr_auto] overflow-auto rounded-md bg-stone-200 text-stone-700">
      <header className="col-[1] row-[1] grid grid-cols-[1fr_5fr_1fr] items-center border-b border-b-stone-300 px-4 py-3">
        <Image
          className="size-7"
          src="/assets/sites/mcgyver/mcgyver-logo.png"
          alt=""
          width={28}
          height={28}
        />
        <h4 className="text-center">Order list</h4>
        <p className="text-end">
          <span className="sr-only">Price in </span>RM
        </p>
      </header>
      <ul className="col-[1] row-[2]">
        <li className="flex gap-4 border-b border-b-stone-300 px-4 py-3">
          <Image
            className="size-20"
            src="/assets/sites/mcgyver/mcburgher.png"
            alt=""
            width={128}
            height={128}
          />
          <dl className="flex-grow">
            <dt className="flex justify-between">
              <span>McBurgher Set </span>
              <span className="text-end">16.90</span>
            </dt>
            <dd className="text-xs">McBurgher Deluxe</dd>
            <dd className="text-xs">McGee Fries</dd>
            <dd className="text-xs">Cola Xero</dd>
          </dl>
        </li>
        <li className="flex gap-4 border-b border-b-stone-300 px-4 py-3">
          <Image
            className="size-20"
            src="/assets/sites/mcgyver/mcwhurries.png"
            alt=""
            width={128}
            height={128}
          />
          <dl className="flex-grow">
            <dt className="flex justify-between">
              <span>McWhurries </span>
              <span>4.60</span>
            </dt>
            <dd className="text-xs">Mint · Medium</dd>
          </dl>
        </li>
      </ul>
      <footer className="col-[1] row-[3] mt-auto grid items-end gap-y-1.5 px-4 pt-2 pb-4 text-end">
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
      <aside className="pointer-events-none relative col-[1] row-[1/-1]">
        <dialog
          onClick={(event) => event.target instanceof HTMLDialogElement && setDialogOpen(false)}
          className={cn(
            'pointer-events-auto absolute inset-0 h-full max-h-full w-full max-w-full grid-rows-1 items-end bg-stone-700/50 transition transition-discrete backdrop:bg-transparent open:grid starting:opacity-0',
            dialogOpen ? 'opacity-100' : 'opacity-0',
          )}
          open={dialogOpen}
        >
          <form
            className={cn(
              'sticky bottom-0 grid gap-y-2 bg-stone-200 p-4 transition transition-discrete starting:translate-y-full',
              dialogOpen ? 'translate-y-0' : 'translate-y-full',
            )}
            action={formAction}
          >
            <h5 className="text-center text-xl font-medium">Help babies on the lifeline</h5>
            <p className="mb-2 text-center text-stone-500">
              We're raising RM2.5 million to fund life support devices for the tiniest heroes
            </p>
            <button
              disabled={isPending}
              type="submit"
              name="amount"
              className="rounded bg-red-500 p-4 text-center text-red-100 disabled:bg-transparent disabled:text-inherit"
              value={8}
              onClick={handleClick}
            >
              Round up RM 0.08
            </button>
            <div className="grid grid-flow-col gap-x-2">
              <button
                disabled={isPending}
                type="submit"
                name="amount"
                className="rounded bg-red-500 p-4 text-center text-red-100 disabled:bg-transparent disabled:text-inherit"
                value={100}
                onClick={handleClick}
              >
                RM 1
              </button>
              <button
                disabled={isPending}
                type="submit"
                name="amount"
                className="rounded bg-red-500 p-4 text-center text-red-100 disabled:bg-transparent disabled:text-inherit"
                value={500}
                onClick={handleClick}
              >
                RM 5
              </button>
            </div>
          </form>
        </dialog>
      </aside>
    </article>
  );
}
