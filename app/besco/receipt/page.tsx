'use client';
import Image from 'next/image';
import { Suspense } from 'react';
import QR from '@/components/shared/qr-footer';

export default function Receipt() {
  if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
      window.print();
    });
  }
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
        <p className="ms-auto text-xs" suppressHydrationWarning>
          Receipt #{Math.floor(Math.random() * 999)}
        </p>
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
      <Suspense>
        <QR />
      </Suspense>
    </main>
  );
}
