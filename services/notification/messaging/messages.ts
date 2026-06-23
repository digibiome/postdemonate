import { CharityErrorCode } from '@/domain/errors/charity';
import { MerchantErrorCode } from '@/domain/errors/merchant';
import type { VerifiedDonationForTracking } from '@/domain/types';
import { required } from '@/domain/utilities';
import { withCurrency } from '@/libraries/money';
import { getDateTimeLocale } from '@/libraries/temporal';
import type { WhatsappMessageTemplateInput } from '@/libraries/whatsapp/types';
import {
  DelayedRemittanceNotifiable,
  PendingSettlementNotifiable,
  RemittanceNotifiable,
  SettlementNotifiable,
} from '@/services/tracking/types';

export function buildFollowingMessage({
  details,
  names,
}: VerifiedDonationForTracking): WhatsappMessageTemplateInput {
  return {
    name: 'following',
    components: [
      {
        type: 'body',
        parameters: [
          {
            type: 'text',
            parameter_name: 'amount',
            text: `${details.amount}`,
          },
          {
            type: 'text',
            parameter_name: 'charity',
            text: required(names.charity, CharityErrorCode.CHARITY_NAME_MISSING),
          },
          {
            type: 'text',
            parameter_name: 'timestamp',
            text: getDateTimeLocale(details.createdAt),
          },
          {
            type: 'text',
            parameter_name: 'site',
            text: required(names.site, MerchantErrorCode.MERCHANT_SITE_NAME_MISSING),
          },
        ],
      },
      {
        type: 'button',
        sub_type: 'URL',
        index: 0,
        parameters: [{ type: 'text', text: `${details.tag}` }],
      },
    ],
  };
}
export function buildRemittanceMessage(
  donation: RemittanceNotifiable['donation'],
): WhatsappMessageTemplateInput {
  return {
    name: 'remitted',
    components: [
      {
        type: 'body',
        parameters: [
          {
            type: 'text',
            parameter_name: 'partner',
            text: required(
              donation.partnership.merchant.name,
              MerchantErrorCode.MERCHANT_NAME_MISSING,
            ),
          },
          {
            type: 'text',
            parameter_name: 'amount',
            text: withCurrency(donation.amount),
          },
          {
            type: 'text',
            parameter_name: 'charity',
            text: required(
              donation.partnership.campaign.charity.name,
              CharityErrorCode.CHARITY_NAME_MISSING,
            ),
          },
        ],
      },
      {
        type: 'button',
        sub_type: 'URL',
        index: 0,
        parameters: [
          {
            type: 'text',
            text: donation.tag,
          },
        ],
      },
    ],
  };
}
export function buildDeliveryMessage(
  donation: SettlementNotifiable['donation'],
): WhatsappMessageTemplateInput {
  return {
    name: 'delivery',
    components: [
      {
        type: 'body',
        parameters: [
          {
            type: 'text',
            parameter_name: 'amount',
            text: withCurrency(donation.amount),
          },
          {
            type: 'text',
            parameter_name: 'charity',
            text: required(
              donation.partnership.campaign.charity.name,
              CharityErrorCode.CHARITY_NAME_MISSING,
            ),
          },
        ],
      },
      {
        type: 'button',
        sub_type: 'URL',
        index: 0,
        parameters: [
          {
            type: 'text',
            text: donation.tag,
          },
        ],
      },
    ],
  };
}
export function buildDelayedRemittanceMessage(
  donation: DelayedRemittanceNotifiable['donation'],
): WhatsappMessageTemplateInput {
  return {
    name: 'rem_delayed',
    components: [
      {
        type: 'body',
        parameters: [
          {
            type: 'text',
            parameter_name: 'amount',
            text: withCurrency(donation.amount),
          },
          {
            type: 'text',
            parameter_name: 'charity',
            text: required(
              donation.partnership.campaign.charity.name,
              CharityErrorCode.CHARITY_NAME_MISSING,
            ),
          },
        ],
      },
      {
        type: 'button',
        sub_type: 'URL',
        index: 0,
        parameters: [
          {
            type: 'text',
            text: donation.tag,
          },
        ],
      },
    ],
  };
}
export function buildPendingSettlementMessage(
  donation: PendingSettlementNotifiable['donation'],
): WhatsappMessageTemplateInput {
  return {
    name: 'pay_pending',
    components: [
      {
        type: 'body',
        parameters: [
          {
            type: 'text',
            parameter_name: 'amount',
            text: withCurrency(donation.amount),
          },
          {
            type: 'text',
            parameter_name: 'charity',
            text: required(
              donation.partnership.campaign.charity.name,
              CharityErrorCode.CHARITY_NAME_MISSING,
            ),
          },
        ],
      },
      {
        type: 'button',
        sub_type: 'URL',
        index: 0,
        parameters: [
          {
            type: 'text',
            text: donation.tag,
          },
        ],
      },
    ],
  };
}
