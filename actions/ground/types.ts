import type { ActionResult } from '@/actions/result';

/**
 * With a confirmation, nothing ran yet: real people may be notified, so the same request must be
 * confirmed.
 */
export type GroundResult = ActionResult<{ confirm: { followers: number; mode: string } } | null>;
