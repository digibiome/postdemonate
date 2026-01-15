import { read } from '@/services/reporting/donation';

// for tracking

export type Donation = Awaited<ReturnType<typeof read>>;
