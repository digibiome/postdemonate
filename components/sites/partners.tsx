import Besco from '@/components/graphics/besco';
import McGyver from '@/components/graphics/mcgyver';
import Melodies from '@/components/graphics/melodies';
import Moonbucks from '@/components/graphics/moonbucks';
import RunRise from '@/components/graphics/runrise';

export const partners = [
  {
    hash: 'mcgyver',
    partnershipId: 1,
    pointId: 1,
    amount: 8,
    name: 'McGyver',
    icon: <McGyver />,
    type: 'OTC Donation',
    text: (
      <>
        This is an example of a regular OTC or round-up campaign, partnering with a major F&B
        corporate. In the background, this demo is generating several thousand McGuyver donations
        each day. Use the demo, track your donation. And then see - when the donation has been
        delivered in a day or two - your ability to find your individual donation, its complete
        audit trail, and proof of delivery
      </>
    ),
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
    text: (
      <>
        An example of Cause Related Marketing. Keeping track of every unit of the CRM product sold,
        and confirming when the product manufacturer delivers on its promise of donating to the
        chosen charity
      </>
    ),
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
    text: (
      <>
        The DonAid system tracks and confirms that the donation element for every ticket is
        accurately accounted and forwarded.
      </>
    ),
    cta: 'Book a seat',
  },
  {
    hash: 'moonbucks',
    partnershipId: 5,
    pointId: 5,
    amount: 20,
    name: 'Moonbucks',
    icon: <Moonbucks />,
    type: 'Membership Points',
    text: (
      <>
        Their POS terminals are operated by staff: either hand held, or counter-based tills. So this
        simulation suggests how DonAid operates when charities work with F&B outlets, supermarkets,
        and other larger fundraising partners.
      </>
    ),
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
    text: (
      <>
        Chris at the College. We deliberately ensure that the event organiser, Chris is slow in
        forwarding donations. So try this demo site to see how DonAid identifies any anomalies: late
        remittances & underpayments. And how they are rectified. And how that allowed charities to
        partner with new and smaller fundraising partners, with total confidence and brand
        protection.
      </>
    ),
    cta: 'Join the Marathon',
  },
];
