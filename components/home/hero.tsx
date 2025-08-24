import Drawer from '@/components/sites/drawer';
import Image from 'next/image';
import SearchTag from '../shared/search';

export default function HeroSection() {
  return (
    <section>
      <div className="drawer-sandwich grid grid-rows-1 gap-3 px-4 pt-4 sm:pt-0 lg:px-14">
        <Image
          className="h-0 min-h-full w-full rounded-xl object-cover object-top [grid-area:1/1]"
          width={1080}
          height={1080}
          src="/assets/donaid/demo-hero.jpg"
          alt=""
        />
        <div className="relative isolate grid grid-rows-1 gap-2 px-4 pt-4 pb-5 text-white [grid-area:1/1] sm:grid-cols-[auto_1fr] sm:px-8 sm:pt-8 sm:pb-9">
          <div className="to-stone-transparent absolute inset-0 -z-10 rounded-xl bg-gradient-to-t from-black/50 [mask-image:linear-gradient(transparent,white_75%)] backdrop-blur-lg"></div>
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
          <SearchTag className="order-first mb-auto w-[min(20ch,100%)] justify-self-start sm:order-none sm:row-[4]" />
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
