'use client';
import { authClient } from '@/libraries/globals';
import Cancel from '@/libraries/graphics/cancel';
import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const Nav = () => {
  const pathname = usePathname();
  const { data: sessionData } = authClient.useSession();
  const navItems = [
    { name: 'Overview', url: '/' },
    { name: 'Tracking', url: '/track' },
    { name: 'Merchants', url: '/merchants' },
    { name: 'Charities', url: '/charities' },
    { name: 'Campaigns', url: '/campaigns' },
  ];
  return (
    <nav
      id="menu"
      className="group fixed start-12 end-0 top-0 bottom-0 z-50 inline-grid translate-x-full [align-content:safe_center] bg-stone-200 shadow-xl transition-transform target:translate-x-0 lg:static lg:inline-flex lg:translate-x-0 lg:gap-3 lg:px-4 lg:shadow-none"
    >
      <a className="absolute end-0 top-0 p-4 lg:hidden" href="#">
        <Cancel className="size-5" />
      </a>
      {navItems.map(({ name, url }) => (
        <Link
          className={clsx(
            'px-[1em] py-[0.5em] leading-[-0.5] tracking-tight lg:px-0',
            pathname === url && 'font-semibold',
          )}
          href={url}
          key={url}
        >
          {name}
        </Link>
      ))}
      {sessionData && (
        <Link className="px-[1em] py-[0.5em] leading-[-0.5] tracking-tight lg:px-0" href="/account">
          Account
        </Link>
      )}
      <a
        className="invisible absolute inset-y-0 -start-12 end-full flex justify-center bg-stone-300/90 py-4 group-target:visible lg:hidden"
        href="#"
      >
        <span className="[writing-mode:vertical-rl]">Close</span>
      </a>
    </nav>
  );
};

export default Nav;
