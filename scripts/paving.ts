import type { SKRSContext2D } from "@napi-rs/canvas";

// Broken courses of fieldstone over packed earth. Loose perimeter stones
// bridge neighboring yards but let grass through at the countryside edge.
export function paintPaving(brush: SKRSContext2D) {
  let seed = 71;
  function sample(range: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * range);
  }
  const stones = [
    "#b29970",
    "#b9a47c",
    "#a98e69",
    "#9e8869",
    "#c2aa80",
    "#ad9776",
  ];
  brush.save();
  for (let top = 0; top < 96; top += 4) {
    for (let left = 0; left < 96;) {
      const width = 5 + sample(6);
      const across = Math.abs(left + width / 2 - 48);
      const down = Math.abs(top + 2 - 48);
      const edge = Math.max(across, down, (across + down) * 0.61);
      const coverage = Math.min(1, (48 - edge) / 13);
      if (sample(100) < coverage * 100) {
        brush.globalAlpha = coverage * 0.92;
        brush.fillStyle = "#988361";
        brush.fillRect(left, top, width, 4);
        brush.fillStyle = stones[sample(stones.length)];
        brush.fillRect(left, top, width - 1, 3);
        brush.fillStyle = "#c7ac83";
        if (sample(3) === 0) brush.fillRect(left + 1, top, 2 + sample(2), 1);
      }
      left += width;
    }
  }
  brush.restore();
}
