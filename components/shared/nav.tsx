'use client';
import { authClient } from '@/libraries/globals';
import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import Forward from '@/components/graphics/forward';
import Person from '../graphics/person';
import { AuthDialogTrigger } from '../auth/dialog';
import RightSidebar from '../graphics/right-sidebar';

export default function Nav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: sessionData } = authClient.useSession();
  if (!process.env.NEXT_PUBLIC_HOME_URL) {
    return;
  }
  const navItems = [
    { name: 'Home', url: process.env.NEXT_PUBLIC_HOME_URL },
    { name: 'Demo', url: '/' },
    { name: 'Track', url: '/donations' },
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
        className="inline-flex items-center gap-1 self-center rounded-xl border border-stone-300 px-2 py-1.25 text-xs"
        onClick={() => setMenuOpen(true)}
      >
        Menu
        <RightSidebar className="size-3.5 text-stone-500" />
      </button>
      <div
        className={clsx(
          'fixed inset-0 z-50 grid grid-cols-[1fr_minmax(0,22rem)] transition-transform',
          menuOpen ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <button
          className={clsx(
            'row-[1/-1] inline-grid h-full justify-end bg-stone-700/75 px-2 py-4 text-stone-400 transition-[opacity,visibility]',
            menuOpen ? 'visible opacity-100 duration-500' : 'invisible opacity-0 duration-75',
          )}
          onClick={() => setMenuOpen(false)}
        >
          <span className="[writing-mode:vertical-rl]">Close</span>
        </button>
        <nav className="flex flex-col bg-stone-200">
          {sessionData ? (
            <header
              className={clsx(
                linkStyle,
                'mb-auto flex items-center gap-1 border border-stone-300',
                pathname === '/account' && 'mt-auto font-semibold',
              )}
            >
              <Person className="size-4" /> {sessionData.user.name}
              <button
                className="ms-auto rounded border border-stone-300 px-2 py-1 text-sm leading-none"
                onClick={() => authClient.signOut()}
              >
                Sign out
              </button>
            </header>
          ) : (
            <AuthDialogTrigger
              className={`${linkStyle} mb-auto inline-grid grid-cols-[auto_1fr_auto] items-center gap-2 border border-stone-300 text-start`}
              setState={setMenuOpen}
              state={false}
            >
              <Person className="size-4" />
              Log in
              <Forward className="size-4 lg:size-3" strokeWidth={1} />
            </AuthDialogTrigger>
          )}
          {/* <button
            className={clsx(
              'mb-auto inline-grid items-start justify-items-end bg-stone-200 px-8 py-6 transition-opacity lg:hidden',
              menuOpen ? 'opacity-100 delay-300 duration-500' : 'opacity-0',
            )}
            onClick={() => setMenuOpen(false)}
          >
            <Cancel className="size-5" />
          </button> */}
          {navItems.map(({ name, url }) => (
            <NavLink className={clsx(pathname === url && 'font-semibold')} href={url} key={url}>
              {name}
            </NavLink>
          ))}
          {sessionData ? (
            <button
              className={`${linkStyle} mt-auto inline-flex items-center justify-between border border-stone-300 text-start`}
              onClick={() => authClient.deleteUser()}
            >
              Delete account
              <Forward className="size-4 lg:size-3" strokeWidth={1} />
            </button>
          ) : (
            <span className="mt-auto"></span>
          )}
        </nav>
      </div>
    </>
  );
}
