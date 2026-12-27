import AccountPanel from '@/components/activate/account';
import Header from '@/components/shared/header';

export default function Page() {
  return (
    <>
      <Header suffix="Demo" />
      <main className="mx-auto grid w-full max-w-4xl grow place-items-center px-4 pb-8">
        <div className="w-full overflow-hidden rounded-2xl shadow-xl">
          <AccountPanel />
        </div>
      </main>
    </>
  );
}
