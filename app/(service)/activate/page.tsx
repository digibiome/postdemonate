import AccountForm from '@/components/activate';
import ActivationPanel from '@/components/activate/panel';
import { accountTitle, parseAccountQuery } from '@/components/activate/utilities';
import Header from '@/components/shared/header';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[]; mode?: string | string[] }>;
}) {
  const { mode, redirect } = parseAccountQuery(await searchParams);

  return (
    <>
      <Header suffix="Demo" />
      <main className="mx-auto grid w-full max-w-4xl grow place-items-center px-4 pb-8">
        <div className="w-full overflow-hidden rounded-2xl shadow-xl">
          <ActivationPanel title={accountTitle(mode)}>
            <AccountForm key={mode} mode={mode} redirect={redirect} />
          </ActivationPanel>
        </div>
      </main>
    </>
  );
}
