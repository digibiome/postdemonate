import { splitStringStem } from '@/libraries/utilities';

export default function ReportTag({ tag }: { tag: string }) {
  const [stem, suffix] = splitStringStem(tag);
  return (
    <>
      <span className="font-semibold">{stem}</span>
      {suffix}
    </>
  );
}
