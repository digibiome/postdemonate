'use client';
import { authClient } from '@/libraries/globals';
import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import Forward from '@/components/graphics/forward';
import Squares from '@/components/graphics/squares';
import Person from '../graphics/person';

const Nav = () => {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: sessionData } = authClient.useSession();
  if (!process.env.NEXT_PUBLIC_HOME_URL) {
    return;
  }
  const navItems = [
    { name: 'Home', url: process.env.NEXT_PUBLIC_HOME_URL },
    { name: 'Demo', url: '/' },
    { name: 'Track', url: '/track' },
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
        className="inline-flex items-center gap-1 self-center rounded-xl border border-stone-300 py-0.5 ps-2.5 pe-2"
        onClick={() => setMenuOpen(true)}
      >
        Menu
        <Squares className="size-4 text-stone-500" />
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
                'mb-auto grid gap-1 border border-stone-300',
                pathname === '/account' && 'mt-auto font-semibold',
              )}
            >
              <p className="flex gap-2">
                <Person className="size-4" /> {sessionData.user.name}
              </p>
              <menu className="flex gap-2">
                <li>
                  <button onClick={() => authClient.deleteUser()}>Delete Account</button>
                </li>
                <li>
                  <button onClick={() => authClient.signOut()}>Sign out</button>
                </li>
              </menu>
            </header>
          ) : (
            <button
              className={`${linkStyle} mb-auto inline-grid grid-cols-[auto_1fr_auto] items-center gap-2 border border-stone-300 text-start`}
              onClick={() => {
                setMenuOpen(false);
                const authDialog: HTMLDialogElement | null = document.querySelector('#auth-dialog');
                if (authDialog) {
                  authDialog.showModal();
                }
              }}
            >
              <Person className="size-4" />
              Log in
              <Forward className="size-4 lg:size-3" strokeWidth={1} />
            </button>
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
              onClick={() => {
                setMenuOpen(false);
                const authDialog: HTMLDialogElement | null = document.querySelector('#auth-dialog');
                if (authDialog) {
                  authDialog.showModal();
                }
              }}
            >
              Log out
              <Forward className="size-4 lg:size-3" strokeWidth={1} />
            </button>
          ) : (
            <span className="mt-auto"></span>
          )}
        </nav>
      </div>
    </>
  );
};

export default Nav;
