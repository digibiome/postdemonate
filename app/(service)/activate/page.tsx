import PhoneActivationForm from '@/components/activate';
import ActivationPanel from '@/components/activate/panel';
import Header from '@/components/shared/header';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[]; followTag?: string | string[] }>;
}) {
  const query = await searchParams;
  const redirectParam = query.redirect;
  const redirect = Array.isArray(redirectParam) ? redirectParam[0] : redirectParam;
  const followParam = query.followTag;
  const followTag = Array.isArray(followParam) ? followParam[0] : followParam;

  return (
    <>
      <Header suffix="Demo" />
      <main className="mx-auto grid w-full max-w-4xl grow place-items-center px-4 pb-8">
        <div className="w-full overflow-hidden rounded-2xl shadow-xl">
          <ActivationPanel step="activate">
            <PhoneActivationForm redirect={redirect} followTag={followTag} />
          </ActivationPanel>
        </div>
      </main>
    </>
  );
}
