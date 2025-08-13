'use client';
import { partners } from '@/components/home/partners';
import clsx from 'clsx';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import QRCode from '@/components/graphics/qrCode';
import ShortForm from '@/components/shared/short-form';
import Link from 'next/link';
import Forward from '@/components/graphics/forward';

export default function Carousel() {
  const [current, setCurrent] = useState(2);
  const imageRef = useRef<HTMLImageElement>(null);
  const labelRef = useRef<HTMLLabelElement>(null);
  function diff(i: number) {
    return (i - current + 5) % 5;
  }
  useEffect(() => {
    const currentLabel = labelRef.current;
    if (currentLabel) {
      setTimeout(() => {
        currentLabel.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center',
        });
      }, 20);
    }
  }, [current]);
  return (
    <>
      {/* list of types */}
      <fieldset className="scrollbar-hidden flex w-full max-w-full items-baseline gap-x-2 overflow-x-auto px-4 py-4 contain-inline-size">
        {partners.map((partner, index) => (
          <label
            className={clsx(
              'inline-flex shrink-0 [content-visibility:visible]',
              diff(index) === 0
                ? 'order-2'
                : diff(index) === 1 || diff(index) === 2
                  ? 'order-3 opacity-50'
                  : 'order-1 opacity-50',
            )}
            key={partner.hash}
            ref={index === current ? labelRef : null}
          >
            <input
              checked={index === current}
              onChange={() => setCurrent(index)}
              className="peer sr-only"
              type="radio"
              name="sites"
            />
            <span
              className={clsx(
                'inline-block rounded border border-stone-300 px-1.5 py-1',
                'peer-checked:border-stone-400 peer-checked:px-2 peer-checked:py-1.5 peer-checked:font-medium',
              )}
            >
              {partner.type}
            </span>
          </label>
        ))}
      </fieldset>
      {/* cards */}
      <div className="grid w-full max-w-full grid-cols-1 grid-rows-1 justify-items-center overflow-x-clip [&>*]:col-[1/-1] [&>*]:row-[1/-1]">
        {partners.map((partner, index) => (
          <figure
            key={partner.hash}
            className={clsx(
              'relative isolate grid h-[75vw] w-[50vw] shrink-0 origin-[50%_400vw] overflow-x-hidden overflow-y-clip rounded transition [&>*]:col-[1] [&>*]:row-[1]',
              diff(index) === 0 && 'z-20 order-2 -translate-y-1 rotate-0',
              diff(index) === 1 && 'z-10 order-3 rotate-6',
              diff(index) === 2 && 'z-0 order-3 rotate-12',
              diff(index) === 3 && 'z-10 order-1 -rotate-6',
              diff(index) === 4 && 'z-0 order-1 -rotate-12',
            )}
            onClick={() => setCurrent(index)}
          >
            <Image
              ref={index === current ? imageRef : null}
              src={`/assets/donaid/${partner.hash}-start.jpg`}
              alt={partner.name}
              width={240}
              height={420}
              className={clsx(
                'absolute inset-0 -z-10 h-full w-full object-cover duration-300',
                current === index ? 'brightness-100' : 'brightness-30',
              )}
            />
            <p
              className={clsx(
                'bg-gradient-to-b from-black/50 to-black/0 p-4 text-white transition-transform',
                index === current ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0',
              )}
            >
              {partner.name}
            </p>
          </figure>
        ))}
      </div>
      {/* description */}
      <div className="grid grid-cols-1 grid-rows-1 [&>*]:col-[1] [&>*]:row-[1]">
        {partners.map((partner, index) => (
          <p
            className={clsx('max-w-[48ch] justify-self-center px-4 py-8', [
              index === current ? 'visible' : 'invisible',
            ])}
            key={partner.hash}
          >
            {partner.text}
          </p>
        ))}
      </div>
      {/* controls */}
      <nav className="grid grid-cols-[1fr_auto_1fr] grid-rows-1 gap-x-3 px-4 [&>*]:row-[1/-1]">
        <ShortForm
          className="justify-self-start"
          merchantSlug={partners[current].hash}
          partnershipId={partners[current].partnershipId}
          pointId={partners[current].pointId}
          amount={partners[current].amount}
        >
          <button
            type="submit"
            className="inline-flex gap-1 rounded border border-stone-400 p-1 text-stone-600"
          >
            <span className="sr-only">Skip to QR Code</span>
            <QRCode />
          </button>
        </ShortForm>
        <Link
          href={`/${partners[current].hash}`}
          className="inline-flex items-center gap-x-1 justify-self-center rounded bg-blue-600 px-3 py-1 text-blue-100"
        >
          {partners[current].icon}
          {partners[current].cta}
        </Link>
        <fieldset className="inline-flex justify-end gap-x-2">
          <button
            type="button"
            className="rounded border border-stone-400 p-1"
            // go back
            onClick={() => setCurrent((current - 1 + partners.length) % partners.length)}
          >
            <Forward className="size-5 rotate-180" />
            <span className="sr-only">Next</span>
          </button>
          <button
            type="button"
            className="rounded border border-stone-400 p-1"
            onClick={() => setCurrent((current + 1) % partners.length)}
          >
            <Forward className="size-5" />
            <span className="sr-only">Next</span>
          </button>
        </fieldset>
      </nav>
    </>
  );
}
