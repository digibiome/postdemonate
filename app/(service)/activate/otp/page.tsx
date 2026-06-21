import PhoneOTPForm from '@/components/activate/otp';

export default async function OTP({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[] }>;
}) {
  const redirectParam = (await searchParams).redirect;
  const redirect = Array.isArray(redirectParam) ? redirectParam[0] : redirectParam;
  return (
    <main>
      <PhoneOTPForm redirect={redirect} />
    </main>
  );
}
