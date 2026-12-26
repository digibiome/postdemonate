import {
  AcknowledgementCloseReason,
  AcknowledgementOpenReason,
  Currency,
  DonationSource,
  RemittanceCloseReason,
  RemittanceOpenReason,
} from '@/database/resources/enums';
import { getAllPartnershipsToSchedule } from '@/repositories/acknowledgement';

interface Closeable {
  tag: string;
  createdAt: Date;
  closedBy: Date;
}
export interface OpenRemittanceDetails extends Closeable {
  merchantId: number;
  dueBy: Date;
  scheduledJobId?: string;
}
export interface OpenRemittanceDTO extends OpenRemittanceDetails {
  openReason?: RemittanceOpenReason;
  scheduledJobId?: string;
}
export interface OpenAcknowledgementDetails extends Closeable {
  generationTargetCount: number | null;
  partnershipId: number;
  remittanceTag: string;
  scheduledJobId?: string;
}
export interface OpenAcknowledgementDTO extends OpenAcknowledgementDetails {
  openReason?: AcknowledgementOpenReason;
  scheduledJobId?: string;
}
export interface ServiceTagging {
  serviceTag?: string;
  tagVersion?: number;
}
export interface ScheduledRemittanceDTO extends ServiceTagging {
  merchantId: number;
  scheduled?: boolean;
  timestamp?: Date;
  scheduledJobId?: string;
}

export interface EnsureOpenAcknowledgementDTO extends ServiceTagging {
  partnershipId: number;
  scheduled?: boolean;
  timestamp?: Date;
  scheduledJobId?: string;
}
export interface RecordDonationDTO {
  tag: string;
  partnershipId: number;
  pointId: number;
  acknowledgementTag: string;
  currency?: Currency;
  amount: number;
  createdAt: Date;
  dueRemit: Date;
  dueRelease: Date;
  source?: DonationSource;
}
export interface DonationRequestDTO {
  partnershipId: number;
  pointId: number;
  currency?: Currency;
  amount: number;
  timezone?: string;
  timestamp?: Date;
}
export type PartnershipToSchedule = Awaited<
  ReturnType<typeof getAllPartnershipsToSchedule>
>[number];
export const acknowledgementCloseReason = new Map<
  RemittanceCloseReason,
  AcknowledgementCloseReason
>([
  [RemittanceCloseReason.SCHEDULED_ROTATION, AcknowledgementCloseReason.SCHEDULED_ROTATION],
  [RemittanceCloseReason.SYSTEM_RECOVERY, AcknowledgementCloseReason.SYSTEM_RECOVERY],
  [RemittanceCloseReason.MANUAL_INTERVENTION, AcknowledgementCloseReason.MANUAL_INTERVENTION],
  [RemittanceCloseReason.SUPERSEDED, AcknowledgementCloseReason.SUPERSEDED],
]);
