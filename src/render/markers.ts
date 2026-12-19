import { Graphics } from "pixi.js";
import type { Terrain } from "../core/valley";
const colors = {
  Meadow: 0x608956,
  Forest: 0x40694b,
  Ridge: 0x95835b,
  Peak: 0x626969,
  River: 0x327492,
};
export function ground(terrain: Terrain | null, variant: number) {
  const graphics = new Graphics();
  const box = (
    x: number,
    y: number,
    width: number,
    height: number,
    color: number,
  ) => graphics.rect(x, y, width, height).fill(color);
  box(0, 0, 48, 48, terrain ? colors[terrain] : 0x1a2932);
  graphics.rect(0, 0, 48, 48).fill({ color: 0xffffff, alpha: variant * 0.018 });
  graphics
    .rect(0.5, 0.5, 47, 47)
    .stroke({ color: 0x0d2427, alpha: 0.23, width: 1 });
  if (!terrain) {
    box(23, 23, 2, 2, 0x30404a);
    return graphics;
  }
  for (let i = 0; i < 6; i++) {
    const x = 4 + ((i * 13 + variant * 7) % 34),
      y = 5 + ((i * 17 + variant * 11) % 37);
    if (terrain === "River") box(x, y, 8, 2, 0x579cb0);
    else {
      box(x, y, 4, 2, 0x415e42);
      box(x + 3, y - 3, 2, 4, 0x98ac64);
    }
  }

  if (terrain === "Forest") drawForest(graphics);
  if (terrain === "Peak" || terrain === "Ridge")
    drawMountain(graphics, terrain);
  return graphics;
}

function drawForest(graphics: Graphics) {
  for (const [x, y] of [
    [14, 29],
    [33, 31],
    [22, 40],
  ]) {
    graphics.rect(x - 2, y - 6, 4, 8).fill(0x432f26);
    for (const layerOffset of [0, 7]) {
      graphics
        .poly([
          x - 11,
          y - 3 - layerOffset,
          x,
          y - 21 - layerOffset,
          x + 11,
          y - 3 - layerOffset,
        ])
        .fill(0x183f38);
      graphics
        .poly([
          x - 8,
          y - 6 - layerOffset,
          x,
          y - 21 - layerOffset,
          x,
          y - 6 - layerOffset,
        ])
        .fill(0x72a660);
    }
  }
}

function drawMountain(graphics: Graphics, terrain: "Peak" | "Ridge") {
  const summitY = terrain === "Peak" ? 4 : 13;
  graphics
    .poly([2, 39, 21, summitY, 31, 21, 36, summitY + 7, 46, 39])
    .fill(0x343e42);
  graphics
    .poly([4, 37, 21, summitY, 19, 26, 12, 37])
    .fill(terrain === "Peak" ? 0xa0aba9 : 0xdec081);
  graphics.poly([23, 37, 36, summitY + 7, 33, 32]).fill(0xb3a183);
  if (terrain === "Peak")
    graphics
      .poly([13, 18, 21, summitY, 29, 18, 22, 14, 19, 19, 17, 15])
      .fill(0xf3f0d5);
}

export function marker(kind: "hero" | "fortress") {
  const graphics = new Graphics();
  const palette: Record<string, number> = {
    b: 0x182330,
    w: 0xfff0c8,
    g: 0xf9bc50,
    r: 0xc54b39,
    s: 0x888d90,
  };
  const pattern =
    kind === "hero"
      ? [
          "....bbb.....",
          "...bgggb....",
          "..brrrrrb...",
          "..brbbbbbb..",
          "..brbwwb..bg",
          "..brrggb..bg",
          ".brrrbrbbbg.",
          ".brrrbwwbg..",
          "brrrbbbbb...",
          "brbbbsbsb...",
          "bb.bbb.bbb..",
        ]
      : [
          ".....brrr...",
          ".....br.....",
          "....bbb.....",
          "....bwb.....",
          "b.b.bwb.b.b.",
          "bwbbbwbbbwb.",
          "bwswwwwwswb.",
          "bwswwwwwswb.",
          "bwswbbbwswb.",
          "bwswbbbwswb.",
          "bbbbbbbbbbb.",
        ];
  graphics.ellipse(24, 39, 22, 6).fill({ color: 0x13222a, alpha: 0.45 });
  drawPixels(graphics, pattern, palette, 1);
  return graphics;
}

function drawPixels(
  graphics: Graphics,
  pattern: string[],
  palette: Record<string, number>,
  inset: number,
  pixelSize = 4,
) {
  pattern.forEach((row, rowIndex) => {
    for (const [column, pixel] of [...row].entries()) {
      if (pixel !== ".")
        graphics
          .rect(
            inset + column * pixelSize,
            inset + rowIndex * pixelSize,
            pixelSize,
            pixelSize,
          )
          .fill(palette[pixel]);
    }
  });
}

// Each landmark has a distinct roofline so remembered sites stay legible when dimmed.
const landmarkPatterns = {
  node: [
    "..........kk..........",
    ".........kwgk.........",
    "........kwwggk........",
    ".......kwwgggrk.......",
    ".......kwggrrtk.......",
    ".......kwggrrtk.......",
    "...kk..kwggrrtk..kk...",
    "...kwgkkwggrrtkkggk...",
    "...kwggkwggrrtkggrk...",
    "...kgggkwggrrtkgrrk...",
    "....kgrkgggrrtkgrk....",
    "....kgrrkgggtkgrtk....",
    "....kgrrtkgrkgrrtk....",
    "...kskrrttkkgrrtksk...",
    "..kswskttggggttkswsk..",
    "..kttsskkwwwwkkssttk..",
    "...kkttssssssssttkk...",
    "..ksskktttggtttkkssk..",
    ".kttssskkkkkkkksssttk.",
    "..kktttsssssssstttkk..",
    "....kkkttttttttkkk....",
    ".......kkkkkkkk.......",
  ],
  mine: [
    ".....kk.....",
    "...kksskk...",
    "..kswwsssk..",
    ".ksssttssk..",
    "ksktgggggtkk",
    "kstgggggggtk",
    "ksgtkkkkgtsk",
    "ksgtkkkkgtsk",
    "ksgtkkkkgtsk",
    "kkktwkkwtkkk",
    "..kgwkkwgk..",
    ".kwwkkkkwwk.",
  ],
  lair: [
    ".kk......kk.",
    ".kwk....kwk.",
    ".kwwkkkkwwk.",
    ".kttrrrrttk.",
    "ktrrkkkkrrtk",
    "ktrkkkkkkrtk",
    "ktkkgkkgkktk",
    "ktkkkkkkkktk",
    "kskkkwwkkksk",
    "ksskkkkkkssk",
    ".kksssssskk.",
    "...kkkkkk...",
  ],
  observatory: [
    "......g.....",
    ".....gwg....",
    "....kkgkk...",
    "...kacccck..",
    "..kaccclllk.",
    "..kgggggggk.",
    "...kwlwlwk..",
    "...kwlwlwk..",
    "...kwkgkwk..",
    "...kwklkwk..",
    "..kgggggggk.",
    ".kkkkkkkkkk.",
  ],
};

export function landmarkMarker(kind: keyof typeof landmarkPatterns) {
  const palette: Record<string, number> = {
    k: 0x151d29,
    s: 0x81898a,
    w: 0xffeed0,
    t: 0x8f5234,
    g: 0xffc655,
    r: 0xe44f35,
    a: 0x9ee9fa,
    c: 0x5795dd,
    l: 0x41427a,
  };
  const graphic = new Graphics();
  const pattern = landmarkPatterns[kind];
  const pixelSize = Math.floor(48 / pattern.length);
  const inset = (48 - pattern.length * pixelSize) / 2;
  drawPixels(graphic, pattern, palette, inset, pixelSize);
  return graphic;
}
