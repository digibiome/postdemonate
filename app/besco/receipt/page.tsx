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
      <header className="flex items-baseline gap-2 p-4">
        <Image
          className="h-4 w-auto brightness-0 grayscale"
          src="/assets/sites/besco/besco-logo.png"
          width={196}
          height={48}
          alt=""
        />
        <p>Sri Alam</p>
        <p className="ms-auto text-xs">Receipt #{randomNumber}</p>
      </header>
      <section className="border-t border-dashed border-current p-4">
        <header className="flex justify-between">
          <p>Item list</p>
          <p>RM</p>
        </header>
        <ul>
          <li>
            <p className="flex justify-between">
              <span className="font-bold">Breadwinner Loaf</span>
              <span>4.50</span>
            </p>
            <ul className="text-sm">
              <li>Regular · 500g</li>
            </ul>
          </li>
          <li>
            <p className="flex justify-between">
              <span className="font-bold">Bigg's Butter</span>
              <span>4.20</span>
            </p>
            <ul className="text-sm">
              <li>Salted · 250g</li>
            </ul>
          </li>
          <li>
            <p className="flex justify-between">
              <span className="font-bold">Verdant Drinking Water</span>
              <span>6.90</span>
            </p>
            <ul className="text-sm">
              <li>500mL · Hopewell Campaign</li>
            </ul>
          </li>
        </ul>
        <footer>
          <p className="flex justify-between">
            <span>SST (8%)</span>
            <span>1.92</span>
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
