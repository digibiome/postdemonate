import type { ActionResult } from '@/domain/types';
import type { DonateResponse } from '@/services/collection/types';
import type { ReactNode } from 'react';

export default function DonationForm(props: {
  demoKey: string;
  isPending: boolean;
  status: ActionResult<DonateResponse> | undefined;
  className?: string;
  children: ReactNode;
  action: (formData: FormData) => void;
}) {
  return (
    <form className={props.className} action={props.action}>
      <input type="hidden" name="demoKey" value={props.demoKey} />
      <input type="hidden" name="timestamp" value={new Date().toString()} />
      <input
        type="hidden"
        name="timezone"
        value={Intl.DateTimeFormat().resolvedOptions().timeZone}
      />
      {props.children}
      <output className="text-danger-deep text-center">
        {!props.isPending && props.status?.message}
      </output>
    </form>
  );
}
