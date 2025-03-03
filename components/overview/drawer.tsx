'use client';

import Link from 'next/link';
import Image from 'next/image';

export default function Drawer() {
  const items = [
    {
      hash: 'mcgyver',
      merchant: 'mcgyver',
      hero: 'miracles',
      name: 'McGyver',
      type: 'OTC Donation',
      text: "A straightforward fundraising partnership, where things go nicely as planned. Scan the QR code. Check the progress of your individual donation. And - get a narrative on the tracking page about the charity you're supporting, as well as a link to the McGyvers CSR page—engage with their supporters in a way that's never been possible before.",
      cta: 'Buy McGyver',
    },
    {
      hash: 'runrise',
      merchant: 'chris',
      hero: 'runrise',
      name: 'Run & Rise',
      type: 'Casual Fundraising',
      text: 'Chris at the College.  We deliberately ensure that the event organiser, Chris is slow in forwarding donations.  So try this demo site to see how DonAid identifies any anomalies: late remittances & underpayments. And how they are rectified. And how that allowed charities to partner with new and smaller fundraising partners, with total confidence and brand protection.',
      cta: 'Join the Marathon',
    },
    {
      hash: 'besco',
      merchant: 'besco',
      hero: 'hopewell',
      name: 'Besco',
      type: 'Cause Marketing',
      text: 'An example of Cause Related Marketing. Keeping track of every unit of the CRM product sold, and confirming when the product manufacturer delivers on its promise of donating to the chosen charity',
      cta: 'Buy Verdant Springwater',
    },
    {
      hash: 'melodies',
      merchant: 'm4m',
      hero: 'melodies',
      name: 'Melodies for Meals',
      type: 'Fundraising Concert',
      text: 'The DonAid system tracks and confirms that the donation element for every ticket is accurately accounted and forwarded.',
      cta: 'Book a gala seat',
    },
    {
      hash: 'moonbucks',
      merchant: 'moonbucks',
      hero: 'luna',
      name: 'Moonbucks',
      type: 'Membership Points',
      text: 'Their POS terminals are operated by staff: either hand held, or counter-based tills.   So this simulation suggests how DonAid operates when charities work with F&B outlets, supermarkets, and other larger fundraising partners.',
      cta: 'Book a seat',
    },
  ];
  return (
    <ul className="drawer grid">
      {items.map(({ hash, merchant, hero, name, type, text, cta }, index) => (
        <li
          key={hash}
          id={hash}
          className="contents"
          style={{ '--drawer-number': index + 1 } as React.CSSProperties}
        >
          <header
            className="drawer-header sticky flex justify-between border-t border-t-stone-400 bg-stone-200 px-4 py-2"
            onClick={(event) => {
              const element = event.currentTarget as HTMLElement;
              const nextElement = element.nextElementSibling as HTMLElement;
              window.scrollTo({
                top: nextElement.offsetTop - 40.5 * (index + 1),
                behavior: 'smooth',
              });
            }}
          >
            <h3 className="inline-flex gap-1">
              <Image src={`/assets/merchants/${merchant}/logo.png`} alt="" width={24} height={24} />
              {name}
            </h3>
            <p className="border border-stone-300 px-1.5 pt-1.5 text-xs leading-none text-stone-600">
              {type}
            </p>
          </header>
          <article className="drawer-body px-4 pb-6">
            <h4 className="sr-only">About</h4>
            <Image src={`/assets/campaigns/${hero}/hero.png`} alt="" width={720} height={240} />
            <p className="py-4 text-sm text-stone-600">{text}</p>
            <Link
              href={`/${hash}`}
              className="inline-flex rounded-md bg-blue-600 px-3 py-1 text-blue-100"
            >
              {cta}
            </Link>
          </article>
        </li>
      ))}
    </ul>
  );
}
