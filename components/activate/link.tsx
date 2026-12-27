'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentProps } from 'react';

/**
 * A link to `/activate`, which opens as a pop-up from any other page. On `/activate` itself the
 * router would open the pop-up over the full page, so there only the address changes. The form
 * reads its mode from the address, in the page and in the pop-up.
 */
export default function AccountLink({
  href,
  onClick,
  ...props
}: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const pathname = usePathname();
  return (
    <Link
      {...props}
      href={href}
      onClick={onClick}
      onNavigate={(event) => {
        if (pathname !== '/activate') return;
        event.preventDefault();
        window.history.replaceState(null, '', href);
      }}
    />
  );
}
