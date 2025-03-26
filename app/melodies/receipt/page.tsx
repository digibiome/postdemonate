'use client';
import Image from 'next/image';
import { CormorantType } from '@/libraries/fonts';
import ReceiptFooter from '@/components/shared/receipt-footer';
import { useEffect, useLayoutEffect, useState } from 'react';

export default function Receipt() {
  const [randomNumber, setRandomNumber] = useState(420);
  const [rendered, setRendered] = useState(false);
  useLayoutEffect(() => {
    setRandomNumber(Math.floor(Math.random() * 999));
  }, []);
  useEffect(() => {
    if (rendered) {
      window.print();
    }
    setRendered(true);
  }, [randomNumber, rendered]);
  return (
    <main>
      <header className="p-4 text-end">
        Table <span className="align-top text-6xl font-extralight">{randomNumber}</span>
      </header>
      <section className="grid grid-rows-[1fr_auto] border-t border-dashed border-current p-4 text-center uppercase">
        <Image
          className="-z-10 col-[1] row-[1/-1] h-[42rem] w-full object-cover brightness-125 grayscale"
          src="/assets/sites/melodies/gala-hero.jpg"
          width={720}
          height={240}
          alt=""
        />
        <div className="col-[1] row-[1]">
          <h1 className={`${CormorantType.className} pt-4 text-2xl`}>Melodies for Meals</h1>
          <p>Charity Gala</p>
          <p className="pt-2 text-xs text-stone-500">21 March 2025 · Saturday</p>
          <p className="pb-4 text-xs text-stone-500">StarHill Banquet, KL</p>
        </div>
      </section>
      <ReceiptFooter />
    </main>
  );
}
