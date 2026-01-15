import type { VerifiedDonationForTracking } from '@/domain/types';
import { safelyNotify } from '@/domain/utilities';
import { message } from '@/libraries/whatsapp/client';
import {
  buildFollowingMessage,
  buildRemittanceMessage,
  buildDelayedRemittanceMessage,
  buildDeliveryMessage,
  buildPendingSettlementMessage,
} from '@/services/notification/messaging/messages';
import type {
  DelayedRemittanceNotifiables,
  PendingSettlementNotifiables,
  RemittanceNotifiables,
  SettlementNotifiables,
} from '@/services/tracking/types';

export async function sendFollowingNotification(
  phoneNumber: string | null,
  donation: VerifiedDonationForTracking,
) {
  await safelyNotify(() => message(phoneNumber, buildFollowingMessage(donation)), {
    operation: 'Notify following',
    timestamp: new Date(),
    donationTag: donation.details.tag,
  });
}
export async function sendRemittanceNotifications(remittanceNotifiables: RemittanceNotifiables) {
  await Promise.all(
    remittanceNotifiables.map(({ id, donation, user }) =>
      safelyNotify(() => message(user.phoneNumber, buildRemittanceMessage(donation)), {
        operation: 'Notify remittance',
        trackingId: id,
        donationTag: donation.tag,
      }),
    ),
  );
}
export async function sendDelayedRemittanceNotifications(
  delayedRemittanceNotifiables: DelayedRemittanceNotifiables,
) {
  await Promise.all(
    delayedRemittanceNotifiables.map(({ id, donation, user }) =>
      safelyNotify(() => message(user.phoneNumber, buildDelayedRemittanceMessage(donation)), {
        operation: 'Notify delayed remittance',
        trackingId: id,
        donationTag: donation.tag,
      }),
    ),
  );
}
export async function sendSettlementNotifications(settlementNotifiables: SettlementNotifiables) {
  await Promise.all(
    settlementNotifiables.map(({ id, donation, user }) =>
      safelyNotify(() => message(user.phoneNumber, buildDeliveryMessage(donation)), {
        operation: 'Notify settlement',
        trackingId: id,
        donationTag: donation.tag,
      }),
    ),
  );
}
export async function sendPendingSettlementNotifications(
  pendingSettlementNotifiables: PendingSettlementNotifiables,
) {
  await Promise.all(
    pendingSettlementNotifiables.map(({ id, donation, user }) =>
      safelyNotify(() => message(user.phoneNumber, buildPendingSettlementMessage(donation)), {
        operation: 'Notify pending settlement',
        trackingId: id,
        donationTag: donation.tag,
      }),
    ),
  );
}
