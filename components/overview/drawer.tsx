'use client';

import Link from 'next/link';
import Image from 'next/image';
import McGyver from '@/libraries/graphics/mcgyver';
import RunRise from '@/libraries/graphics/runrise';
import Besco from '@/libraries/graphics/besco';
import Melodies from '@/libraries/graphics/melodies';
import Moonbucks from '@/libraries/graphics/moonbucks';
import ShortForm from '../shared/short-form';
import QRCode from '@/libraries/graphics/qrCode';

export default function Drawer() {
  const items = [
    {
      hash: 'mcgyver',
      partnershipId: 1,
      pointId: 1,
      amount: 8,
      name: 'McGyver',
      icon: <McGyver />,
      type: 'OTC Donation',
      text: "A straightforward fundraising partnership, where things go nicely as planned. Scan the QR code. Check the progress of your individual donation. And - get a narrative on the tracking page about the charity you're supporting, as well as a link to the McGyvers CSR page—engage with their supporters in a way that's never been possible before.",
      cta: 'Buy McBurgher',
    },
    {
      hash: 'runrise',
      partnershipId: 2,
      pointId: 2,
      amount: 10000,
      name: 'Run & Rise',
      icon: <RunRise />,
      type: 'Casual Fundraising',
      text: 'Chris at the College.  We deliberately ensure that the event organiser, Chris is slow in forwarding donations.  So try this demo site to see how DonAid identifies any anomalies: late remittances & underpayments. And how they are rectified. And how that allowed charities to partner with new and smaller fundraising partners, with total confidence and brand protection.',
      cta: 'Join the Marathon',
    },
    {
      hash: 'besco',
      partnershipId: 3,
      pointId: 3,
      amount: 100,
      name: 'Besco',
      icon: <Besco />,
      type: 'Cause Marketing',
      text: 'An example of Cause Related Marketing. Keeping track of every unit of the CRM product sold, and confirming when the product manufacturer delivers on its promise of donating to the chosen charity',
      cta: 'Buy Verdant Springwater',
    },
    {
      hash: 'melodies',
      partnershipId: 4,
      pointId: 4,
      amount: 7500,
      name: 'Melodies for Meals',
      icon: <Melodies />,
      type: 'Fundraising Concert',
      text: 'The DonAid system tracks and confirms that the donation element for every ticket is accurately accounted and forwarded.',
      cta: 'Book a gala seat',
    },
    {
      hash: 'moonbucks',
      partnershipId: 5,
      pointId: 5,
      amount: 20,
      name: 'Moonbucks',
      icon: <Moonbucks />,
      type: 'Membership Points',
      text: 'Their POS terminals are operated by staff: either hand held, or counter-based tills.   So this simulation suggests how DonAid operates when charities work with F&B outlets, supermarkets, and other larger fundraising partners.',
      cta: 'Order a latte',
    },
  ];
  return (
    <ul className="drawer grid">
      {items.map(({ hash, partnershipId, pointId, amount, name, icon, type, text, cta }, index) => (
        <li
          key={hash}
          id={hash}
          className="contents"
          style={{ '--drawer-number': index + 1 } as React.CSSProperties}
        >
          <header
            className="drawer-header sticky flex justify-between border-t border-t-stone-300 bg-stone-200 px-4 py-2"
            onClick={(event) => {
              const element = event.currentTarget as HTMLElement;
              const nextElement = element.nextElementSibling as HTMLElement;
              window.scrollTo({
                top: nextElement.offsetTop - 40.5 * (index + 1),
                behavior: 'smooth',
              });
            }}
          >
            <h3 className="inline-flex items-center gap-2">
              {/* <Image className='rounded-full' src={`/assets/merchants/${merchant}/logo.png`} alt="" width={24} height={24} /> */}
              {icon}
              {name}
            </h3>
            <p className="border border-stone-300 px-1.5 pt-1.5 text-xs leading-none text-stone-600">
              {type}
            </p>
          </header>
          <article className="drawer-body grid grid-rows-1 px-4 pb-6 sm:grid-cols-[auto_auto] sm:items-center sm:justify-center sm:gap-12">
            <Image
              src={`/assets/sites/donaid/${hash}-start.jpg`}
              alt="huhu"
              className="h-full w-full rounded-xl object-cover sm:aspect-square sm:h-auto sm:max-w-sm"
              width={720}
              height={240}
            />
            <div>
              <h4 className="sr-only text-3xl sm:not-sr-only">{type}</h4>
              <p className="py-4 text-sm text-stone-600 sm:max-w-sm">{text}</p>
              <div className="flex gap-2">
                <Link
                  href={`/${hash}`}
                  className="inline-flex rounded-md bg-blue-600 px-3 py-1 text-blue-100"
                >
                  {cta}
                </Link>
                <ShortForm
                  merchantSlug={hash}
                  partnershipId={partnershipId}
                  pointId={pointId}
                  amount={amount}
                >
                  <button className="inline-flex gap-1 rounded-md border border-stone-400 py-1 ps-3 pe-2 text-stone-600">
                    Skip to QR Code
                    <QRCode />
                  </button>
                </ShortForm>
              </div>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
