'use client';
export default function PlainTimeDate({ text }: { text: string }) {
  const date = new Date(text);
  return (
    <>{`${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })} ${date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}`}</>
  );
}
