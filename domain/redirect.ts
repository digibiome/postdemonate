/**
 * Shares what a partner did pay among the donations it owes, in proportion to each one. The shares
 * are whole minor units and always add up to what was received: units lost to rounding go to the
 * donations that lost most of one, the earlier first.
 */
export function shareReceived(amounts: number[], received: number): number[] {
  const owed = amounts.reduce((sum, amount) => sum + amount, 0);
  if (received < 0 || received > owed) {
    throw new Error(`Cannot share ${received} among donations of ${owed}`);
  }
  if (owed === 0) return amounts.map(() => 0);
  const shares = amounts.map((amount) => Math.floor((amount * received) / owed));
  const lost = received - shares.reduce((sum, share) => sum + share, 0);
  const remainders = amounts
    .map((amount, index) => ({ index, remainder: (amount * received) % owed }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of remainders.slice(0, lost)) shares[index] += 1;
  return shares;
}
