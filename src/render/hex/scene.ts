import {
  Application,
  CanvasSource,
  Container,
  Graphics,
  Sprite,
  Text,
  Texture,
} from "pixi.js";
import {
  hexCenter,
  hexRadius,
  worldHeight,
  worldWidth,
  type Point,
} from "../../core/hex";
import type { Scene } from "../scene";
import type { View } from "../../core/valley";
import { drawFrame, paintLand, paintDomain } from "./land";
import { corner } from "./regions";

const ink = 0x221b20,
  mint = 0x92ffe0,
  gold = 0xffd17a,
  coral = 0xff8864;
function polygon(at: number, radius: number) {
  return Array.from({ length: 6 }, (_, i) => corner(at, i, radius)).flatMap(
    (p) => [p.x, p.y],
  );
}
function ring(layer: Graphics, at: number, color: number) {
  const points = polygon(at, 54);
  layer.poly(points).stroke({ color: ink, width: 7 });
  layer.poly(points).stroke({ color, width: 4 });
}
function segment(
  layer: Graphics,
  from: Point,
  to: Point,
  color: number,
  dotted: boolean,
) {
  if (dotted) {
    for (let i = 1; i < 8; i++) {
      const t = i / 8;
      layer
        .circle(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, 5)
        .fill(color)
        .stroke({ color: ink, width: 3 });
    }
    return;
  }
  layer
    .moveTo(from.x, from.y)
    .lineTo(to.x, to.y)
    .stroke({ width: 10, color: ink });
  layer.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width: 5, color });
}
function sign(layer: Graphics, at: number, gain: boolean, color: number) {
  const p = hexCenter(at),
    x = p.x + 25,
    y = p.y - 21;
  layer.circle(x, y, 14).fill(ink);
  layer.rect(x - 9, y - 2, 18, 4).fill(color);
  if (gain) layer.rect(x - 2, y - 9, 4, 18).fill(color);
}
function plans(layer: Graphics, { supply, district, preview }: Scene) {
  if (supply) {
    for (let i = 1; i < supply.path.length; i++) {
      const from = supply.path[i - 1],
        to = supply.path[i];
      segment(
        layer,
        hexCenter(from),
        hexCenter(to),
        supply.roads.has(to) ? mint : gold,
        supply.uncertain.has(from) || supply.uncertain.has(to),
      );
    }
    for (const at of supply.roads) {
      const p = hexCenter(at);
      layer
        .roundRect(p.x - 9, p.y - 9, 18, 18, 4)
        .fill(mint)
        .stroke({ color: ink, width: 4 });
    }
    for (const at of supply.waypoints) {
      const { x, y } = hexCenter(at);
      layer
        .poly([x, y - 18, x + 18, y, x, y + 18, x - 18, y])
        .fill(gold)
        .stroke({ color: ink, width: 5 });
    }
    for (const at of supply.exposed) {
      layer.poly(polygon(at, 54)).fill({ color: coral, alpha: 0.24 });
      ring(layer, at, coral);
    }
    for (const threat of supply.threats) {
      const p = hexCenter(threat.at);
      layer.circle(p.x, p.y, 44).stroke({ color: coral, width: 6 });
    }
  }
  if (district) {
    ring(layer, district.at, district.blocked ? coral : gold);
    if (district.blocked) sign(layer, district.at, false, coral);
    for (const at of district.farms) sign(layer, at, true, mint);
    for (const at of district.rivers) sign(layer, at, false, 0x99daff);
  }
  if (preview) {
    for (const at of preview.gained) sign(layer, at, true, mint);
    for (const at of preview.lost) sign(layer, at, false, coral);
  }
}
function routeMarkers(
  layer: Graphics,
  scene: Scene,
  label: (p: Point, turn: number) => void,
) {
  const { route, view } = scene;
  if (!route) return;
  let from = hexCenter(view.stack.at);
  for (const step of route.steps) {
    const to = hexCenter(step.at);
    segment(
      layer,
      from,
      to,
      step.turn === view.turn ? mint : gold,
      step.turn !== view.turn,
    );
    from = to;
  }
  // Finish every leg before drawing its number to avoid striking through it.
  route.steps.forEach((step, index) => {
    const p = hexCenter(step.at);
    const stop = step.turn !== route.steps[index + 1]?.turn;
    layer
      .circle(p.x, p.y, stop ? 21 : 7)
      .fill(step.turn === view.turn ? mint : gold)
      .stroke({ color: ink, width: 4 });
    if (stop) label(p, step.turn);
  });
  if (route.warning) {
    const a = hexCenter(route.warning.approach),
      b = hexCenter(route.warning.report.at);
    const x = (a.x + b.x) / 2,
      y = (a.y + b.y) / 2;
    layer
      .poly([x, y - 23, x + 23, y, x, y + 23, x - 23, y])
      .fill(0x942f21)
      .stroke({ color: gold, width: 4 });
    layer
      .rect(x - 3, y - 12, 6, 14)
      .rect(x - 3, y + 6, 6, 5)
      .fill(0xfff4ce);
  }
}

export function effectiveView(scene: Scene): View {
  const base = scene.preview?.after ?? scene.view;
  const plan = scene.district;
  if (!plan) return base;
  const field = {
    ...base,
    city: plan.after ?? base.city,
    roads: plan.afterRoads ?? base.roads,
  };
  if (plan.clearsForest) {
    const terrain = field.terrain.slice();
    terrain[plan.at] = field.ground[plan.at];
    field.terrain = terrain;
  }
  return field;
}
function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const source = new CanvasSource({ resource: canvas, scaleMode: "nearest" });
  return { brush: canvas.getContext("2d")!, texture: new Texture({ source }) };
}
function actor(view: View, at: number) {
  const occupied =
    at === view.fortress ||
    view.reports.some((site) => site.at === at) ||
    view.wardstones.some((stone) => stone.at === at);
  const p = hexCenter(at);
  return occupied
    ? { x: p.x + 28, y: p.y + 16, scale: 0.74 }
    : { ...p, scale: 0.94 };
}
export function createHexLayers(app: Application, atlas: HTMLImageElement) {
  const world = app.stage.addChild(new Container());
  const ground = surface(worldWidth, worldHeight);
  world.addChild(new Sprite(ground.texture));
  let builtGrid = false;
  const grid = world.addChild(new Graphics());
  const path = world.addChild(new Graphics());
  const labels = world.addChild(new Container<Text>());
  const token = surface(96, 96);
  drawFrame(token.brush, atlas, { frame: "hero", x: 48, y: 48, size: 96 });
  const hero = world.addChild(new Sprite(token.texture));
  hero.anchor.set(0.5);
  let previous: Scene | undefined;
  function update(scene: Scene, walking: boolean) {
    const { view, preview, district, showDomain } = scene;
    if (
      !previous ||
      previous.view !== view ||
      previous.district !== district ||
      previous.preview !== preview ||
      previous.showDomain !== showDomain
    ) {
      const field = effectiveView(scene);
      paintLand(ground.brush, atlas, field);
      if (showDomain) paintDomain(ground.brush, preview?.after ?? view);
      ground.texture.source.update();
    }
    if (scene.grid && !builtGrid) {
      for (const at of view.terrain.keys()) grid.poly(polygon(at, hexRadius));
      builtGrid = true;
      grid.stroke({ color: 0xffedb5, alpha: 0.48, width: 2 });
    }
    grid.visible = !!scene.grid;
    path.clear();
    plans(path, scene);
    if (scene.selected && !walking) ring(path, view.stack.at, mint);
    const hover = scene.hover ?? scene.inspected;
    if (hover != null) ring(path, hover, 0xffefaa);
    let used = 0;
    if (!walking) {
      routeMarkers(path, scene, (p, turn) => {
        const number =
          labels.children[used++] ??
          labels.addChild(
            new Text({
              text: "",
              style: {
                fontFamily: "sans-serif",
                fontWeight: "bold",
                fontSize: 25,
                fill: ink,
              },
            }),
          );
        number.anchor.set(0.5);
        number.position.set(Math.round(p.x), Math.round(p.y));
        number.text = String(turn);
        number.visible = true;
      });
      const pose = actor(view, view.stack.at);
      hero.position.set(Math.round(pose.x), Math.round(pose.y));
      hero.scale.set(pose.scale);
    }
    for (let i = used; i < labels.children.length; i++)
      labels.children[i].visible = false;
    previous = scene;
    app.render();
  }
  function drawWalkFrame(from: number, to: number, fraction: number) {
    const view = previous!.view;
    const a = actor(view, from),
      b = actor(view, to);
    function interpolate(start: number, end: number) {
      return start + (end - start) * fraction;
    }
    hero.position.set(
      Math.round(interpolate(a.x, b.x)),
      Math.round(interpolate(a.y, b.y)),
    );
    hero.scale.set(interpolate(a.scale, b.scale));
    app.render();
  }
  function destroyTextures() {
    ground.texture.destroy(true);
    token.texture.destroy(true);
  }
  return { world, update, drawWalkFrame, destroyTextures };
}
