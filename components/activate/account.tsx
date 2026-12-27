'use client';
import AccountForm from '@/components/activate';
import { useAccountQuery } from '@/components/activate/hooks';
import ActivationPanel from '@/components/activate/panel';
import { accountTitle } from '@/components/activate/utilities';

/** The account form with its title, in the mode that the address asks for. */
export default function AccountPanel() {
  const { mode, redirect } = useAccountQuery();
  return (
    <ActivationPanel title={accountTitle(mode)}>
      <AccountForm key={mode} mode={mode} redirect={redirect} />
    </ActivationPanel>
  );
}
