import type {
  getDelayedRemittanceNotifiables,
  getPendingSettlementNotifiables,
  getRemittanceNotifiables,
  getSettlementNotifiables,
} from '@/repositories/notifiables';

export interface Notifiable {
  id: number;
  user: {
    phoneNumber: string | null;
  };
  donation: {
    tag: string;
    amount: number;
    partnership: {
      merchant?: {
        name: string | null;
      };
      campaign: {
        charity: {
          name: string | null;
        };
      };
    };
  };
}
export interface TemplateDetails {
  tag: string;
  amount: number;
  charity: string;
  partner?: string;
}
export type RemittanceNotifiables = Awaited<ReturnType<typeof getRemittanceNotifiables>>;
export type RemittanceNotifiable = RemittanceNotifiables[number];

export type DelayedRemittanceNotifiables = Awaited<
  ReturnType<typeof getDelayedRemittanceNotifiables>
>;
export type DelayedRemittanceNotifiable = DelayedRemittanceNotifiables[number];

export type SettlementNotifiables = Awaited<ReturnType<typeof getSettlementNotifiables>>;
export type SettlementNotifiable = SettlementNotifiables[number];

export type PendingSettlementNotifiables = Awaited<
  ReturnType<typeof getPendingSettlementNotifiables>
>;
export type PendingSettlementNotifiable = PendingSettlementNotifiables[number];
