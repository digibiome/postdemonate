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

const MCGYVER_BURGER_SET = 1690;
const MCGYVER_MCWHURRIES = 460;
const MCGYVER_SUBTOTAL = MCGYVER_BURGER_SET + MCGYVER_MCWHURRIES;
const MCGYVER_SST = Math.round(MCGYVER_SUBTOTAL * 0.08);

/** The McGyver order before any donation, in minor units, shown at checkout and on the receipt. */
export const MCGYVER_ORDER = {
  burgerSet: MCGYVER_BURGER_SET,
  mcwhurries: MCGYVER_MCWHURRIES,
  sst: MCGYVER_SST,
  total: MCGYVER_SUBTOTAL + MCGYVER_SST,
} as const;

export function isAllowedDemoAmount(
  journey: Pick<DemoJourneyMetadata, 'amounts'>,
  amount: number,
): boolean {
  return journey.amounts.includes(amount);
}
