// One power currently sustains one point. Keep the conversion separate from
// the rate at which a source approaches its new equilibrium.
export const influenceBalance = {
  capPerPower: 1,
  growthRate: 0.5,
  declineRate: 0.5,
} as const;

export function roundInfluence(value: number) {
  return Math.round(value * 10) / 10;
}

export function influenceCap(power: number) {
  return roundInfluence(power * influenceBalance.capPerPower);
}

// Close a fraction of the remaining gap each turn. Work in tenths and
// round the step toward the target so the final fraction always settles.
export function nextInfluence({
  current,
  power,
}: {
  current: number;
  power: number;
}) {
  const units = Math.round(current * 10);
  const target = Math.round(influenceCap(power) * 10);
  const gap = target - units;
  const rate =
    gap > 0 ? influenceBalance.growthRate : influenceBalance.declineRate;
  const distance = Math.abs(gap);
  const step = Math.min(distance, Math.ceil(distance * rate));
  return (units + Math.sign(gap) * step) / 10;
}
