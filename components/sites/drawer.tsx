'use client';
import {
  CurrentSiteContext,
  SiteDialogStateContext,
  SiteDrawersContext,
  SiteImagesContext,
} from '@/components/sites/context';
import { partners } from '@/components/sites/partners';
import { cn } from '@sglara/cn';
import Image from 'next/image';
import { useContext } from 'react';

export default function Drawer({ className }: { className?: string }) {
  const [, setSiteDialogState] = useContext(SiteDialogStateContext) || [false, () => {}];
  const [, setCurrentSite] = useContext(CurrentSiteContext) || [0, () => {}];
  const cardRefs = useContext(SiteImagesContext);
  const headerRefs = useContext(SiteDrawersContext);

  return (
    <ul className={`drawer grid ${className}`}>
      {partners.map(({ hash, name, icon, type, text }, index) => (
        <li
          key={hash}
          id={hash}
          className="contents"
          style={{ '--drawer-number': index + 1 } as React.CSSProperties}
        >
          <header
            ref={headerRefs[index]}
            className="drawer-header sticky flex justify-between overflow-hidden border-t border-b border-t-stone-300 border-b-transparent bg-stone-200 px-4 py-2"
            onClick={(event) => {
              const element = event.currentTarget as HTMLElement;
              const nextElement = element.nextElementSibling as HTMLElement;
              window.scrollTo({
                top: nextElement.offsetTop - 48 * (index + 1),
                behavior: 'smooth',
              });
            }}
          >
            <h3 className="min-w-0 flex-1 self-center overflow-clip overflow-ellipsis whitespace-nowrap">
              {type}
            </h3>
            <p className="inline-flex min-w-0 items-center gap-2 rounded-xs border border-stone-300 px-1.5 py-1.5 text-xs leading-none text-stone-600">
              <span className="min-w-0 overflow-clip overflow-ellipsis whitespace-nowrap">
                {name}
              </span>
              {icon}
            </p>
          </header>
          <article className="drawer-body relative isolate grid grid-rows-1 gap-y-3">
            <picture
              id={`${hash}-start`}
              ref={cardRefs[index]}
              className={cn(
                'absolute inset-0 isolate z-0 h-full w-full overflow-hidden',
                'before:absolute before:inset-0 before:z-0 before:h-full before:w-full before:bg-gradient-to-t before:from-transparent before:to-black/60',
                'after:absolute after:inset-0 after:z-10 after:h-full after:w-full after:bg-white/5 after:mask-b-from-25% after:mask-b-to-65% after:backdrop-blur-[128px]',
              )}
            >
              <Image
                className="absolute inset-0 -z-10 h-full w-full object-cover"
                src={`/assets/donaid/${hash}-start.jpg`}
                priority={true}
                alt=""
                width={720}
                height={240}
              />
            </picture>
            <div className="z-10 grid grid-rows-[auto_auto_1fr] gap-4 px-4 py-6 sm:my-auto">
              <h4 className="carouseling__list order-last items-end overflow-x-hidden mask-r-from-0 mask-l-from-0 text-7xl text-stone-200 uppercase [--gap:1rem]">
                <span className="carouseling__item whitespace-nowrap">{type}</span>
                <span aria-hidden className="carouseling__item whitespace-nowrap">
                  {type}
                </span>
                <span aria-hidden className="carouseling__item whitespace-nowrap">
                  {type}
                </span>
                <span aria-hidden className="carouseling__item whitespace-nowrap">
                  {type}
                </span>
                <span aria-hidden className="carouseling__item whitespace-nowrap">
                  {type}
                </span>
              </h4>
              <p className="text-xl leading-[1.35] text-stone-300 sm:max-w-sm">{text}</p>
              <button
                type="button"
                onClick={() => {
                  setCurrentSite(index);
                  setSiteDialogState(true);
                }}
                className="inline-flex items-center justify-self-start rounded bg-blue-600 px-3 py-2.5 text-lg leading-[1] text-blue-100"
              >
                Try demo
              </button>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
