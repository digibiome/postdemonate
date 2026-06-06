import ChrisReceipt from '@/components/demo/receipt/site/chris';
export default async function Print({ params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params;
  return <ChrisReceipt tag={tag} />;
}
