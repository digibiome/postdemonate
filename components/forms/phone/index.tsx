'use client';
import { selectFieldMessage } from '@/actions/form';
import { resolvePhoneCodeOptions, selectPhoneDefaults } from '@/components/forms/phone/form';
import type { ActionState } from '@/domain/types';
import { useTrackingSession } from '@/services/account/session/client';
import Image from 'next/image';
import { useState } from 'react';

export default function PhoneInput({ status }: { status?: ActionState }) {
  const { data: session } = useTrackingSession();
  const defaults = selectPhoneDefaults(session?.user);
  const [code, setCode] = useState(defaults.code);
  const { region, codeList } = resolvePhoneCodeOptions(code);
  const codeStatus = selectFieldMessage(status, 'code');
  const phoneStatus = selectFieldMessage(status, 'phone');

  return (
    <div className="relative grid h-10 w-full appearance-none grid-cols-[auto_minmax(0,1fr)] rounded border border-stone-300 bg-stone-50 tracking-normal focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-current/75">
      <p className="pointer-events-none col-1 row-1 flex items-center gap-x-1.5 py-2 ps-3">
        <Image alt="" width={24} height={16} src={`/assets/flags/${region}.svg`} /> {code}
      </p>
      <select
        className="absolute inset-0 col-[1/2] row-[1/2] text-[size:inherit] opacity-0"
        name="code"
        id="code"
        title="Region code"
        aria-invalid={Boolean(codeStatus) || undefined}
        aria-describedby={codeStatus ? 'code-status' : undefined}
        onChange={(e) => {
          setCode(e.target.value);
        }}
        defaultValue={defaults.code}
      >
        {codeList.map(([symbol, detail]) => (
          <option key={symbol} id={symbol} value={detail.secondary}>
            {detail.primary} {detail.secondary}
          </option>
        ))}
      </select>
      <input
        className="col-2 row-1 min-w-0 bg-transparent pe-3 text-[size:inherit] focus:outline-none"
        type="tel"
        inputMode="numeric"
        pattern="[0-9]{4,14}"
        minLength={4}
        maxLength={14}
        required
        id="phone"
        name="phone"
        title="Phone number"
        defaultValue={defaults.phone}
        aria-invalid={Boolean(phoneStatus) || undefined}
        aria-describedby={phoneStatus ? 'phone-status' : undefined}
      />
      {codeStatus && (
        <p id="code-status" className="col-1 row-2 px-3 pb-2 text-xs text-red-600">
          {codeStatus}
        </p>
      )}
      {phoneStatus && (
        <p id="phone-status" className="col-2 row-2 px-3 pb-2 text-xs text-red-600">
          {phoneStatus}
        </p>
      )}
    </div>
  );
}
