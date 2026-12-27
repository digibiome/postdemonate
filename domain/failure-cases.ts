import { shareReceived } from '@/domain/redirect';
import { withCurrency } from '@/libraries/money';

/**
 * What a donor would read when a partner's payment fails for good, told with an example. Nothing
 * here touches real donations. The wording and the look are drafts for Richard to replace.
 */
type FailureCase = {
  title: string;
  summary: string;
  steps: {
    name: string;
    /** The label and sentence at the top of the tracking page. */
    status: { label: string; description: string };
    /** What happened so far, oldest first. */
    history: string[];
    next: string;
  }[];
  /** How the money that did arrive is shared, for the cases that share it. */
  shares?: { donated: number; redirected: number }[];
};

const PARTNER = 'Chris';
const CHARITY = 'the charity';
/** Three donations of RM25.00, of which RM50.00 arrived. */
const DONATED = [2500, 2500, 2500];
const RECEIVED = 5000;

const REDIRECTED = shareReceived(DONATED, RECEIVED);
const SHARES = DONATED.map((donated, index) => ({ donated, redirected: REDIRECTED[index] }));

const owed = withCurrency(DONATED.reduce((sum, amount) => sum + amount, 0));
const received = withCurrency(RECEIVED);
const donation = withCurrency(DONATED[0]);
const redirected = withCurrency(REDIRECTED[0]);

const confirmed = [
  `${PARTNER} confirmed this donation. It is in an acknowledgement report.`,
  `${PARTNER} was asked to send ${owed} to the Trustees, this donation included.`,
];
const underpaid = [
  ...confirmed,
  `${PARTNER} sent ${received} of the ${owed}. We sent a reminder for the rest.`,
];
const timedOut = [
  ...underpaid,
  `${PARTNER} did not send the rest by the second deadline.`,
  `The ${received} that did arrive is shared among the donations, in a redirect.`,
];
const madeAvailable = [
  ...timedOut,
  `This donation’s share is ${redirected}. It has a new tag, and you follow it automatically.`,
  'The new tag went through its own acknowledgement and remittance reports, with the Trustees as the partner.',
];
const intended = `This tag was for an intended donation of ${donation} made through ${PARTNER}.`;

const CASES = {
  'total-failure': {
    title: 'Total payment failure',
    summary: `${PARTNER} never sends the money.`,
    steps: [
      {
        name: 'Overdue',
        status: {
          label: 'Delayed',
          description: `${PARTNER} has not sent this donation to the Trustees yet.`,
        },
        history: [...confirmed, `${PARTNER} was overdue. We sent a reminder.`],
        next: 'We will check the Trustee account again at the second deadline.',
      },
      {
        name: 'Failed',
        status: {
          label: 'Failed',
          description: `This donation did not reach ${CHARITY}, because ${PARTNER} did not pay.`,
        },
        history: [
          ...confirmed,
          `${PARTNER} was overdue. We sent a reminder.`,
          `${PARTNER} missed the second deadline, so these donations have failed.`,
          `${PARTNER} is suspended, and cannot start another partnership until this is cleared.`,
        ],
        next: `You can contact ${PARTNER}. If the money arrives within a month after the campaign ends, we will update this page. After that, the partnership no longer exists.`,
      },
    ],
  },
  'underpayment-timeout': {
    title: 'Underpayment timeout',
    summary: `${PARTNER} sends part of the money, and never the rest.`,
    steps: [
      {
        name: 'Underpaid',
        status: {
          label: 'Delayed',
          description: `${PARTNER} sent part of the money. We are waiting for the rest.`,
        },
        history: underpaid,
        next: 'We will check the Trustee account again at the second deadline.',
      },
      {
        name: 'Timed out',
        status: {
          label: 'Redirecting',
          description: `${PARTNER} did not send everything in time. The money that arrived is being redirected to ${CHARITY}.`,
        },
        history: timedOut,
        next: 'You will get the new amount and a new tag for it.',
      },
    ],
    shares: SHARES,
  },
  redirect: {
    title: 'After a redirect',
    summary: `The part that did arrive goes to ${CHARITY} under a new tag.`,
    steps: [
      {
        name: 'Redirected',
        status: { label: 'Redirected', description: intended },
        history: madeAvailable,
        next: `The redirected ${redirected} is in the next payment to ${CHARITY}.`,
      },
      {
        name: 'Delivered',
        status: { label: 'Redirected', description: intended },
        history: [...madeAvailable, `The redirected ${redirected} reached ${CHARITY}.`],
        next: 'Nothing more happens to this tag. The new tag has the full record.',
      },
    ],
    shares: SHARES,
  },
} satisfies Record<string, FailureCase>;

export type FailureCaseKey = keyof typeof CASES;

/** The cases that the demo shows, in this order. Take one out here and its page is gone. */
const SHOWN: readonly FailureCaseKey[] = ['total-failure', 'underpayment-timeout', 'redirect'];

export function listFailureCases(shown = SHOWN): (FailureCase & { key: FailureCaseKey })[] {
  return shown.map((key) => ({ key, ...CASES[key] }));
}

/** Null for a case that does not exist or is not shown. */
export function findFailureCase(key: string, shown = SHOWN) {
  return listFailureCases(shown).find((candidate) => candidate.key === key) ?? null;
}
