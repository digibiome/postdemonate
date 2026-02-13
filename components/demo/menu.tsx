'use client';
import DonaidSmall from '@/components/graphics/donaidSmall';
import Forward from '@/components/graphics/forward';
import { items } from '@/components/demo/items';
import { LustriaType } from '@/libraries/google-fonts';
import clsx from 'clsx';
import Link from 'next/link';
import { useState } from 'react';
import RightSidebar from '@/components/graphics/right-sidebar';
import Cancel from '@/components/graphics/cancel';

export default function Menu({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [hoveredItem, setHoveredItem] = useState(items[0].id);
  return (
    <nav
      className={clsx(
        className,
        open
          ? 'fixed inset-0 isolate z-50 grid w-full grid-rows-[auto_1fr] self-stretch overflow-y-auto bg-stone-200 md:grid-cols-2'
          : 'fixed top-6',
      )}
    >
      <button
        className={clsx(
          'col-2 row-1 flex items-center gap-1.5 rounded border bg-stone-200 px-3.5 py-2',
          open ? 'me-10 mt-10 self-start justify-self-end' : 'me-4 mt-4',
        )}
        onClick={() => {
          setOpen(!open);
          setHoveredItem(items[0].id);
        }}
        type="button"
      >
        {open ? 'Close' : 'Menu'}
        {open ? <Cancel className="size-4" /> : <RightSidebar className="size-4" />}
      </button>
      <h2
        className={clsx(
          'col-1 row-1 items-baseline gap-x-[0.2em] px-13 pt-12 pb-3 text-[1.25rem]',
          open ? 'inline-flex' : 'hidden',
        )}
      >
        <b className="text-[#0000FF]">DonAid</b>
        <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
        Menu
      </h2>
      <ul className={clsx('col-[1/3] row-2 -mt-5 md:col-1', !open && 'hidden')}>
        {items.map((item) => (
          <li
            key={item.id}
            id={item.id}
            onMouseEnter={() => setHoveredItem(item.id)}
            onClick={() => setOpen(false)}
            className="relative border-stone-300 px-13 py-6 not-first:border-t hover:bg-linear-0 hover:from-stone-300/25 hover:to-stone-300/25 first:hover:from-stone-300/50 first:hover:to-stone-300/0 last:hover:from-stone-300/0 last:hover:to-stone-300/50"
          >
            <h3 className={clsx(LustriaType.className, 'text-[1.6rem]')}>
              <Link className="before:absolute before:inset-0" href={item.href}>
                {item.title}
                <Forward className="inline-block w-[0.5em]" />
              </Link>
            </h3>
            <p>{item.description}</p>
          </li>
        ))}
      </ul>
      {items.map((item) => (
        <p
          key={item.id}
          className={clsx(
            '-z-10 col-2 row-[1/3] grid place-content-center bg-stone-300 text-center',
            open && hoveredItem === item.id ? 'hidden md:block' : 'hidden',
          )}
        >
          {item.title} image
        </p>
      ))}
    </nav>
  );
}
