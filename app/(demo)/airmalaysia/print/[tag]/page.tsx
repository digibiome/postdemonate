import AirMalaysiaReceipt from '@/components/demo/receipt/site/airmalaysia';
export default async function Print({ params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params;
  return <AirMalaysiaReceipt tag={tag} />;
}
