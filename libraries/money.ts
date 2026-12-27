export function displayAmount(cents: number): number {
  return cents / 100;
}

/** The amount alone, such as 13.90, for a list that names its currency elsewhere. */
export function withDecimals(cents: number) {
  return displayAmount(cents).toFixed(2);
}

export function withCurrency(
  cents: number,
  [locale, currency]: [locale: string, currency: string] = ['en-MY', 'MYR'],
) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(
    displayAmount(cents),
  );
}
