import DeleteAccount from '@/components/profile/delete-account';
import { ensureSession } from '@/services/account/session/server';
import { redirect } from 'next/navigation';

export default async function DeleteAccountPage() {
  const { user } = await ensureSession();
  if (user.isAnonymous) redirect('/activate?redirect=/profile');
  return (
    <main>
      <h1>Delete account</h1>
      <DeleteAccount />
    </main>
  );
}
