import QRCode from '@/libraries/graphics/qrCode';
import Image from 'next/image';
import Drawer from '@/components/overview/drawer';
import { redirect } from 'next/navigation';

export default function HeroSection() {
  async function handleSearch(formdata: FormData) {
    'use server';
    redirect(`/track/${formdata.get('tag')}`);
  }
  return (
    <section>
      <div className="drawer-sandwich grid grid-rows-1 gap-3 px-4 pt-4 sm:pt-0">
        <Image
          className="h-0 min-h-full w-full rounded-xl object-cover object-top [grid-area:1/1]"
          width={1080}
          height={1080}
          src="/assets/sites/donaid/overview-hero.jpg"
          alt=""
        />
        <div className="relative isolate grid grid-rows-1 gap-2 px-4 pt-4 pb-5 text-white [grid-area:1/1] sm:grid-cols-[auto_1fr] sm:px-8 sm:pt-8 sm:pb-9">
          <div className="to-stone-transparent absolute inset-0 -z-10 rounded-xl bg-gradient-to-t from-black/50 backdrop-blur-lg [mask-image:linear-gradient(transparent,white_75%)]"></div>
          <h1 className="text-4xl leading-[0.75] font-medium sm:col-span-2 sm:row-[2]">
            DonAid Demo
          </h1>
          <p className="text-xl tracking-[-0.2] sm:col-span-2 sm:row-[3]">
            Play with the DonAid system simulation. It’s on us
          </p>
          <a
            href="#merchant-sites"
            className="inline-flex justify-self-start rounded-md bg-blue-600 py-2 ps-3 pe-2 text-blue-100 sm:row-[4]"
          >
            Choose a Merchant
          </a>
          <form
            className="group order-first mb-auto inline-flex w-[min(20ch,100%)] items-center gap-2 justify-self-start rounded-md border border-stone-400 bg-stone-200/75 py-2 ps-3 pe-4 text-stone-700 outline-stone-50 focus-within:outline sm:order-none sm:row-[4]"
            action={handleSearch}
          >
            <input
              type="text"
              name="tag"
              className="w-full min-w-0 placeholder:text-current focus:outline-none"
              placeholder="Already got a tag?"
            />
            <QRCode className="size-4 group-focus-within:sr-only" />
            <button className="sr-only group-focus-within:not-sr-only">
              <svg
                className="size-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                width={24}
                height={24}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5"
                />
              </svg>
              <span className="sr-only">Submit</span>
            </button>
          </form>
        </div>
        <h2
          id="merchant-sites"
          className="py-2 text-center text-sm tracking-[4] text-stone-500 uppercase"
        >
          Merchant Sites
        </h2>
      </div>
      <Drawer />
    </section>
  );
}
