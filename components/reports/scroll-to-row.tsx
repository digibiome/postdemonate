'use client';
import { useEffect } from 'react';

/** Brings one table row into view when the report opens. */
export default function ScrollToRow({ id }: { id: string }) {
  useEffect(() => {
    document.getElementById(id)?.scrollIntoView({ block: 'center' });
  }, [id]);
  return null;
}
