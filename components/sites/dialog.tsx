'use client';
import Cancel from '@/components/graphics/cancel';
import DonaidSmall from '@/components/graphics/donaidSmall';
import Forward from '@/components/graphics/forward';
import {
  CurrentSiteContext,
  SiteDialogStateContext,
  SiteDrawersContext,
  SiteImagesContext,
} from '@/components/sites/context';
import { partners } from '@/components/sites/partners';
import Step from '@/components/sites/step';
import { cn } from '@sglara/cn';
import Image from 'next/image';
import Link from 'next/link';
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';

export default function SiteDialog() {
  const [dialogOpen, setDialogOpen] = useContext(SiteDialogStateContext) || [false, () => {}];
  const [site] = useContext(CurrentSiteContext) || [0, () => {}];
  const cardRefs = useContext(SiteImagesContext);
  const headerRefs = useContext(SiteDrawersContext);
  const siteDialogRef = useRef<HTMLDialogElement>(null);
  const backgroundRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [goNext, setGoNext] = useState(false);
  useLayoutEffect(() => {
    if (dialogOpen) siteDialogRef.current?.showModal();
  }, [dialogOpen]);
  useEffect(() => {
    const cardRect = cardRefs[site]?.current?.getBoundingClientRect();
    const backgroundRect = backgroundRef?.current?.getBoundingClientRect();
    if (dialogOpen) {
      if (!cardRect || !backgroundRect || backgroundRef.current === null) return;
      backgroundRef.current.animate(
        [
          {
            transform:
              `translate(${cardRect.left - backgroundRect.left}px, ${cardRect.top - backgroundRect.top}px)` +
              `scale(${cardRect.width / backgroundRect.width}, ${cardRect.height / backgroundRect.height})`,
            opacity: 0,
          },
          {
            transform: 'translate(0) scale(1)',
            opacity: 1,
          },
        ],
        {
          duration: 700,
          easing: 'ease-in-out',
        },
      );
    } else {
      if (!cardRect || !backgroundRect || backgroundRef.current === null)
        return siteDialogRef.current?.close();
      backgroundRef.current
        .animate(
          [
            {
              transform: 'translate(0) scale(1)',
              opacity: 1,
            },
            {
              transform:
                `translate(${cardRect.left - backgroundRect.left}px, ${cardRect.top - backgroundRect.top}px)` +
                `scale(${cardRect.width / backgroundRect.width}, ${cardRect.height / backgroundRect.height})`,
              opacity: 0,
            },
          ],
          {
            duration: 700,
            easing: 'ease-in-out',
          },
        )
        .finished.then(() => {
          siteDialogRef.current?.close();
          if (goNext) {
            const nextElement = headerRefs[site + 1]?.current;
            setTimeout(() => {
              if (nextElement) (nextElement as HTMLElement).click();
            }, 300);
            setGoNext(false);
          }
          setStep(0);
        });
    }
  }, [dialogOpen, site, cardRefs, headerRefs, goNext]);
  return (
    <dialog
      className="h-full max-h-full w-full max-w-full grid-cols-1 grid-rows-1 bg-transparent backdrop:bg-transparent open:grid"
      ref={siteDialogRef}
      onCancel={(event) => {
        event.preventDefault();
        setDialogOpen(false);
      }}
      id="site-dialog"
    >
      <div
        ref={backgroundRef}
        className="relative z-0 col-[1/2] row-[1/2] grid origin-top-left transition-all [will-change:transform,_opacity,_width,_height] sm:origin-top-right"
      >
        {partners.map((partner, index) => (
          <picture
            key={partner.hash}
            className={cn(
              'absolute inset-0 isolate h-full w-full object-cover',
              site !== index ? 'invisible' : '',
              'before:absolute before:inset-0 before:z-0 before:h-full before:w-full before:bg-gradient-to-b before:from-transparent before:to-black/60',
              'after:absolute after:inset-0 after:z-10 after:h-full after:w-full after:bg-white/5 after:mask-t-from-25% after:mask-t-to-65% after:backdrop-blur-[128px]',
            )}
          >
            <Image
              className="absolute inset-0 -z-10 h-full w-full object-cover"
              src={`/assets/donaid/${partner.hash}-start.jpg`}
              priority={true}
              alt=""
              width={720}
              height={240}
            />
          </picture>
        ))}
      </div>
      <article
        className={cn(
          'z-10 col-[1/2] row-[1/2] mx-auto grid grid-cols-1 grid-rows-[auto_minmax(0,1fr)] text-white transition-all transition-discrete starting:opacity-0',
          dialogOpen ? 'opacity-100 delay-1000 duration-300' : 'opacity-0 duration-150',
        )}
      >
        <header className="grid grid-flow-col grid-cols-[1fr_auto_1fr] items-center px-4 py-3">
          <button
            type="button"
            className="justify-self-start rounded-full border border-current bg-black/50 p-2"
            onClick={() => setDialogOpen(false)}
          >
            <span className="sr-only">Close</span>
            <Cancel className="size-6 text-current" strokeWidth={2} />
          </button>
          <Link
            className={cn('block py-1 text-center text-base leading-[1.15] text-white')}
            href="/"
          >
            <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline [&_*]:fill-current" />{' '}
            <span className="font-bold tracking-[-0.5]">DonAid</span> {partners[site].type}
          </Link>
          {site < 4 && (
            <button
              type="button"
              className="inline-flex items-center justify-self-end rounded-full border border-current bg-black/50 p-2"
              onClick={() => {
                setGoNext(true);
                setDialogOpen(false);
              }}
            >
              <span className="sr-only">Next site</span>
              <Forward className="size-6 text-current" strokeWidth={2} />
            </button>
          )}
        </header>
        <Step site={site} step={[step, setStep]} />
      </article>
    </dialog>
  );
}
