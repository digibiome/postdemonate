'use client';
import { sites } from '@/components/demo/sites';
import Receipt from '@/components/receipts/mcgyver';
import ReceiptPreview from '@/components/receipts/preview';
import { useParams } from 'next/navigation';
export default function Preview() {
  const { tag } = useParams<{ tag: string }>();
  const site = sites[0];
  return (
    <ReceiptPreview site={site} tag={tag}>
      <Receipt className="font-mono text-white" tag={tag} invert={true} />
    </ReceiptPreview>
  );
}
