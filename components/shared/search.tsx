'use client';
import { redirect } from 'next/navigation';
import QRCode from '../graphics/qrCode';
import Send from '../graphics/send';
import { useState } from 'react';
import Spin from '../graphics/spin';
import clsx from 'clsx';

export default function SearchTag({
  className,
  placeholder = 'Already got a tag?',
}: {
  className?: string;
  placeholder?: string;
}) {
  const [loading, setLoading] = useState(false);
  async function handleSearch(formdata: FormData) {
    setLoading(true);
    redirect(`/donations/${formdata.get('tag')}`);
  }
  return (
    <form
      className={clsx(
        className,
        'group inline-flex items-center gap-2 rounded-md border border-stone-300 bg-stone-200/75 py-2 ps-3 pe-4 text-stone-700 outline-stone-50 focus-within:outline',
      )}
      action={handleSearch}
    >
      <input
        type="text"
        name="tag"
        className="w-full min-w-0 placeholder:text-current focus:outline-none"
        placeholder={placeholder}
      />
      <QRCode className="size-4 group-focus-within:sr-only" />
      <button className="sr-only group-focus-within:not-sr-only">
        {loading ? <Spin className="size-4" /> : <Send className="size-4" />}
        <span className="sr-only">Submit</span>
      </button>
    </form>
  );
}
