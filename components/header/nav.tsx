'use client';
import AuthDialogTrigger from '@/components/auth/dialog-trigger';
import Forward from '@/components/graphics/forward';
import Person from '@/components/graphics/person';
import { MenuDialogStateContext } from '@/components/header/context';
import { authClient } from '@/libraries/better-auth/client';
import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useContext } from 'react';

export default function Nav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useContext(MenuDialogStateContext) || [false, () => {}];
  const { data: session } = authClient.useSession();
  const navItems = [
    { name: 'Home', url: process.env.NEXT_PUBLIC_HOME_URL || '/' },
    { name: 'Demo', url: '/' },
    { name: 'Track', url: '/donations' },
  ];
  const linkStyle = clsx(
    'sm:max-w-sm flex items-center col-start-2',
    'px-5 py-3 bg-stone-200',
    'leading-[-0.5] tracking-tight',
  );
  return (
    <div
      className={clsx(
        'fixed inset-0 z-50 grid grid-cols-[1fr_minmax(0,22rem)] transition-transform',
        menuOpen ? 'translate-x-0' : 'translate-x-full',
      )}
    >
      <button
        type="button"
        className={clsx(
          'row-[1/-1] inline-grid h-full justify-end bg-stone-700/75 px-2 py-4 text-stone-400 transition-[opacity,visibility]',
          menuOpen ? 'visible opacity-100 duration-500' : 'invisible opacity-0 duration-75',
        )}
        onClick={() => setMenuOpen(false)}
      >
        <span className="[writing-mode:vertical-rl]">Close</span>
      </button>
      <nav className="flex flex-col bg-stone-200">
        <Suspense fallback={<p>Checking...</p>}>
          {session ? (
            <header
              className={clsx(linkStyle, 'mb-auto flex items-center gap-1 border border-stone-300')}
            >
              <Person className="size-4" /> {session.user.name}
              <button
                type="button"
                className="ms-auto rounded border border-stone-300 px-2 py-1 text-sm leading-none"
                onClick={() => authClient.signOut()}
              >
                Sign out
              </button>
            </header>
          ) : (
            <AuthDialogTrigger
              className={`${linkStyle} mb-auto inline-grid grid-cols-[auto_1fr_auto] items-center gap-2 border border-stone-300 text-start`}
              callback={() => setMenuOpen(false)}
            >
              <Person className="size-4" />
              Log in
              <Forward className="size-4 lg:size-3" strokeWidth={1} />
            </AuthDialogTrigger>
          )}
        </Suspense>
        {navItems.map(({ name, url }) => (
          <NavLink
            className={clsx(pathname === url && 'font-semibold', linkStyle)}
            href={url}
            key={url}
          >
            {name}
          </NavLink>
        ))}
        {session ? (
          <button
            type="button"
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
  );
}
function NavLink({
  children,
  className,
  href,
}: {
  children: React.ReactNode;
  className: string;
  href: string;
}) {
  const [menuOpen, setMenuOpen] = useContext(MenuDialogStateContext) || [true, () => {}];
  return (
    <Link className={className} href={href} onClick={() => setMenuOpen(!menuOpen)}>
      {children}
    </Link>
  );
}
