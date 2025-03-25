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
      <div className="drawer-sandwich grid grid-rows-1 gap-3 px-4 pt-4">
        <Image
          className="h-0 min-h-full w-full object-cover"
          width={1080}
          height={1080}
          src="/assets/sites/donaid/overview-hero.jpg"
          alt=""
        />
        <h1 className="text-3xl font-medium">DonAid Demo</h1>
        <p className="tracking-[-0.2]">Play with the DonAid system simulation. It’s on us</p>
        <a
          href="#merchant-sites"
          className="inline-flex justify-self-start rounded-md bg-blue-600 px-3 py-2 text-blue-100"
        >
          Choose a Merchant
        </a>
        <form
          className="inline-flex min-w-[28ch] items-center gap-2 justify-self-start rounded-md border border-stone-400 py-2 ps-3 pe-4"
          action={handleSearch}
        >
          <QRCode className="size-4" />
          <input type="text" name="tag" placeholder="Already got a tag?" />
        </form>
        <h2 id="merchant-sites" className="py-2 text-xl font-medium">
          Merchant Sites
        </h2>
      </div>
      <Drawer />
    </section>
  );
}
