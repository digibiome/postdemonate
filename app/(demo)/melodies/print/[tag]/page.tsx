import MelodiesReceipt from '@/components/demo/receipt/site/melodies';
export default async function Print({ params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params;
  return <MelodiesReceipt tag={tag} />;
}
