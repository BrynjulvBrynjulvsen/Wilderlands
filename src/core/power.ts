export const investments = ["influence", "mana", "research", "skill"] as const;
export type Investment = (typeof investments)[number];
export type Allocation = Readonly<Record<Investment, number>>;
export interface Power {
  generation: number;
  allocation: Allocation;
  mana: number;
  research: number;
  skill: number;
}
export interface Allocate {
  type: "allocate";
  allocation: Allocation;
}

export function highkeepPower(): Power {
  return {
    generation: 12,
    allocation: { influence: 6, mana: 2, research: 2, skill: 2 },
    mana: 0,
    research: 0,
    skill: 0,
  };
}

export function validAllocation(power: Power, allocation: Allocation) {
  let total = 0;
  for (const investment of investments) {
    const amount = allocation[investment];
    if (!Number.isSafeInteger(amount) || amount < 0) return false;
    total += amount;
  }
  return total === power.generation;
}

export function sameAllocation(left: Allocation, right: Allocation) {
  return investments.every(
    (investment) => left[investment] === right[investment],
  );
}

// Divide the unlocked remainder proportionally. Award indivisible points
// by largest remainder, breaking ties in the displayed order.
export function redistribute({
  allocation,
  investment,
  amount,
  locked,
}: {
  allocation: Allocation;
  investment: Investment;
  amount: number;
  locked: ReadonlySet<Investment>;
}): Allocation {
  if (locked.has(investment) || !Number.isSafeInteger(amount))
    return allocation;
  const others = investments.filter(
    (key) => key !== investment && !locked.has(key),
  );
  if (!others.length) return allocation;
  const previous = others.reduce((sum, key) => sum + allocation[key], 0);
  const pool = allocation[investment] + previous;
  const chosen = Math.max(0, Math.min(pool, amount));
  const remaining = pool - chosen;
  const result = { ...allocation, [investment]: chosen };
  const denominator = previous || others.length;
  let leftover = remaining;
  const shares = others.map((key) => {
    const weight = previous ? allocation[key] : 1;
    const numerator = remaining * weight;
    result[key] = Math.floor(numerator / denominator);
    leftover -= result[key];
    return { key, remainder: numerator % denominator };
  });
  shares.sort((left, right) => right.remainder - left.remainder);
  for (const share of shares.slice(0, leftover)) result[share.key]++;
  return result;
}

export function collectPower(power: Power): Power {
  const { mana, research, skill } = power.allocation;
  return {
    ...power,
    mana: power.mana + mana,
    research: power.research + research,
    skill: power.skill + skill,
  };
}
