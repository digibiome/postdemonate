import Receipt from '@/components/receipts/mcgyver';
export default async function Print({ params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params;
  return <Receipt tag={tag} />;
}
