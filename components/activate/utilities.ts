export type ActivationContext = {
  redirect?: string;
  followTag?: string;
};

export function activationPath(path: '/activate' | '/activate/otp', context: ActivationContext) {
  const params = new URLSearchParams();
  if (context.redirect) params.set('redirect', context.redirect);
  if (context.followTag) params.set('followTag', context.followTag);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export function finalRedirectPath(redirect: string, followed = false) {
  const path = decodeURIComponent(redirect);
  const destination = path.length === 0 ? '/' : path.startsWith('/') ? path : `/${path}`;
  if (!followed) return destination;

  const url = new URL(destination, 'https://postdonate.local');
  url.searchParams.set('details', 'true');
  url.searchParams.set('followed', 'true');
  return `${url.pathname}${url.search}${url.hash}`;
}
