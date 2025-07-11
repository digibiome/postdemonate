import { Donation } from '@/services/donation';
import TimeText from './time-text';
import DateText from './date-text';
import Link from 'next/link';
import Forward from '../graphics/forward';
import { DonationStatus } from '@prisma/client';

export default function DonationStatusTimeline({
  className,
  donation,
}: {
  className?: string;
  donation: Donation;
}) {
  return (
    <ol className={className}>
      <AcknowledgementTimeline donation={donation} />
      <RemittanceAdviceTimeline donation={donation} />
      <RemittanceSupplementaryTimeline donation={donation} />
      <RemittanceReceiptTimeline donation={donation} />
      <SettlementAdviceTimeline donation={donation} />
      <SettlementReceiptTimeline donation={donation} />
    </ol>
  );
}
function AcknowledgementTimeline({ donation }: { donation: Donation }) {
  return (
    <StatusList>
      <StatusTime date={donation.timestamp} />
      <StatusPara>
        {donation.partnership.merchant.name} has confirmed the donation transaction
      </StatusPara>
      <ReportLink href={`/ack/${donation.acknowledgement.tag}?tag=${donation.tag}`}>
        Acknowledgement Report
      </ReportLink>
    </StatusList>
  );
}
function RemittanceAdviceTimeline({ donation }: { donation: Donation }) {
  if (
    donation.status === DonationStatus.ACKNOWLEDGED ||
    donation.acknowledgement.remittance === null
  )
    return null;
  return (
    <StatusList>
      <StatusTime date={donation.acknowledgement.remittance.createdAt} />
      <StatusPara>
        A remittance advice has been issued to {donation.partnership.merchant.name}
      </StatusPara>
      <ReportLink
        href={`/rem/${donation.acknowledgement.remittance.tag}?tag=${donation.acknowledgement.tag}`}
      >
        Remittance Advice
      </ReportLink>
    </StatusList>
  );
}
function RemittanceSupplementaryTimeline({ donation }: { donation: Donation }) {
  if (donation.acknowledgement.remittance?.remittanceSupplementaries[0] === null) return null;
  return (
    donation.acknowledgement.remittance && (
      <StatusList>
        <StatusTime
          date={donation.acknowledgement.remittance.remittanceSupplementaries[0].createdAt}
        />
        <StatusPara>
          {donation.partnership.merchant.name} delayed the donation remittance. A reminder has been
          sent
        </StatusPara>
        <ReportLink
          href={`/supp/${donation.acknowledgement.remittance.remittanceSupplementaries[0].tag}`}
        >
          Remittance Supplementary
        </ReportLink>
      </StatusList>
    )
  );
}
function RemittanceReceiptTimeline({ donation }: { donation: Donation }) {
  function pending() {
    switch (donation.status) {
      case DonationStatus.ACKNOWLEDGED:
      case DonationStatus.ISSUED:
      case DonationStatus.DELAYED:
        return true;
      default:
        return false;
    }
  }
  return pending() || donation.acknowledgement.remittance === null ? (
    <StatusList>
      <StatusPara>
        {donation.partnership.merchant.name} should remit the donation to the Trustees by{' '}
        <StatusTime className="" date={donation.dueRemit} />
      </StatusPara>
    </StatusList>
  ) : (
    <StatusList>
      <StatusTime date={donation.acknowledgement.remittance.remittanceRecords[0].timestamp} />
      <StatusPara>
        DonAid has verified that the Trustees have received the donation remittance from{' '}
        {donation.partnership.merchant.name}
      </StatusPara>
      <ReportLink href={`/rec/${donation.acknowledgement.remittance.remittanceRecords[0].tag}`}>
        Remittance Receipt
      </ReportLink>
    </StatusList>
  );
}
function SettlementAdviceTimeline({ donation }: { donation: Donation }) {
  function pending() {
    switch (donation.status) {
      case DonationStatus.ACKNOWLEDGED:
      case DonationStatus.ISSUED:
      case DonationStatus.DELAYED:
      case DonationStatus.REMITTED:
        return true;
      default:
        return false;
    }
  }
  if (donation.settlementSchedule === null) return null;
  return pending() ? null : (
    <StatusList>
      <StatusTime date={donation.settlementSchedule.createdAt} />
      <StatusPara>
        A settlement advice has been scheduled for donation release to{' '}
        {donation.partnership.campaign.charity.name}
      </StatusPara>
      <ReportLink href={`/sch/${donation.settlementSchedule.tag}`}>Settlement Advice</ReportLink>
    </StatusList>
  );
}
function SettlementReceiptTimeline({ donation }: { donation: Donation }) {
  function pending() {
    switch (donation.status) {
      case DonationStatus.RELEASED:
        return false;
      default:
        return true;
    }
  }
  return pending() || donation.settlementSchedule === null ? (
    <StatusList>
      <StatusPara>
        The donation will be released to {donation.partnership.campaign.charity.name} by{' '}
        <StatusTime className="" date={donation.dueRelease} />
      </StatusPara>
    </StatusList>
  ) : (
    <StatusList>
      <StatusTime date={donation.settlementSchedule.settlementRecords[0].timestamp} />
      <StatusPara>
        DonAid has verified that the Trustees have released the donation to{' '}
        {donation.partnership.campaign.charity.name}
      </StatusPara>
      <ReportLink href={`/stl/${donation.settlementSchedule.settlementRecords[0].tag}`}>
        Settlement Receipt
      </ReportLink>
    </StatusList>
  );
}
function StatusTime({ date, className = 'py-2' }: { date: Date; className?: string }) {
  return (
    <time className={className}>
      <DateText className="font-medium" date={date} />{' '}
      <TimeText className="text-current/70" date={date} />
    </time>
  );
}
function StatusList({
  className = 'grid px-4 py-2 text-stone-600',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <li className={className}>{children}</li>;
}
function StatusPara({
  className = 'text-sm',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <p className={className}>{children}</p>;
}
function ReportLink({
  href,
  className = 'text-sm text-stone-500 hover:text-stone-700 hover:underline',
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link className={className} href={href}>
      {children}
      <Forward className="inline-block size-[0.65em] align-middle" />
    </Link>
  );
}
