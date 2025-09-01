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
    type: 'Over the counter',
    text: (
      <>
        An straightforward OTC donation demo, where everything runs smoothly, as seen from the
        donor’s perspective
      </>
    ),
    checkout: (
      <>
        At the checkout stage, they’re invited to donate. Try it now. Choose the amount you want to
        donate
      </>
    ),
    receipt: (
      <>
        The till roll confirms the donation. But it also provides a link to donation tracking, and
        information about the Charity / CSR partnership.
      </>
    ),
    tracking: (
      <>
        The transaction is already recorded on the Verify servers. Use Visit Tracking for a full
        guide to the tracking page.
      </>
    ),
    cta: 'Buy McBurgher',
  },

  {
    hash: 'verdant',
    partnershipId: 3,
    pointId: 3,
    amount: 100,
    name: 'Verdant Water',
    icon: <Besco />,
    type: 'Cause Marketing',
    text: <>This is an example of a possible CRM campaign donation.</>,
    checkout: (
      <>
        The customer has chosen Verdant Water, on the promise that Verdant will support the charity.
      </>
    ),
    receipt: (
      <>
        Now, as part of their receipt, the shopper has a unique donation receipt code. Which will be
        proof of Verdant’s CRM fulfilment Scan the code (or click the text string beneath it) to see
        the tracking page.
      </>
    ),
    tracking: (
      <>
        The transaction is already recorded on the Verify servers. Use Visit Tracking for a full
        guide to the tracking page.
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
    type: 'Online',
    text: (
      <>
        This is a simple example of how any online campaign can work with Verify In this case, it’s
        a gala dinner with part of the table price going to support the KL Orchestra.
      </>
    ),
    checkout: (
      <>The organisers are committing to send RM 75 to the orchestra fund, for every table sold.</>
    ),
    receipt: (
      <>
        The supporter buys the table, and the donation receipt and tracking code are part of the
        ticket.
      </>
    ),
    tracking: (
      <>
        The transaction is already recorded on the Verify servers. Use Visit Tracking for a full
        guide to the tracking page.
      </>
    ),
    cta: 'Book a seat',
  },
  {
    hash: 'airmalaysia',
    partnershipId: 5,
    pointId: 5,
    amount: 20,
    name: 'AirMalaysia',
    icon: <Moonbucks />,
    type: 'Points and more',
    text: (
      <>
        Your supporters can donate more than just money. They can donate store card points, in-game
        currencies, and other things of value. Here we show how airmiles can be donated.
      </>
    ),
    checkout: (
      <>
        The airline is supporting its partner charity, and gives the passenger the option to donate
        airmiles. On the airline app, or its website, the passenger confirms the donation.
      </>
    ),
    receipt: (
      <>
        The airmiles donation is converted to a cash equivalent by the airline, with a commitment to
        forward that amount to the charity. The QR code is the start of the proof of fulfillment
      </>
    ),
    tracking: (
      <>
        The transaction is already recorded on the Verify servers. Use Visit Tracking for a full
        guide to the tracking page.
      </>
    ),
    cta: 'Order a latte',
  },
  {
    hash: 'funrun',
    partnershipId: 2,
    pointId: 2,
    amount: 10000,
    name: 'Fun Run',
    icon: <RunRise />,
    type: 'Casual Fundraising',
    text: (
      <>
        DonAid Verify allows you to partner with community and amateur fundraisers, without risking
        your brand reputation. Here, well-meaning Chris is organising a fun run for charity. He
        accepts donations, but is slow to forward them. No problem. DonAid Verify can recognise and
        deal with that, or any other anomaly.
      </>
    ),
    checkout: (
      <>
        In structure, this is a standard on-line fundraiser. Pay the participation fee, and you’ll
        receive your receipt and tracking QR code
      </>
    ),
    receipt: (
      <>
        Now scan the QR, and register to “Follow” this donation, to see a simple example of the
        Verify audit trail in action
      </>
    ),
    tracking: (
      <>
        The transaction is already recorded on the Verify servers. Use Visit Tracking for a full
        guide to the tracking page.
      </>
    ),
    cta: 'Join the Marathon',
  },
];
