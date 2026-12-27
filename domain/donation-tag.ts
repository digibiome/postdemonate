import { displayAmount } from '@/libraries/money';
import { formatTimestamp } from '@/domain/tags';

/** The private code of a tag, between its time and its version. */
const PRIVATE_CODE = /-K[0-9A-HJKMNP-TV-Z]{16}(?=-V\d+$)/;

type DonationTagParts = {
  /** The service, charity, campaign, merchant, site and point, in this order. */
  partners: (string | number)[];
  currency?: string;
  amount: number;
  createdAt: Date;
  timezone?: string;
  version: number;
};

/**
 * Composes a donation's tag. Whoever has the whole tag can follow the donation, so it holds a code
 * that nobody can work out from the rest. `makeCode` gets everything that sets this donation apart,
 * the amount included, and has to return the same code each time: a repeated donation then gets a
 * tag that is already taken.
 */
export function composeDonationTag(
  { partners, currency, amount, createdAt, timezone, version }: DonationTagParts,
  makeCode: (donation: string) => string,
) {
  const compose = (code?: string) =>
    [
      ...partners,
      currency,
      displayAmount(amount),
      formatTimestamp(createdAt, timezone),
      ...(code ? [`K${code}`] : []),
      `V${version}`,
    ].join('-');
  return compose(makeCode(compose()));
}

/** The tag without its private code, for pages that everyone can open. It opens nothing. */
export function publicDonationTag(tag: string) {
  return tag.replace(PRIVATE_CODE, '');
}
