import Besco from '@/components/graphics/besco';
import McGyver from '@/components/graphics/mcgyver';
import Melodies from '@/components/graphics/melodies';
import Moonbucks from '@/components/graphics/moonbucks';
import RunRise from '@/components/graphics/runrise';
import { JSX } from 'react';
export type Partner = {
  hash: string;
  name: string;
  type: string;
  text: string;
  partnershipId: number;
  pointId: number;
  amount: number;
  icon: JSX.Element;
  cta: string;
};
export const partners: Partner[] = [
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
    hash: 'besco',
    partnershipId: 3,
    pointId: 3,
    amount: 100,
    name: 'Besco',
    icon: <Besco />,
    type: 'Cause Marketing',
    text: 'An example of Cause Related Marketing. Keeping track of every unit of the CRM product sold, and confirming when the product manufacturer delivers on its promise of donating to the chosen charity',
    cta: 'Buy a bottle',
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
    cta: 'Book a seat',
  },
];
