import { CanvasSource, Container, Rectangle, Sprite, Texture } from "pixi.js";
import { inspectDomain } from "../core/domain";
import { size, tile, type View } from "../core/valley";
import { tilePixels } from "./camera";
import { paintJunction, type Ground, type Junction } from "./domainPixels";

function frameKey({ nw, ne, sw, se }: Junction) {
  return [nw, ne, sw, se].join("/");
}

// Three possible states at each of four corners fit a 9 by 9 atlas.
function createDomainAtlas() {
  const states: Ground[] = ["unknown", "wild", "held"];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 9 * tilePixels;
  const context = canvas.getContext("2d")!;
  const frames = new Map<string, Rectangle>();
  const image = context.createImageData(tilePixels, tilePixels);
  function addFrame(junction: Junction) {
    const pixels = paintJunction(junction);
    if (!pixels) return;
    const left = (frames.size % 9) * tilePixels;
    const top = Math.floor(frames.size / 9) * tilePixels;
    image.data.set(pixels);
    context.putImageData(image, left, top);
    frames.set(
      frameKey(junction),
      new Rectangle(left, top, tilePixels, tilePixels),
    );
  }
  for (const nw of states)
    for (const ne of states)
      for (const sw of states)
        for (const se of states) addFrame({ nw, ne, sw, se });
  const source = new CanvasSource({ resource: canvas, scaleMode: "nearest" });
  const textures = new Map<string, Texture>();
  frames.forEach((frame, key) =>
    textures.set(key, new Texture({ source, frame })),
  );
  return {
    texture: (junction: Junction) => textures.get(frameKey(junction)),
    destroy() {
      textures.forEach((texture) => texture.destroy(false));
      source.destroy();
    },
  };
}

export function createDomainLayer() {
  const layer = new Container<Sprite>();
  layer.visible = false;
  let atlas: ReturnType<typeof createDomainAtlas> | undefined;
  function draw(view: View) {
    atlas ??= createDomainAtlas();
    const ground = view.terrain.map((terrain, at): Ground => {
      if (!terrain) return "unknown";
      return inspectDomain(view, at)?.controlled ? "held" : "wild";
    });
    function sample(column: number, row: number): Ground {
      if (column < 0 || row < 0 || column >= size || row >= size)
        return "unknown";
      return ground[tile(column, row)];
    }
    let used = 0;
    for (let row = 0; row <= size; row++) {
      for (let column = 0; column <= size; column++) {
        const texture = atlas.texture({
          nw: sample(column - 1, row - 1),
          ne: sample(column, row - 1),
          sw: sample(column - 1, row),
          se: sample(column, row),
        });
        if (!texture) continue;
        const sprite = layer.children[used++] ?? layer.addChild(new Sprite());
        sprite.texture = texture;
        sprite.visible = true;
        sprite.position.set(
          (column - 0.5) * tilePixels,
          (row - 0.5) * tilePixels,
        );
      }
    }
    for (let index = used; index < layer.children.length; index++)
      layer.children[index].visible = false;
  }
  return { layer, draw, destroy: () => atlas?.destroy() };
}
