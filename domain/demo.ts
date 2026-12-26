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

export function isAllowedDemoAmount(
  journey: Pick<DemoJourneyMetadata, 'amounts'>,
  amount: number,
): boolean {
  return journey.amounts.includes(amount);
}
