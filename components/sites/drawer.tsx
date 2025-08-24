'use client';
import QRCode from '@/components/graphics/qrCode';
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
import ShortForm from '../shared/short-form';

export default function Drawer() {
  const [, setSiteDialogState] = useContext(SiteDialogStateContext) || [false, () => {}];
  const [, setCurrentSite] = useContext(CurrentSiteContext) || [0, () => {}];
  const cardRefs = useContext(SiteImagesContext);
  const headerRefs = useContext(SiteDrawersContext);

  return (
    <ul className="drawer grid">
      {partners.map(({ hash, partnershipId, pointId, amount, name, icon, type, text }, index) => (
        <li
          key={hash}
          id={hash}
          className="contents"
          style={{ '--drawer-number': index + 1 } as React.CSSProperties}
        >
          <header
            ref={headerRefs[index]}
            className="drawer-header sticky flex justify-between overflow-hidden border-t border-b border-t-stone-300 border-b-transparent bg-stone-200 px-4 py-2 lg:px-14"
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
          <article className="drawer-body isolate grid grid-rows-1 gap-y-3 px-4 pb-6 sm:grid-cols-[auto_auto] sm:items-center sm:justify-center sm:gap-12 lg:px-14">
            <picture
              id={`${hash}-start`}
              ref={cardRefs[index]}
              className={cn(
                'relative isolate z-0 col-[1/2] row-[1/4] h-full w-full overflow-hidden rounded',
                'before:absolute before:inset-0 before:z-0 before:h-full before:w-full before:bg-gradient-to-b before:from-transparent before:to-black/60',
                'after:absolute after:inset-0 after:z-10 after:h-full after:w-full after:bg-white/5 after:mask-t-from-25% after:mask-t-to-65% after:backdrop-blur-[128px]',              )}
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
            <div className="z-10 col-[1/2] row-[2/3]">
              <h4 className="sr-only text-3xl text-stone-200 sm:not-sr-only">{type}</h4>
              <p className="px-4 pt-4 text-sm leading-[1.25] text-stone-300 sm:max-w-sm">{text}</p>
            </div>
            <div className="sticky bottom-0 col-[1/2] row-[3/4] flex gap-2 self-start px-4 pb-4">
              <button
                type="button"
                onClick={() => {
                  setCurrentSite(index);
                  setSiteDialogState(true);
                }}
                className="inline-flex items-center rounded bg-blue-600 px-3 py-1 text-blue-100"
              >
                Try demo
              </button>
              <ShortForm
                merchantSlug={hash}
                partnershipId={partnershipId}
                pointId={pointId}
                amount={amount}
              >
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded border border-stone-400 py-1 ps-3 pe-2 text-stone-600"
                >
                  <span className="sr-only">Skip to QR Code</span>
                  <QRCode className="text-stone-200" />
                </button>
              </ShortForm>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
