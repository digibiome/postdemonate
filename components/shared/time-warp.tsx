import { formatRelative } from 'date-fns';

export default function TimeWarp({ date }: { date: Date }) {
  return <>{formatRelative(date, new Date())}</>;
}
