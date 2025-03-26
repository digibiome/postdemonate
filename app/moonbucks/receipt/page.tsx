'use client';
import { LalezarType } from '@/libraries/fonts';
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
    <main className="font-mono">
      <header className="grid p-4 text-center">
        <h1 className={`${LalezarType.className} text-4xl leading-none uppercase`}>Moonbucks</h1>
        <p className="tracking-widest uppercase">Bukit Bintang</p>
      </header>
      <section className="border-t border-dashed border-current p-4">
        <header className="flex justify-between">
          <p suppressHydrationWarning>Order #{randomNumber}</p>
          <p>RM</p>
        </header>
        <ul>
          <li>
            <p className="flex justify-between">
              <span className="font-bold">Latte</span>
              <span>12.90</span>
            </p>
            <ul className="text-sm">
              <li>Hot · Regular</li>
            </ul>
          </li>
          <li>
            <p className="flex justify-between">
              <span className="font-bold">Red Velvet</span>
              <span>8.50</span>
            </p>
            <ul className="text-sm">
              <li>1 piece</li>
            </ul>
          </li>
          <li>
            <p className="flex justify-between">
              <span className="font-bold">Points donation</span>
              <span>0.20</span>
            </p>
            <ul className="text-sm">
              <li>200 points · Luna Campaign</li>
            </ul>
          </li>
        </ul>
        <footer>
          <p className="flex justify-between">
            <span>SST (8%)</span>
            <span>1.71</span>
          </p>
          <p className="flex justify-between font-bold">
            <span>Total</span>
            <span>23.30</span>
          </p>
        </footer>
      </section>
      <ReceiptFooter />
    </main>
  );
}
