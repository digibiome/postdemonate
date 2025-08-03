'use client';
import Down from '@/components/graphics/down';
import { clsx } from 'clsx';
import { useContext, useEffect, useRef, useState } from 'react';
import { HighlightContext } from '@/components/reports/context';

export default function ScrollToSection({
  text = 'Scroll to donation',
  className,
}: {
  text?: string;
  className?: string;
}) {
  return (
    <ScrollTopSection
      className={clsx('grid justify-center px-2.75 py-2 text-xs sm:px-7.75', className)}
    >
      <ScrollToButton className="inline-flex items-center gap-x-0.5 rounded-xl border border-stone-300 px-2 py-1 hover:bg-stone-300/50">
        {text}
        <Down className="inline-block size-[1em] align-middle" />
      </ScrollToButton>
    </ScrollTopSection>
  );
}
function ScrollTopSection({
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
function ScrollToButton({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const highlight = useContext(HighlightContext);
  return (
    <button
      type="button"
      onClick={() =>
        highlight && highlight.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      className={className}
    >
      {children}
    </button>
  );
}
