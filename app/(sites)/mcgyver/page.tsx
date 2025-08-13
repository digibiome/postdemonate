import Image from 'next/image';
import Link from 'next/link';

export default async function McGyver() {
  return (
    <>
      <main className="grid flex-1 grid-rows-[auto_1fr_auto] overflow-y-auto rounded border border-stone-300 bg-stone-200 text-sm leading-[1.25] [--spacing:0.125rem] lg:text-lg 2xl:mx-auto 2xl:max-w-screen-xl">
        <header className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center border-b border-stone-300 p-4 lg:px-14">
          <Image
            className="h-12 w-12"
            src="/assets/sites/mcgyver/mcgyver-logo.png"
            width={48}
            height={48}
            alt=""
          />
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
            <p className="text-right">17.50</p>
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
            <p className="text-right">17.50</p>
          </li>
        </ul>
        <footer className="p-4 lg:px-14">
          <ul className="sm:grid sm:grid-flow-dense sm:grid-cols-[minmax(0,1fr)_min(16rem)] sm:gap-x-5">
            <li className="sm:col-[1]">
              <dl className="flex justify-end gap-2">
                <dt className="text-stone-400">SST (8%)</dt>
                <dd>1.92</dd>
              </dl>
            </li>
            <li className="sm:col-[1]">
              <dl className="flex justify-end gap-2">
                <dt className="text-stone-400">Total</dt>
                <dd>25.92</dd>
              </dl>
            </li>
            <li className="col-[2] row-[1/3]">
              <Link
                className="mt-4 grid rounded bg-red-600 p-6 text-center text-[1.15em] font-extrabold text-red-50 sm:mt-0"
                href="mcgyver/donate"
              >
                Checkout
              </Link>
            </li>
          </ul>
        </footer>
      </main>
      <aside>
        <p className="pt-4 pb-6 text-center">
          Lorem ipsum dolor sit amet, consectetur adipisicing elit. Illum possimus deserunt rerum?
        </p>
      </aside>
    </>
  );
}
