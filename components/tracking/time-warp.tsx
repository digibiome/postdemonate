import { formatRelative } from 'date-fns';

export default function TimeWarp({ text, className }: { text: Date | string; className: string }) {
  function time(date: Date | string) {
    const now = new Date();
    return formatRelative(date, now);
  }
  return <span className={className}>{time(text)}</span>;
}
