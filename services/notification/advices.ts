import { TrackingStatus } from '@/database/resources/enums';
import {
  getDelayedRemittanceNotifiables,
  getPendingSettlementNotifiables,
  getRemittanceNotifiables,
  getSettlementNotifiables,
} from '@/repositories/notifiables';
import {
  sendDelayedRemittanceNotifications,
  sendPendingSettlementNotifications,
  sendRemittanceNotifications,
  sendSettlementNotifications,
} from '@/services/notification/messaging';
import { updateTrackingStatus } from '@/repositories/tracking';

export async function notifyCompleteRemittances() {
  const remittanceNotifiables = await getRemittanceNotifiables();
  await sendRemittanceNotifications(remittanceNotifiables);
  await updateTrackingStatus(
    remittanceNotifiables.map(({ id }) => id),
    TrackingStatus.REMITTED,
  );
}
export async function notifyDelayedRemittances() {
  const delayedRemittanceNotifiables = await getDelayedRemittanceNotifiables();
  await sendDelayedRemittanceNotifications(delayedRemittanceNotifiables);
  await updateTrackingStatus(
    delayedRemittanceNotifiables.map(({ id }) => id),
    TrackingStatus.DELAYED,
  );
}
export async function notifyCompleteSettlements() {
  const settlementNotifiables = await getSettlementNotifiables();
  await sendSettlementNotifications(settlementNotifiables);
  await updateTrackingStatus(
    settlementNotifiables.map(({ id }) => id),
    TrackingStatus.RELEASED,
  );
}
export async function notifyPendingSettlements() {
  const pendingSettlementNotifiables = await getPendingSettlementNotifiables();
  await sendPendingSettlementNotifications(pendingSettlementNotifiables);
  await updateTrackingStatus(
    pendingSettlementNotifiables.map(({ id }) => id),
    TrackingStatus.PENDING,
  );
}
