'use client';
export default function Datelone({ text }: { text: string }) {
  const parts = new Intl.DateTimeFormat('en', {
    timeStyle: 'short',
    hour12: true,
  }).formatToParts(new Date(text));
  return (
    <>
      {parts.find(({ type }) => type === 'hour')?.value}:
      {parts.find(({ type }) => type === 'minute')?.value}
      <span className="inline-block -translate-y-[0.75em] text-[0.5em]">
        {parts.find(({ type }) => type === 'dayPeriod')?.value}
      </span>
    </>
  );
}
