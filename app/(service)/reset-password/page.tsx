import ActivationPanel from '@/components/activate/panel';
import { ExpiredLink, NewPasswordForm, RequestResetForm } from '@/components/activate/reset';
import Header from '@/components/shared/header';
import { isResetTokenValid } from '@/services/account/password-reset';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token: query } = await searchParams;
  const token = Array.isArray(query) ? query[0] : query;

  return (
    <>
      <Header suffix="Demo" />
      <main className="mx-auto grid w-full max-w-4xl grow place-items-center px-4 pb-8">
        <div className="w-full overflow-hidden rounded-2xl shadow-xl">
          <ActivationPanel title={token ? 'Choose a new password' : 'Reset your password'}>
            {!token ? (
              <RequestResetForm />
            ) : (await isResetTokenValid(token)) ? (
              <NewPasswordForm token={token} />
            ) : (
              <ExpiredLink />
            )}
          </ActivationPanel>
        </div>
      </main>
    </>
  );
}
