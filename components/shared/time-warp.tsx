import { formatRelative } from 'date-fns';

export default function TimeWarp({ text }: { text: string }) {
  return <>{formatRelative(new Date(text), new Date())}</>;
}
