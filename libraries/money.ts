export function displayAmount(cents: number): number {
  return cents / 100;
}

export function withCurrency(
  cents: number,
  [locale, currency]: [locale: string, currency: string] = ['en-MY', 'MYR'],
) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(
    displayAmount(cents),
  );
}
