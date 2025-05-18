'use client';
export default function TimeMeridiem({ text }: { text: string }) {
  const parts = new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
  }).formatToParts(new Date(text));
  return (
    <>
      {parts.find(({ type }) => type === 'day')?.value}{' '}
      {parts.find(({ type }) => type === 'month')?.value}{' '}
      {parts.find(({ type }) => type === 'year')?.value}
    </>
  );
}
