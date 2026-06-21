import PhoneActivationForm from '@/components/activate';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[] }>;
}) {
  const redirectParam = (await searchParams).redirect;
  const redirect = Array.isArray(redirectParam) ? redirectParam[0] : redirectParam;

  return (
    <main>
      <PhoneActivationForm redirect={redirect} />
    </main>
  );
}
