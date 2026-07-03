'use client';
export default function PlainTimeDate({ date }: { date: Date }) {
  return (
    <>{`${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })} ${date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}`}</>
  );
}
