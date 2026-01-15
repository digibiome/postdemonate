import {
  notifyCompleteRemittances,
  notifyDelayedRemittances,
  notifyCompleteSettlements,
  notifyPendingSettlements,
} from '@/services/notification/advices';

export async function notify() {
  await Promise.allSettled([
    notifyCompleteRemittances(),
    notifyDelayedRemittances(),
    notifyCompleteSettlements(),
    notifyPendingSettlements(),
  ]);
}
