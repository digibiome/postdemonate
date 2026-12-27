import type { Currency } from '@/database/resources/enums';

export type DemoJourneyMetadata = {
  key: string;
  position: number;
  title: string;
  description: string;
  receipt: string;
  currency: Currency;
  /** Offered amounts in minor units. The first is the default. */
  amounts: number[];
};

export class DemoConfigurationError extends Error {
  constructor(
    readonly key: string,
    message: string,
  ) {
    super(message);
    this.name = 'DemoConfigurationError';
  }
}

/** Adds the tax and total to a shop's prices, all in minor units. */
function order<Prices extends Record<string, number>>(prices: Prices) {
  const subtotal = Object.values(prices).reduce((sum, price) => sum + price, 0);
  const sst = Math.round(subtotal * 0.08);
  return { ...prices, sst, total: subtotal + sst };
}

/** What each shop sells before any donation, shown at its checkout and on its receipt. */
export const MCGYVER_ORDER = order({ burgerSet: 1690, mcwhurries: 460 });
export const BESCO_ORDER = order({ loaf: 449, butter: 419, water: 419 });

export function isAllowedDemoAmount(
  journey: Pick<DemoJourneyMetadata, 'amounts'>,
  amount: number,
): boolean {
  return journey.amounts.includes(amount);
}
