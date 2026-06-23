import { sliceStem } from '@/domain/tags';

export default function ReportTag({ tag }: { tag: string }) {
  const [stem, suffix] = sliceStem(tag);
  return (
    <>
      <span className="font-semibold">{stem}</span>
      {suffix}
    </>
  );
}
