'use client';
import Down from '@/components/graphics/down';
import { HighlightContext } from '@/components/reports/context';
import { clsx } from 'clsx';
import { useContext, useEffect, useRef, useState } from 'react';

export default function ScrollToSection({
  text = 'Scroll to donation',
  className,
}: {
  text?: string;
  className?: string;
}) {
  const highlight = useContext(HighlightContext);
  const [visible, setVisible] = useState(true);
  function handleHighlightIntersection(entries: IntersectionObserverEntry[]) {
    const [entry] = entries;
    setVisible(!entry.isIntersecting);
  }
  const intersectionObserverOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.1,
  };
  useEffect(() => {
    const asideObserver = new IntersectionObserver(
      handleHighlightIntersection,
      intersectionObserverOptions,
    );
    if (highlight?.current) {
      asideObserver.observe(highlight.current);
    }
    return () => {
      asideObserver.disconnect();
    };
  }, [highlight, intersectionObserverOptions]);
  return (
    <ScrollTopSection className={clsx('text-xs', visible ? 'grid' : 'hidden', className)}>
      <ScrollToButton className="inline-flex items-center justify-center gap-x-1.5 bg-blue-600 py-2.25 ps-3 pe-2.5 text-sm leading-[1] font-medium text-blue-100 hover:opacity-90 md:mask-r-from-75% md:mask-l-from-75%">
        {text}
        <Down strokeWidth={2} className="inline-block size-[1em] align-middle" />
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
  const [visible, setVisible] = useState(true);
  function handleAsideIntersection(entries: IntersectionObserverEntry[]) {
    const [entry] = entries;
    setVisible(entry.isIntersecting);
  }
  const intersectionObserverOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.1,
  };
  useEffect(() => {
    const asideObserver = new IntersectionObserver(
      handleAsideIntersection,
      intersectionObserverOptions,
    );
    if (aside.current) {
      asideObserver.observe(aside.current);
    }
    return () => {
      asideObserver.disconnect();
    };
  }, [aside, intersectionObserverOptions]);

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
