import BescoReceipt from '@/components/demo/receipt/site/besco';
export default async function Print({ params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params;
  return <BescoReceipt tag={tag} />;
}
