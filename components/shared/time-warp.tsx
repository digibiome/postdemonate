import { formatRelative } from 'date-fns';

export default function TimeWarp({ text }: { text: Date | string }) {
  function time(date: Date | string) {
    const now = new Date();
    return formatRelative(date, now);
  }
  return <>{time(text)}</>;
}
