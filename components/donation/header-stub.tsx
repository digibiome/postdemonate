import type { Session } from '@/libraries/better-auth/client';

// TODO: Restore the legacy tracking header after session tracking has been migrated.
export default function DonationHeader(_props: { session: Session | null }) {
  return null;
}
