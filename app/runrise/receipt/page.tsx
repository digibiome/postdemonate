'use client';
import Image from 'next/image';
import { LalezarType } from '@/libraries/fonts';
import ReceiptFooter from '@/components/shared/receipt-footer';
import { useEffect, useState } from 'react';

export default function Receipt() {
  const [rendered, setRendered] = useState(false);
  useEffect(() => {
    if (rendered) {
      window.print();
    }
    setRendered(true);
  }, [rendered]);
  return (
    <main>
      <section className="grid grid-rows-[1fr_auto] p-4 uppercase">
        <Image
          className="-z-10 col-[1] row-[1/-1] h-[36rem] w-full object-cover brightness-125 grayscale"
          src="/assets/sites/runrise/runrise-hero.png"
          width={720}
          height={240}
          alt=""
        />
        <div className="col-[1] row-[1]">
          <div className="flex items-baseline justify-between px-4 pt-3">
            <h1 className={`${LalezarType.className} text-3xl`}>Run & Rise</h1>
            <p className="text-xl">Half Marathon</p>
          </div>
          <div className="px-4 text-xs text-stone-500">
            <p>11 Sept 2025 · Saturday</p>
            <p>MAEPS Serdang</p>
          </div>
        </div>
      </section>
      <ReceiptFooter />
    </main>
  );
}
