export function displayName(value: string | null, fallback: string) {
  return value?.trim() || fallback;
}
