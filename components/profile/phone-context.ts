import { PhoneChangeContextSchema } from '@/actions/account/schema';

export function parsePhoneChangeContext(query: {
  code?: string | string[];
  phone?: string | string[];
}) {
  const data = new FormData();
  data.set('code', Array.isArray(query.code) ? (query.code[0] ?? '') : (query.code ?? ''));
  data.set('phone', Array.isArray(query.phone) ? (query.phone[0] ?? '') : (query.phone ?? ''));
  const parsed = PhoneChangeContextSchema.safeParse(data);
  return parsed.success ? parsed.data : undefined;
}
