import type { Fact } from "../core/movement";
export const moves = (facts: Fact[]) =>
  facts.filter((fact) => fact.type === "walk");
export type Walk = ReturnType<typeof moves>;

const millisecondsPerStep = 165;

export function playback(
  walk: Walk,
  draw: (from: number, to: number, fraction: number) => void,
  done: () => void,
) {
  let complete = false;
  function skip() {
    if (complete) return;
    complete = true;
    done();
  }
  function advance(elapsedMs: number) {
    if (complete) return false;
    const progress = Math.max(0, elapsedMs) / millisecondsPerStep;
    const step = walk[Math.floor(progress)];
    if (!step) {
      skip();
      return false;
    }
    draw(step.from, step.to, progress % 1);
    return true;
  }
  return { advance, skip };
}
