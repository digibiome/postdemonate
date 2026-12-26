import ActivationModal from '@/components/activate/modal';
import { parseAccountQuery } from '@/components/activate/utilities';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[]; mode?: string | string[] }>;
}) {
  return <ActivationModal {...parseAccountQuery(await searchParams)} />;
}
