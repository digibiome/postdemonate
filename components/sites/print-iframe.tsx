import { type RefObject } from 'react';
import { partners } from '@/components/sites/partners';

export default function PrintIframe({
  site,
  tag,
  number,
  amount,
  className,
  ref,
}: {
  site: number;
  tag: string;
  number: number;
  amount: number;
  className?: string;
  ref: RefObject<HTMLIFrameElement | null>;
}) {
  return (
    <iframe
      ref={ref}
      title="Print page"
      src={`/receipt/${partners[site].hash}?tag=${tag}&number=${number}&amount=${amount}`}
      className={className}
      width="100%"
      height="100%"
    />
  );
}
