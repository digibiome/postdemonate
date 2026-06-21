import PHONECODESEN from '@/components/forms/phone/codes';
import type { Session } from '@/libraries/better-auth/client';

export function selectPhoneDefaults(user?: Session['user']) {
  const code = user?.phoneCallingCode || '+60';
  const fullPhone = user?.phoneNumber || '';
  const phone = fullPhone.startsWith(code) ? fullPhone.slice(code.length) : fullPhone;

  return { code, phone };
}

export function resolvePhoneCodeOptions(code: string) {
  const codeList = Object.entries(PHONECODESEN);
  const region = codeList.find(([, detail]) => detail.secondary === code)?.[0] || 'MY';

  return { region, codeList };
}
