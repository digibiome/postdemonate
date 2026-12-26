import { createHash } from 'node:crypto';

const MINUTE = 60_000;

/**
 * Numbers in `[0, 1)` that look random but are always the same for the same seed.
 * Generation depends on that: a period keeps its plan however often it is topped up.
 */
export function seededRandom(seed: string) {
  let state = createHash('sha256').update(seed).digest().readUInt32LE();
  // Mulberry32
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** A number in `[1 - spread, 1 + spread)`. */
function vary(random: () => number, spread: number) {
  return 1 - spread + random() * 2 * spread;
}

/**
 * Picks among any campaign's amounts, in favour of the smaller ones. With three amounts the
 * shares are around 80%, 15% and 5%, and differ a little from seed to seed.
 */
export function amountPicker(seed: string, amounts: number[]) {
  if (amounts.length === 0) throw new Error('No amounts to pick from');
  const random = seededRandom(`${seed}:amounts`);
  const options = [...new Set(amounts)]
    .sort((a, b) => a - b)
    .map((amount, rank) => ({ amount, weight: (rank + 1) ** -2.5 * vary(random, 0.25) }));
  const total = options.reduce((sum, { weight }) => sum + weight, 0);
  return () => {
    let rest = random() * total;
    return (options.find(({ weight }) => (rest -= weight) < 0) ?? options[0]).amount;
  };
}

/**
 * Spreads `count` moments over `[from, to)`, in order. Every minute gets its share, give or
 * take half, so the number of moments that have passed grows steadily but not evenly.
 */
export function planMoments(seed: string, from: Date, to: Date, count: number) {
  const random = seededRandom(`${seed}:moments`);
  const minutes = Math.max(1, Math.ceil((to.getTime() - from.getTime()) / MINUTE));
  const weights = Array.from({ length: minutes }, () => vary(random, 0.5));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const moments: Date[] = [];
  let minute = 0;
  let before = 0;
  for (let index = 0; index < count; index += 1) {
    const position = ((index + random()) / count) * total;
    while (minute < minutes - 1 && before + weights[minute] <= position) {
      before += weights[minute];
      minute += 1;
    }
    const elapsed = minute + (position - before) / weights[minute];
    moments.push(new Date(from.getTime() + Math.floor(elapsed * MINUTE)));
  }
  return moments;
}

/**
 * Chooses which periods around a donor's are filled too, as offsets from it, so that the
 * remittance advice lists more than one acknowledgement. Usually two, sometimes one, and
 * only among the `before` and `after` periods that the same remittance has room for.
 */
export function chooseCompanions(seed: string, before: number, after: number) {
  const random = seededRandom(`${seed}:companions`);
  const fits = (offsets: number[]) => offsets.every((o) => (o < 0 ? -o <= before : o <= after));
  const pairs = [
    [-1, 1],
    [1, 2],
    [-2, -1],
  ].filter(fits);
  const singles = [[-1], [1]].filter(fits);
  const options = pairs.length > 0 && random() < 2 / 3 ? pairs : singles;
  return options[Math.floor(random() * options.length)] ?? [];
}
