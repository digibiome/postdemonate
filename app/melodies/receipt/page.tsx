'use client';
import Image from 'next/image';
import { CormorantType } from '../../../sources/fonts';
import { Suspense } from 'react';
import QR from '../../../components/shared/receipt-footer';

export default function Receipt() {
  if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
      window.print();
    });
  }
  return (
    <main>
      <header className="p-4 text-end">
        Table <span className="align-top text-6xl font-extralight">69</span>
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
      <Suspense>
        <QR />
      </Suspense>
    </main>
  );
}
