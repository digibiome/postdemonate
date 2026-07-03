import { DonationStatus } from '@/database/resources/enums';
import type { TrackingDonation } from '@/services/tracking/donation';
import { buildDonationTrackingView } from '@/components/donation';
import { describe, expect, it } from 'vitest';

function donation(
  status: DonationStatus,
  options: { delayed?: boolean; reconciled?: boolean; settlement?: boolean } = {},
) {
  const remittance = {
    tag: 'REM-ONE',
    createdAt: new Date('2027-01-02T00:00:00Z'),
    issuedAt: new Date('2027-01-02T00:00:00Z'),
    dueBy: new Date('2027-01-03T00:00:00Z'),
    receivedAt:
      status === DonationStatus.ACKNOWLEDGED ||
      status === DonationStatus.ISSUED ||
      status === DonationStatus.DELAYED
        ? null
        : new Date('2027-01-03T00:00:00Z'),
    creditReconciliations: options.reconciled
      ? [{ reconciliation: { tag: 'REC-ONE', createdAt: new Date('2027-01-03T00:00:00Z') } }]
      : [],
    remittanceSupplementaries: options.delayed
      ? [
          { tag: 'RMD-OLD', createdAt: new Date('2027-01-03T00:00:00Z'), balance: 4 },
          { tag: 'RMD-NEW', createdAt: new Date('2027-01-04T00:00:00Z'), balance: 4 },
        ]
      : [],
  };
  const settlementStatuses: DonationStatus[] = [
    DonationStatus.SCHEDULED,
    DonationStatus.PENDING,
    DonationStatus.RELEASED,
  ];
  const hasSettlement = options.settlement || settlementStatuses.includes(status);
  return {
    tag: 'DON-ONE',
    currency: 'MYR',
    amount: 4,
    createdAt: new Date('2027-01-01T00:00:00Z'),
    issuedAt: remittance.issuedAt,
    dueRemit: remittance.dueBy,
    remittedAt: remittance.receivedAt,
    dueRelease: new Date('2027-01-05T00:00:00Z'),
    releasedAt: status === DonationStatus.RELEASED ? new Date('2027-01-05T00:00:00Z') : null,
    status,
    point: { site: { name: 'McGyver Counter' } },
    partnership: {
      merchant: {
        name: 'McGyver',
        slug: 'mcgyver',
        summary: null,
        url: null,
        remittanceAdviceFrequency: null,
        remittanceDue: null,
      },
      campaign: {
        name: 'School Books Drive',
        slug: 'books',
        summary: null,
        about: null,
        message: null,
        url: null,
        cta: null,
        charity: { name: 'Teach A Child', slug: 'learning', summary: null, url: null },
      },
    },
    acknowledgement: {
      tag: 'ACK-ONE',
      createdAt: new Date('2027-01-01T00:00:00Z'),
      closedAt: null,
      remittance,
    },
    settlement: hasSettlement
      ? {
          tag: 'ADV-ONE',
          createdAt: new Date('2027-01-04T00:00:00Z'),
          dueBy: new Date('2027-01-05T00:00:00Z'),
          releasedAt: status === DonationStatus.RELEASED ? new Date('2027-01-05T00:00:00Z') : null,
          status:
            status === DonationStatus.RELEASED
              ? 'RELEASED'
              : status === DonationStatus.PENDING
                ? 'PENDING'
                : 'SCHEDULED',
          paymentSchedule: { tag: 'PAY-ONE', createdAt: new Date('2027-01-04T00:00:00Z') },
          debitReconciliations: options.reconciled
            ? [{ reconciliation: { tag: 'REC-TWO', createdAt: new Date('2027-01-05T00:00:00Z') } }]
            : [],
        }
      : null,
    tracking: [],
  } as unknown as TrackingDonation;
}

describe('donation tracking presentation', () => {
  const cases: Array<[DonationStatus, string, string, string]> = [
    [DonationStatus.ACKNOWLEDGED, 'Acknowledged', 'partner', 'DON'],
    [DonationStatus.ISSUED, 'Issued', 'partner', 'DON'],
    [DonationStatus.DELAYED, 'Notified', 'partner', 'DON'],
    [DonationStatus.REMITTED, 'Remitted', 'trustee', 'REM'],
    [DonationStatus.SCHEDULED, 'Scheduled', 'trustee', 'REM'],
    [DonationStatus.PENDING, 'Notified', 'trustee', 'DLV'],
    [DonationStatus.RELEASED, 'Released', 'charity', 'DLV'],
  ];

  it.each(cases)(
    'maps %s to its exact badge, owner, and default node',
    (status, label, role, currentCode) => {
      const view = buildDonationTrackingView(
        donation(status, { delayed: status === DonationStatus.DELAYED }),
      );
      expect(view.status).toMatchObject({ label, role });
      expect(view.currentCode).toBe(currentCode);
      expect(view.timeline.filter((node) => node.defaultOpen).map((node) => node.code)).toEqual([
        currentCode,
      ]);
    },
  );

  it('keeps issued advice in the donation stage and moves REM after reconciliation', () => {
    const issued = buildDonationTrackingView(donation(DonationStatus.ISSUED)).timeline.find(
      (node) => node.code === 'DON',
    )!;
    expect(issued.details.map((detail) => detail.link?.label)).toEqual([
      'Acknowledgment report',
      'Remittance advice',
    ]);
    const expected = buildDonationTrackingView(donation(DonationStatus.ISSUED)).timeline.find(
      (node) => node.code === 'REM',
    )!;
    expect(expected.title).toBe('Expected remittance');
    expect(expected.details).toEqual([]);
    const completed = buildDonationTrackingView(
      donation(DonationStatus.REMITTED, { reconciled: true }),
    ).timeline.find((node) => node.code === 'REM')!;
    expect(completed.details[0].description).toBe('Funds forwarded to Trustee clearing account');
    expect(completed.details[0].link).toEqual({
      label: 'Bank reconciliation report',
      href: '/rec/REC-ONE?tag=DON-ONE',
    });
  });

  it('keeps the latest delayed notice in the donation stage', () => {
    const node = buildDonationTrackingView(
      donation(DonationStatus.DELAYED, { delayed: true }),
    ).timeline.find((item) => item.code === 'DON')!;
    expect(node.details.at(-1)?.link).toEqual({
      label: 'Supplementary notice',
      href: '/rmd/RMD-NEW?tag=DON-ONE',
    });
  });

  it('moves DLV through expected, delayed, and confirmed delivery reports', () => {
    const scheduled = buildDonationTrackingView(donation(DonationStatus.SCHEDULED)).timeline.find(
      (node) => node.code === 'DLV',
    )!;
    expect(scheduled.title).toBe('Expected delivery');
    expect(scheduled.details).toEqual([]);
    const scheduledRemittance = buildDonationTrackingView(
      donation(DonationStatus.SCHEDULED),
    ).timeline.find((node) => node.code === 'REM')!;
    expect(scheduledRemittance.details.at(-1)?.link).toEqual({
      label: 'Payment advice',
      href: '/adv/ADV-ONE?tag=DON-ONE',
    });
    const pending = buildDonationTrackingView(donation(DonationStatus.PENDING)).timeline.find(
      (node) => node.code === 'DLV',
    )!;
    expect(pending.title).toBe('Expected delivery');
    const released = buildDonationTrackingView(
      donation(DonationStatus.RELEASED, { reconciled: true }),
    ).timeline.find((node) => node.code === 'DLV')!;
    expect(released.title).toBe('Donation delivered');
    expect(released.details[0].description).toContain('Teach A Child');
    expect(released.details[0].link?.label).toBe('Bank reconciliation report');
  });

  it('handles optional relations without inventing report links', () => {
    const value = donation(DonationStatus.ACKNOWLEDGED);
    value.acknowledgement.remittance = null;
    value.settlement = null;
    const view = buildDonationTrackingView(value);
    expect(view.timeline.map((node) => node.code)).toEqual(['DON', 'REM', 'DLV']);
    expect(view.timeline.find((node) => node.code === 'REM')?.details).toEqual([]);
  });
});
