import { auth } from '@/libraries/better-auth/server';
import { headers } from 'next/headers';

export default async function Track() {
  const session = await auth.api.getSession({ headers: await headers() });
  return (
    <main className="grid grid-rows-[auto_auto_1fr] lg:px-10">
    </main>
  );
}
