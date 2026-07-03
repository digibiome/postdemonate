export function displayName(value: string | null, fallback: string) {
  return value?.trim() || fallback;
}

export function reportLink(path: string, report: string, donationTag: string) {
  return `${path}/${encodeURIComponent(report)}?tag=${encodeURIComponent(donationTag)}`;
}
