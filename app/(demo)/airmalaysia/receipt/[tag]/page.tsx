'use client';
import ReceiptPreview from '@/components/demo/receipt';
import { sites } from '@/components/demo';
import { useParams } from 'next/navigation';
export default function Preview() {
  const { tag } = useParams<{ site: string; tag: string }>();
  return <ReceiptPreview site={sites[3]} tag={tag} />;
}
