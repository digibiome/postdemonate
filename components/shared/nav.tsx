'use client';
import Cancel from '@/components/graphics/cancel';
import { authClient } from '@/libraries/globals';
import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Squares from '../graphics/squares';
import { useState } from 'react';
import Forward from '../graphics/forward';

const Nav = () => {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: sessionData } = authClient.useSession();
  const navItems = [
    { name: 'Home', url: '/' },
    { name: 'Tracking', url: '/track' },
    { name: 'Merchants', url: '/merchants' },
    { name: 'Charities', url: '/charities' },
    { name: 'Campaigns', url: '/campaigns' },
  ];
  const linkStyle = clsx(
    'sm:max-w-sm flex items-center col-start-2',
    'px-5 py-3 bg-stone-200',
    'leading-[-0.5] tracking-tight',
  );
  const NavLink = ({
    children,
    className,
    href,
  }: {
    children: React.ReactNode;
    className: string;
    href: string;
  }) => (
    <Link className={`${linkStyle} ${className}`} href={href} onClick={() => setMenuOpen(false)}>
      {children}
    </Link>
  );
  return (
    <>
      <button
        className="rounded-xl border border-stone-300 p-2 lg:hidden"
        onClick={() => setMenuOpen(true)}
      >
        <Squares className="size-5 text-stone-500" />
      </button>
      <div
        className={clsx(
          'fixed inset-0 z-50 grid grid-cols-[1fr_minmax(0,22rem)] transition-transform lg:static lg:flex lg:translate-x-0 lg:gap-3',
          menuOpen ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <button
          className={clsx(
            'row-[1/-1] inline-grid h-full justify-end bg-stone-700/75 px-2 py-4 text-stone-400 transition-[opacity,visibility] lg:hidden',
            menuOpen ? 'visible opacity-100 duration-500' : 'invisible opacity-0 duration-75',
          )}
          onClick={() => setMenuOpen(false)}
        >
          <span className="[writing-mode:vertical-rl]">Close</span>
        </button>
        <nav className="flex flex-col bg-stone-200 lg:flex-row lg:gap-4">
          <button
            className={clsx(
              'mb-auto inline-grid items-start justify-items-end bg-stone-200 px-8 py-6 transition-opacity lg:hidden',
              menuOpen ? 'opacity-100 delay-300 duration-500' : 'opacity-0',
            )}
            onClick={() => setMenuOpen(false)}
          >
            <Cancel className="size-5" />
          </button>
          {navItems.map(({ name, url }) => (
            <NavLink
              className={clsx('lg:px-0', pathname === url && 'font-semibold')}
              href={url}
              key={url}
            >
              {name}
            </NavLink>
          ))}
          {sessionData ? (
            <NavLink
              className={clsx(
                'mt-auto inline-flex items-center border border-stone-300 lg:border-none lg:px-0',
                pathname === '/account' && 'mt-auto font-semibold',
              )}
              href="/account"
            >
              Account
              <Forward className="ms-auto size-4 lg:hidden" strokeWidth={1} />
            </NavLink>
          ) : (
            <button
              className={`${linkStyle} mt-auto inline-flex items-center justify-between border border-stone-300 text-start lg:mt-0 lg:gap-0.5 lg:self-center lg:rounded-xl lg:py-1.5`}
              onClick={() => {
                setMenuOpen(false);
                const authDialog: HTMLDialogElement | null = document.querySelector('#auth-dialog');
                if (authDialog) {
                  authDialog.showModal();
                }
              }}
            >
              Login
              <Forward className="size-4 lg:size-3" strokeWidth={1} />
            </button>
          )}
        </nav>
      </div>
    </>
  );
};

export default Nav;
