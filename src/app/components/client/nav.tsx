'use client';
import Cancel from '@/app/assets/common/cancel';
import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const Nav = () => {
  const pathname = usePathname();
  const navItems = [
    { name: 'Overview', url: '/' },
    { name: 'Tracking', url: 'tracking' },
    { name: 'Merchants', url: 'merchants' },
    { name: 'Charities', url: 'charities' },
    { name: 'Campaigns', url: 'campaigns' },
  ];
  return (
    <nav
      id="menu"
      className="group fixed bottom-0 end-0 start-12 top-0 z-50 inline-grid translate-x-full bg-stone-200 shadow-xl transition-transform [align-content:safe_center] target:translate-x-0 lg:inline-flex"
    >
      <a className="absolute end-0 top-0 p-4" href="#">
        <Cancel className="size-5" />
      </a>
      {navItems.map(({ name, url }) => (
        <Link
          className={clsx(
            'px-[1em] py-[0.5em] leading-[-0.5]',
            pathname === url && 'font-semibold',
          )}
          href={url}
          key={url}
        >
          {name}
        </Link>
      ))}
      <a
        className="invisible absolute inset-y-0 -start-12 end-full flex justify-center bg-stone-300/90 py-4 group-target:visible"
        href="#"
      >
        <span className="[writing-mode:vertical-rl]">Close</span>
      </a>
    </nav>
  );
};

export default Nav;
