'use client';
import Print from '@/components/graphics/print';
import Demo from '@/components/sites/demos/demo';
import { partners } from '@/components/sites/partners';
import PrintIframe from '@/components/sites/print-iframe';
import RandomNumber from '@/components/sites/random-number';
import TrackingIframe from '@/components/sites/tracking-iframe';
import { add } from '@/services/donation';
import Link from 'next/link';
import { type Dispatch, useActionState, useRef, useState } from 'react';

export default function Step({
  site,
  step: [step, setStep],
}: {
  site: number;
  step: [number, Dispatch<number>];
}) {
  const [amount, setAmount] = useState(1);
  const [timestamp, setTimestamp] = useState(new Date());
  const [number, setNumber] = useState(RandomNumber());
  const printRef = useRef<HTMLIFrameElement>(null);
  const [tag, handleDonate] = useActionState(async (previousState: string, formData: FormData) => {
    const amount = Number(formData.get('amount'));
    setAmount(amount);
    setNumber(RandomNumber());
    setTimestamp(new Date());
    const tag = await add({
      partnershipId: partners[site].partnershipId,
      pointId: partners[site].pointId,
      amount,
      timestamp,
    });
    setStep(1);
    return tag;
  }, '');
  switch (step) {
    case 0:
      return (
        <figure className="relative isolate grid grid-rows-1 px-4">
          <Demo site={site} formAction={handleDonate} />
          <figcaption className="pt-6 pb-10 text-center text-lg leading-[1.35]">
            At the checkout stage, they’re invited to donate. Try it now. Choose the amount you want
            to donate
          </figcaption>
        </figure>
      );
    case 1:
      return (
        <figure className="grid grid-rows-1 overflow-y-hidden px-4">
          <PrintIframe
            className="grid grid-cols-1 grid-rows-1 overflow-y-auto rounded"
            ref={printRef}
            site={site}
            tag={tag}
            number={number}
            amount={amount}
          />
          <aside className="grid">
            <menu className="grid grid-flow-col grid-cols-1 gap-x-2 py-2">
              <li className="grid">
                <button
                  className="rounded border border-current/50 p-4"
                  type="button"
                  onClick={() => setStep(2)}
                >
                  Preview tracking
                </button>
              </li>
              <li className="grid">
                <button
                  className="rounded border border-current/50 p-4"
                  type="button"
                  onClick={() =>
                    printRef.current?.contentWindow && printRef.current.contentWindow.print()
                  }
                >
                  <span className="sr-only">Print receipt</span>
                  <Print />
                </button>
              </li>
            </menu>
          </aside>
          <figcaption className="pt-6 pb-10 text-center text-lg leading-[1.35]">
            At the checkout stage, they’re invited to donate. Try it now. Choose the amount you want
            to donate
          </figcaption>
        </figure>
      );
    case 2:
      return (
        <figure className="grid grid-rows-1 px-4">
          <TrackingIframe className="grid h-full rounded" tag={tag} />
          <aside>
            <menu className="grid grid-flow-col grid-cols-1 gap-x-2 py-2">
              <li className="grid">
                <Link className="rounded border border-current/50 p-4" href={`/donations/${tag}`}>
                  Visit tracking
                </Link>
              </li>
              <li className="grid">
                <button
                  className="rounded border border-current/50 p-4"
                  type="button"
                  onClick={() => setStep(0)}
                >
                  Restart
                </button>
              </li>
            </menu>
          </aside>
          <figcaption className="pt-6 pb-10 text-center text-lg leading-[1.35]">
            At the checkout stage, they’re invited to donate. Try it now. Choose the amount you want
            to donate
          </figcaption>
        </figure>
      );
    default:
      return <></>;
  }
}
