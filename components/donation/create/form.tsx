import type { ActionResult } from '@/domain/types';
import type { DonateResponse } from '@/services/collection/donation';
import type { ReactNode } from 'react';

export default function DonationForm(props: {
  partnershipId: number;
  pointId: number;
  isPending: boolean;
  status: ActionResult<DonateResponse> | undefined;
  className?: string;
  children: ReactNode;
  action: (formData: FormData) => void;
}) {
  return (
    <form className={props.className} action={props.action}>
      <input type="hidden" name="partnershipId" value={props.partnershipId} />
      <input type="hidden" name="pointId" value={props.pointId} />
      <input type="hidden" name="currency" value="MYR" />
      <input type="hidden" name="timestamp" value={new Date().toString()} />
      <input
        type="hidden"
        name="timezone"
        value={Intl.DateTimeFormat().resolvedOptions().timeZone}
      />
      {props.children}
      <output>{!props.isPending && props.status?.message}</output>
    </form>
  );
}
