export type AccountMode = 'create' | 'signin';

export const accountTitle = (mode: AccountMode) =>
  mode === 'create' ? 'Create account' : 'Sign in';

export function accountPath(redirect?: string, mode: AccountMode = 'create') {
  const params = new URLSearchParams();
  if (mode === 'signin') params.set('mode', mode);
  if (redirect) params.set('redirect', redirect);
  const query = params.toString();
  return query ? `/activate?${query}` : '/activate';
}

type AccountQuery = { redirect?: string | string[]; mode?: string | string[] };

export function parseAccountQuery({ redirect, mode }: AccountQuery) {
  return {
    redirect: Array.isArray(redirect) ? redirect[0] : redirect,
    mode: (mode === 'signin' ? 'signin' : 'create') as AccountMode,
  };
}
