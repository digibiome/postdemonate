import ActivationModal from '@/components/activate/modal';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[]; followTag?: string | string[] }>;
}) {
  const query = await searchParams;
  return (
    <ActivationModal
      step="activate"
      redirect={Array.isArray(query.redirect) ? query.redirect[0] : query.redirect}
      followTag={Array.isArray(query.followTag) ? query.followTag[0] : query.followTag}
    />
  );
}
