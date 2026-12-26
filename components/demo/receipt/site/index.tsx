import AirMalaysiaReceipt from '@/components/demo/receipt/site/airmalaysia';
import ChrisReceipt from '@/components/demo/receipt/site/chris';
import McGyverReceipt from '@/components/demo/receipt/site/mcgyver';
import MelodiesReceipt from '@/components/demo/receipt/site/melodies';
import BescoReceipt from '@/components/demo/receipt/site/besco';
import { notFound } from 'next/navigation';

export default function SiteReceipt({
  site,
  tag,
  amount,
}: {
  site: string;
  tag: string;
  amount?: number;
}) {
  switch (site) {
    case 'mcgyver':
      if (amount === undefined) return notFound();
      return <McGyverReceipt tag={tag} amount={amount} invert={true} />;
    case 'besco':
      return <BescoReceipt tag={tag} invert={true} />;
    case 'melodies':
      return <MelodiesReceipt tag={tag} invert={true} />;
    case 'airmalaysia':
      return <AirMalaysiaReceipt tag={tag} invert={true} />;
    case 'chris':
      return <ChrisReceipt tag={tag} invert={true} />;
    default:
      return notFound();
  }
}
