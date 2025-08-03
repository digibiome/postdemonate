import { Donation } from '@/services/donation';
import Timeline from './timeline';
import { getDate } from '@/libraries/utilities';
import { DonationStatus } from '@prisma/client';

export default function RemittanceList({
  className,
  donation,
  current,
}: {
  className?: string;
  donation: Donation;
  current: number;
}) {
  switch (donation.status) {
    case DonationStatus.ACKNOWLEDGED:
    case DonationStatus.ISSUED:
      return (
        <li className={className}>
          <Timeline
            stage={2}
            current={current}
            details={{
              datestamp: getDate(donation.dueRemit),
              title: 'Expecting remittance',
              description: `Expecting remittance to the Trustees`,
            }}
            primaryLink={
              donation.acknowledgement.remittance
                ? {
                    href: `/rem/${donation.acknowledgement.remittance.tag}?tag=${donation.acknowledgement.tag}`,
                    text: 'Remittance Advice',
                  }
                : undefined
            }
          />
        </li>
      );
    case DonationStatus.DELAYED:
      return (
        <li className={className}>
          <Timeline
            stage={2}
            current={current}
            details={{
              datestamp: getDate(donation.dueRemit),
              title: 'Remittance delayed',
              description: `Expected remittance to the Trustees`,
            }}
            primaryLink={{
              href: `/rem/${donation.acknowledgement.remittance?.tag}?tag=${donation.acknowledgement.tag}`,
              text: 'Remittance Advice',
            }}
            secondaryLink={{
              href: `/rmd/${donation.acknowledgement.remittance?.remittanceSupplementaries?.[0]?.tag}?tag=${donation.acknowledgement.tag}`,
              text: 'Remittance Reminder',
            }}
          />
        </li>
      );
    default:
      return (
        <li className={className}>
          <Timeline
            stage={2}
            current={current}
            details={{
              datestamp: getDate(donation.acknowledgement.remittance?.createdAt || new Date()),
              title: 'Remittance received',
              description: `Received into the Trustee account`,
            }}
            primaryLink={{
              href: `/rem/${donation.acknowledgement.remittance?.tag}?tag=${donation.acknowledgement.tag}`,
              text: 'Remittance Advice',
            }}
            secondaryLink={{
              href: `/rrc/${donation.acknowledgement.remittance?.remittanceRecords?.[0]?.tag}`,
              text: 'Remittance Record',
            }}
            tertiaryLink={
              donation.acknowledgement.remittance?.remittanceSupplementaries[0]?.tag
                ? {
                    href: `/rmd/${donation.acknowledgement.remittance.remittanceSupplementaries[0].tag}?tag=${donation.acknowledgement.tag}`,
                    text: 'Remittance Reminder',
                  }
                : undefined
            }
          />
        </li>
      );
  }
}
