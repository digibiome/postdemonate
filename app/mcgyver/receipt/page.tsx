'use client';
import Image from 'next/image';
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
      <header className="grid gap-2 p-4">
        <div className="flex justify-center gap-2">
          <Image
            className="brightness-0 grayscale"
            src="/assets/sites/mcgyver/mcgyver-logo.png"
            width={48}
            height={48}
            alt=""
          />
          <h2 className="text-3xl font-extrabold">McGyver</h2>
        </div>
        <p className="text-center">Mutiara Damansara</p>
      </header>
      <section className="grid border-t border-dashed border-current p-4 text-center">
        <p>Your order number is:</p>
        <p className="text-4xl" suppressHydrationWarning>
          {randomNumber}
        </p>
      </section>
      <section className="border-t border-dashed border-current p-4">
        <header className="flex justify-between">
          <p>Order list</p>
          <p>RM</p>
        </header>
        <ul>
          <li>
            <p className="flex justify-between">
              <span className="font-bold">McBurgher Set</span>
              <span>17.50</span>
            </p>
            <ul className="text-sm">
              <li>McBurgher Deluxe</li>
              <li>McGee Fries</li>
              <li>Cola Xero</li>
            </ul>
          </li>
          <li>
            <p className="flex justify-between">
              <span className="font-bold">McWhurries</span>
              <span>17.50</span>
            </p>
            <ul className="text-sm">
              <li>Mint · Medium</li>
            </ul>
          </li>
        </ul>
        <footer>
          <p className="flex justify-between">
            <span>SST (8%)</span>
            <span>1.92</span>
          </p>
          <p className="flex justify-between">
            <span>Donation</span>
            <span>0.08</span>
          </p>
          <p className="flex justify-between font-bold">
            <span>Total</span>
            <span>26.00</span>
          </p>
        </footer>
      </section>
      <ReceiptFooter />
    </main>
  );
}
