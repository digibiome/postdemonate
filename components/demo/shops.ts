import type { Metadata } from 'next';

type Shop = {
  /** The browser tab's title on each of the shop's pages. */
  titles: { checkout: string; receipt: string; print: string };
  description: string;
};

/**
 * The demo shops. A new one also needs its design in `site/` and `receipt/site/`, its page in
 * `app/(demo)/(checkout)/`, its pictures, and its journey in the database.
 */
const SHOPS = {
  mcgyver: {
    titles: {
      checkout: 'McGyver | Checkout',
      receipt: 'Postdonate | McGyver Receipt',
      print: 'McGyver | Receipt',
    },
    description:
      'A straightforward OTC donation, where everything runs smoothly, as seen from the donor’s perspective',
  },
  airmalaysia: {
    titles: {
      checkout: 'AirMalaysia | Checkout',
      receipt: 'Postdonate | AirMalaysia Receipt',
      print: 'AirMalaysia | Receipt',
    },
    description:
      'Your supporters can donate more than just money. They can donate store card points, in-game currencies, and other things of value. Here we show how airmiles can be donated',
  },
  besco: {
    titles: {
      checkout: 'Besco | Checkout',
      receipt: 'Postdonate | Besco Receipt',
      print: 'Besco | Receipt',
    },
    description:
      'A cause-related marketing campaign works hand-in-hand with Postdonate donation tracking',
  },
  melodies: {
    titles: {
      checkout: 'Melodies for Meals | Checkout',
      receipt: 'Postdonate | Melodies for Meals Receipt',
      print: 'Melodies for Meals | Receipt',
    },
    description:
      'An online campaign such as a gala dinner can work with Postdonate. In this example, it’s a part of the table price going to support the KL Orchestra',
  },
  chris: {
    titles: {
      checkout: 'Fun Run | Checkout',
      receipt: 'Chris | Receipt',
      print: 'Postdonate | Fun Run Receipt',
    },
    description:
      'Postdonate allows you to partner with community and amateur fundraisers, without risking your brand reputation. Here, well-meaning Chris is organising a fun run for charity. He accepts donations, but is slow to forward them. No problem. Postdonate can recognise and deal with that, or any other anomaly',
  },
} satisfies Record<string, Shop>;

export type ShopKey = keyof typeof SHOPS;

export function isShop(key: string): key is ShopKey {
  return Object.hasOwn(SHOPS, key);
}

export function shopMetadata(key: string, page: keyof Shop['titles']): Metadata {
  if (!isShop(key)) return {};
  const { titles, description } = SHOPS[key];
  return { title: titles[page], description };
}
