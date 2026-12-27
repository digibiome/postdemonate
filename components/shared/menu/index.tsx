'use client';
import PostdonateSmall from '@/components/graphics/postdonateSmall';
import Forward from '@/components/graphics/forward';
import { items } from '@/components/shared/menu/items';
import { LustriaType } from '@/libraries/google-fonts';
import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import RightSidebar from '@/components/graphics/right-sidebar';
import Cancel from '@/components/graphics/cancel';
import { cn } from '@sglara/cn';

/**
 * The site's menu. Its button sits where the menu is placed, or, when `floating`, stays in the
 * corner of the window. The open menu covers the window either way.
 */
export default function Menu({
  className,
  floating = false,
}: {
  className?: string;
  floating?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [hoveredItem, setHoveredItem] = useState(items[0].id);
  // Most visits never open the menu, so its pictures load once someone reaches for it.
  const [pictures, setPictures] = useState(false);
  const cornered = open || floating;

  return (
    <nav
      className={cn(
        'text-ink pointer-events-none',
        cornered &&
          'fixed inset-0 isolate z-50 grid w-full grid-rows-[auto_1fr] self-stretch lg:grid-cols-[1fr_calc(1rem+50%)]',
      )}
    >
      <button
        aria-controls="menu-panel"
        aria-expanded={open}
        className={cn(
          'border-line-control bg-page pointer-events-auto flex items-center gap-1.5 rounded border px-3.5 py-2 xl:text-xl',
          cornered &&
            'z-51 col-1 row-1 me-5 mt-3.5 self-start justify-self-end md:me-10 md:mt-10 lg:col-2',
          className,
          open && 'bg-page text-ink',
        )}
        onPointerEnter={() => setPictures(true)}
        onClick={() => {
          setPictures(true);
          setOpen((current) => !current);
          setHoveredItem(items[0].id);
        }}
        type="button"
      >
        {open ? 'Close' : 'Menu'}
        {open ? <Cancel className="size-4" /> : <RightSidebar className="size-4" />}
      </button>
      <div
        id="menu-panel"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          'fixed inset-0 z-50 grid w-full grid-rows-[auto_1fr] self-stretch overflow-y-auto transition-[clip-path] duration-700 ease-in-out motion-reduce:transition-none lg:grid-cols-[1fr_calc(1rem+50%)]',
          open
            ? 'pointer-events-auto [clip-path:inset(0)]'
            : 'pointer-events-none [clip-path:inset(0_0_100%_0)] lg:[clip-path:inset(0_0_0_100%)]',
        )}
      >
        <h2
          className={cn(
            'bg-page col-1 row-1 inline-flex items-baseline gap-x-[0.2em] text-[1.25rem]',
            'px-5 pt-5 pb-3 md:px-10 md:pt-10 lg:px-13 lg:pt-12 xl:px-15 xl:pt-14 xl:pb-7 xl:text-[2rem]',
          )}
        >
          <b className="text-brand">Postdonate</b>
          <PostdonateSmall className="inline-block h-[0.7em] w-auto align-baseline" />
          Menu
        </h2>
        <ul className="bg-page col-1 row-2">
          {items.map((item) => {
            const Anchor = item.fullLoad ? 'a' : Link;
            return (
              <li
                key={item.id}
                id={item.id}
                onMouseEnter={() => setHoveredItem(item.id)}
                onClick={() => setOpen(false)}
                className={cn(
                  'border-line relative not-first:border-t',
                  'px-5 py-6 md:px-10 md:first:pt-4 lg:px-13 lg:first:pt-2 xl:px-15 xl:py-9',
                  'hover:from-hover/25 hover:to-hover/25 first:hover:from-hover/50 first:hover:to-hover/0 last:hover:from-hover/0 last:hover:to-hover/50 hover:bg-linear-0',
                )}
              >
                <h3
                  className={cn(
                    LustriaType.className,
                    'text-[1.35rem] md:text-[1.6rem] xl:text-[2rem]',
                  )}
                >
                  <Anchor className="before:absolute before:inset-0" href={item.href}>
                    {item.title}
                    <Forward className="inline-block w-[0.5em]" />
                  </Anchor>
                </h3>
                <p className="text-ink-muted pt-1.5 leading-snug tracking-[0.0025em] xl:text-lg">
                  {item.description}
                </p>
              </li>
            );
          })}
        </ul>
        <picture className="dark:bg-panel -z-10 col-2 row-[1/3] hidden grid-cols-1 grid-rows-1 place-items-center bg-stone-300 text-center *:col-1 *:row-1 lg:grid">
          {pictures &&
            items.map((item) => (
              <Image
                src={`/assets/postdonate/${item.img}`}
                alt=""
                width={720}
                height={1080}
                key={item.id}
                className={cn(
                  'h-full w-full object-cover',
                  hoveredItem === item.id ? 'opacity-100' : 'opacity-0',
                  'transition-opacity duration-500 starting:opacity-0',
                )}
              />
            ))}
        </picture>
      </div>
    </nav>
  );
}
