'use client';
export default function TimeMeridiem({ date }: { date: Date }) {
  const parts = new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
  }).formatToParts(date);
  return (
    <>
      {parts.find(({ type }) => type === 'day')?.value}{' '}
      {parts.find(({ type }) => type === 'month')?.value}{' '}
      {parts.find(({ type }) => type === 'year')?.value}
    </>
  );
}
