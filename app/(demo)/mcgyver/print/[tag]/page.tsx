import McGyverReceipt from '@/components/demo/receipt/site/mcgyver';
export default async function Print({
  params,
}: {
  params: Promise<{ site: string; tag: string }>;
}) {
  const { tag } = await params;
  return <McGyverReceipt tag={tag} />;
}
