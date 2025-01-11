import QRCode from '../assets/common/qrCode';
import Drawer from '../components/overview/drawer';

export default function Home() {
  return (
    <main>
      <section>
        <div className="drawer-sandwich grid grid-rows-1 gap-3 px-4 pt-4">
          <img
            className="h-0 min-h-full w-full object-cover"
            src="https://placehold.co/360"
            alt=""
          />
          <h1 className="text-3xl font-medium">
            DonAid <br />
            Playground
          </h1>
          <p className="tracking-[-0.2]">Play with the DonAid system simulation. It’s on us</p>
          <a
            className="inline-flex min-w-[28ch] items-center gap-2 justify-self-start border border-stone-400 py-2 pe-4 ps-3"
            href={`${process.env.TRACKING_URL}`}
          >
            <QRCode className="size-4" />
            Got a tracking code?
          </a>
          <h2 className="py-2 text-xl font-medium">Merchant Sites</h2>
        </div>
        <Drawer />
      </section>
    </main>
  );
}
