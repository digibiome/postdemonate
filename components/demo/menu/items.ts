type MenuItem = {
  id: string;
  title: string;
  description: string;
  href: string;
  img: string;
  /**
   * Loads a whole new page. Without an account, the profile leads to the account form, which would
   * otherwise open as a pop-up over an empty page.
   */
  fullLoad?: boolean;
};

export const items: MenuItem[] = [
  {
    id: 'item-home',
    title: 'Home',
    description: 'Main landing page outlining its value proposition and inquiry contact point',
    href: 'https://postdonate.com',
    img: 'home.jpg',
  },
  {
    id: 'item-demo',
    title: 'Demo',
    description:
      'Working examples of donation tracking covering a wide variety of charity partnerships',
    href: '/',
    img: 'demo.jpg',
  },
  {
    id: 'item-tracking',
    title: 'Tracking',
    description: 'A list of mock donations that you have followed',
    href: '/donations',
    img: 'tracking.jpg',
  },
  {
    id: 'item-ledger',
    title: 'Trustee ledger',
    description:
      'A realtime, published accounting ledger for the money remitted to and released by the auditing trustee',
    href: '/ledger',
    img: 'ledger.jpg',
  },
  {
    id: 'item-profile',
    title: 'Profile',
    description: 'Your tracker account profile details and settings',
    href: '/profile',
    fullLoad: true,
    img: 'profile.jpg',
  },
];
