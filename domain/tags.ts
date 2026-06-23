export function formatTimestamp(date: Date, timezone = 'Asia/Kuala_Lumpur'): string {
  const parts: Record<string, string> = new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: 'numeric',
    second: 'numeric',
    fractionalSecondDigits: 3,
    hour12: false,
    timeZone: timezone,
  })
    .formatToParts(date)
    .reduce((accumulator: Record<string, string>, part) => {
      accumulator[part.type] = part.value;
      return accumulator;
    }, {});

  return `${parts.year}${parts.month}${parts.day}-${parts.hour}:${parts.minute}:${parts.second}.${parts.fractionalSecond}`;
}

export function ID(id: number, maxLength = 4) {
  return `ID${id.toString().padStart(maxLength, '0')}`;
}

export function stableID(value: string, length = 12) {
  const modulus = 10 ** length;
  let hash = 0;
  for (const character of value) {
    hash = (hash * 131 + (character.codePointAt(0) ?? 0)) % modulus;
  }
  return hash.toString().padStart(length, '0');
}

export function sliceStem(value: string) {
  const index = value.indexOf('-');
  if (index === -1) return [value, ''];
  return [value.slice(0, index), value.slice(index)];
}
