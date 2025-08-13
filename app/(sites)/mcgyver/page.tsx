import McGyverDialog from '@/components/sites/mcgyver/dialog';
import Image from 'next/image';
import Link from 'next/link';

export default async function McGyver() {
  return (
    <main className="grid min-h-svh grid-rows-[auto_1fr_auto] lg:text-lg 2xl:mx-auto 2xl:max-w-screen-xl">
      <header className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center border-b border-stone-300 p-4 text-xl lg:px-14">
        <Image src="/assets/sites/mcgyver/mcgyver-logo.png" width={48} height={48} alt="" />
        <h1 className="w-full">Order list</h1>
        <p className="text-right">RM</p>
      </header>
      <ul>
        <li className="border-b border-stone-300 p-4 lg:px-14">
          <figure className="flex gap-4">
            <Image
              className="mx-2 h-auto w-40 object-contain"
              src="/assets/sites/mcgyver/mcburgher.png"
              width={200}
              height={200}
              alt=""
            />
            <figcaption className="mt-6">
              <dl>
                <dt className="font-extrabold">McBurgher Set</dt>
                <dd>
                  <ul>
                    <li>McBurgher Deluxe</li>
                    <li>McGee Fries</li>
                    <li>Cola Xero</li>
                  </ul>
                </dd>
              </dl>
            </figcaption>
          </figure>
          <p className="text-right text-xl">17.50</p>
        </li>
        <li className="border-b border-stone-300 p-4 lg:px-14">
          <figure className="flex gap-4">
            <Image
              className="mx-2 h-auto w-40 object-contain"
              src="/assets/sites/mcgyver/mcwhurries.png"
              width={50}
              height={50}
              alt=""
            />
            <figcaption className="mt-6">
              <dl>
                <dt className="font-extrabold">McWhurries</dt>
                <dd>
                  <ul>
                    <li>Mint · Medium</li>
                  </ul>
                </dd>
              </dl>
            </figcaption>
          </figure>
          <p className="text-right text-xl">17.50</p>
        </li>
      </ul>
      <footer className="p-4 lg:px-14">
        <ul className="sm:grid sm:grid-flow-dense sm:grid-cols-[minmax(0,1fr)_min(16rem)] sm:gap-x-5">
          <li className="sm:col-[1]">
            <dl className="flex justify-end gap-2 text-xl">
              <dt className="text-stone-400">SST (8%)</dt>
              <dd>1.92</dd>
            </dl>
          </li>
          <li className="sm:col-[1]">
            <dl className="flex justify-end gap-2 text-xl">
              <dt className="text-stone-400">Total</dt>
              <dd>25.92</dd>
            </dl>
          </li>
          <li className="col-[2] row-[1/3]">
            <Link
              className="mt-4 grid rounded bg-red-600 p-4 text-center text-xl font-extrabold text-red-50 sm:mt-0"
              href="mcgyver/donate"
            >
              Checkout
            </Link>
          </li>
        </ul>
      </footer>
      <McGyverDialog />
    </main>
  );
}
