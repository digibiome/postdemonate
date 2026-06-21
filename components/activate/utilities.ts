export function activationPath(path: '/activate' | '/activate/otp', redirect: string) {
  if (redirect.length === 0) return path;
  const params = new URLSearchParams({ redirect });
  return `${path}?${params.toString()}`;
}
export function finalRedirectPath(redirect: string) {
  const path = decodeURIComponent(redirect);
  if (path.length === 0) return '/';
  return path.startsWith('/') ? path : `/${path}`;
}
