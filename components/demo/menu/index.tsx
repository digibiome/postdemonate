'use client';
import DonaidSmall from '@/components/graphics/donaidSmall';
import Forward from '@/components/graphics/forward';
import { items } from '@/components/demo/menu/items';
import { LustriaType } from '@/libraries/google-fonts';
import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import RightSidebar from '@/components/graphics/right-sidebar';
import Cancel from '@/components/graphics/cancel';
import { cn } from '@sglara/cn';

export default function Menu({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [hoveredItem, setHoveredItem] = useState(items[0].id);
  return (
    <nav
      className={cn(
        'fixed inset-0 isolate z-50 grid w-full grid-rows-[auto_1fr] self-stretch overflow-y-auto text-stone-700 lg:grid-cols-[1fr_calc(1rem+50%)]',
        !open && 'pointer-events-none',
      )}
    >
      <button
        className={cn(
          'pointer-events-auto z-10 col-1 row-1 flex items-center gap-1.5 self-start justify-self-end rounded border border-stone-300 bg-stone-200 px-3.5 py-2',
          'me-5 mt-3.5 md:me-10 md:mt-10 lg:col-2 xl:text-xl',
          className,
          open && 'bg-stone-200 text-stone-700',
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
        className={cn(
          'col-1 row-1 items-baseline gap-x-[0.2em] bg-stone-200 text-[1.25rem] transition-[opacity,display] transition-discrete delay-[0ms,700ms] duration-[700ms,0ms]',
          'px-5 pt-5 pb-3 md:px-10 md:pt-10 lg:px-13 lg:pt-12 xl:px-15 xl:pt-14 xl:pb-7 xl:text-[2rem]',
          open
            ? 'inline-flex opacity-100 starting:opacity-0'
            : 'hidden opacity-0 starting:opacity-100',
        )}
      >
        <b className="text-brand-500">DonAid</b>
        <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
        Menu
      </h2>
      <ul
        className={cn(
          'col-1 row-2 bg-stone-200 transition-[opacity,display] transition-discrete delay-[0ms,700ms] duration-[700ms,0ms]',
          open ? 'block opacity-100 starting:opacity-0' : 'hidden opacity-0 starting:opacity-100',
        )}
      >
        {items.map((item, index) => (
          <li
            key={item.id}
            id={item.id}
            onMouseEnter={() => setHoveredItem(item.id)}
            onClick={() => setOpen(false)}
            className={cn(
              'relative border-stone-300 transition-[opacity,transform] not-first:border-t',
              'px-5 py-6 md:px-10 md:first:pt-4 lg:px-13 lg:first:pt-2 xl:px-15 xl:py-9',
              'hover:bg-linear-0 hover:from-stone-300/25 hover:to-stone-300/25 first:hover:from-stone-300/50 first:hover:to-stone-300/0 last:hover:from-stone-300/0 last:hover:to-stone-300/50',
            )}
            style={{ transitionDelay: `${index * 100}ms` }}
          >
            <h3
              className={cn(
                LustriaType.className,
                'text-[1.35rem] md:text-[1.6rem] xl:text-[2rem]',
              )}
            >
              <Link className="before:absolute before:inset-0" href={item.href}>
                {item.title}
                <Forward className="inline-block w-[0.5em]" />
              </Link>
            </h3>
            <p className="pt-1.5 leading-snug tracking-[0.0025em] text-stone-500 xl:text-lg">
              {item.description}
            </p>
          </li>
        ))}
      </ul>
      <picture
        className={cn(
          '-z-10 col-2 row-[1/3] grid-cols-1 grid-rows-1 place-items-center bg-stone-300 text-center transition-[opacity,display] transition-discrete delay-[0ms,700ms] duration-[700ms,0ms] *:col-1 *:row-1',
          open ? 'hidden lg:grid starting:opacity-0' : 'hidden opacity-0 starting:opacity-100',
        )}
      >
        {items.map((item) => (
          <Image
            src={`/assets/donaid/${item.img}`}
            alt=""
            width={720}
            height={1080}
            key={item.id}
            className={cn(
              'h-full w-full object-cover',
              open && hoveredItem === item.id ? 'opacity-100' : 'opacity-0',
              'transition-opacity duration-500 starting:opacity-0',
            )}
          />
        ))}
      </picture>
    </nav>
  );
}
