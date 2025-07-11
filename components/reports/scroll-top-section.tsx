'use client';
import clsx from 'clsx';
import { useEffect, useRef, useState } from 'react';

export default function ScrollTopSection({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const aside = useRef<HTMLElement>(null);
  function handleAsideIntersection(entries: IntersectionObserverEntry[]) {
    const [entry] = entries;
    setVisible(entry.isIntersecting);
  }
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const observer = new IntersectionObserver(handleAsideIntersection, {
      root: null,
      rootMargin: '0px',
      threshold: 0.1,
    });
    if (aside.current) {
      observer.observe(aside.current);
    }
    return () => {
      observer.disconnect();
    };
  }, [aside]);

  return (
    <aside ref={aside} className={className}>
      {children}
      <div
        className={clsx(
          'fixed inset-x-0 top-0 z-50 grid place-items-center bg-gradient-to-b from-stone-200 via-stone-200 to-stone-200/0 py-2 transition',
          !visible ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-full opacity-0',
        )}
      >
        <button
          className="rounded-xl border border-stone-300 bg-stone-200 px-2 py-1 hover:bg-stone-300"
          onClick={() => window.scrollTo(0, 0)}
          type="button"
        >
          Scroll to top
        </button>
      </div>
    </aside>
  );
}
