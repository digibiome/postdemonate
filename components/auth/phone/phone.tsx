'use client';
import PHONECODESEN from '@/components/auth/phone/codes';
import Image from 'next/image';
import { useState } from 'react';

export default function PhoneInput(params: {
  code?: string | undefined;
  phone?: string | undefined;
}) {
  const codeList = Object.entries(PHONECODESEN);
  const [code, setCode] = useState(params.code || '+60');
  const [region, setRegion] = useState(
    codeList.find(([symbol, detail]) => detail.secondary === code)?.[0] || 'MY',
  );
  return (
    <fieldset className="relative inline-grid appearance-none grid-cols-[auto_minmax(0,1fr)] rounded border border-black focus-within:outline-2 focus-within:-outline-offset-4 focus-within:outline-current/75">
      <p className="pointer-events-none col-1 row-1 flex items-center gap-x-2 py-2 ps-3">
        <Image alt="" width={24} height={16} src={`/assets/flags/${region}.svg`} /> {code}
      </p>
      <select
        className="absolute inset-0 col-[1/2] row-[1/2] text-[size:inherit] opacity-0"
        name="code"
        id="code"
        title="Region code"
        onChange={(e) => {
          setRegion(e.target.selectedOptions[0].id);
          setCode(e.target.value);
        }}
        defaultValue={code}
      >
        {codeList.map(([symbol, detail]) => (
          <option key={symbol} id={symbol} value={detail.secondary}>
            {detail.primary} {detail.secondary}
          </option>
        ))}
      </select>
      <input
        className="col-2 row-1 text-[size:inherit] focus:outline-none"
        type="tel"
        id="phone"
        name="phone"
        defaultValue={params?.phone || ''}
        title="Phone number"
      />
    </fieldset>
  );
}
