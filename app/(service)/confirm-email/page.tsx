import {
  ConfirmEmailForm,
  EmailConfirmed,
  ExpiredConfirmation,
} from '@/components/activate/confirm';
import ActivationPanel from '@/components/activate/panel';
import Header from '@/components/shared/header';
import { readConfirmationLink } from '@/services/account/confirmation';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token: query } = await searchParams;
  const token = Array.isArray(query) ? query[0] : query;
  const link = token ? await readConfirmationLink(token) : null;

  return (
    <>
      <Header suffix="Demo" />
      <main className="mx-auto grid w-full max-w-4xl grow place-items-center px-4 pb-8">
        <div className="w-full overflow-hidden rounded-2xl shadow-xl">
          <ActivationPanel title="Confirm your email">
            {!token || !link ? (
              <ExpiredConfirmation />
            ) : link.confirmed ? (
              <EmailConfirmed />
            ) : (
              <ConfirmEmailForm token={token} email={link.email} />
            )}
          </ActivationPanel>
        </div>
      </main>
    </>
  );
}
