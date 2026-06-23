import type { Currency } from '@/database/resources/enums';

export type DemoJourneyMetadata = {
  key: string;
  position: number;
  title: string;
  description: string;
  receipt: string;
  currency: Currency;
  defaultAmount: number;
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
