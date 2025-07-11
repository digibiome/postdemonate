'use client';
import { useContext } from 'react';
import { HighlightContext } from './context';

export default function ScrollToButton({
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
