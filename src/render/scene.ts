import { Application, Container, Graphics, Sprite, Texture } from "pixi.js";
import { x, y, type View, type Terrain } from "../core/valley";
import type { Route } from "../core/movement";
import { tilePixels } from "./camera";
import { ground, landmarkMarker, marker } from "./markers";

export interface Scene {
  view: View;
  route: Route | null;
  hover: number | null;
  selected: boolean;
  inspected?: number | null;
}

function positionOnTile(sprite: Container, tileId: number) {
  sprite.position.set(x(tileId) * tilePixels, y(tileId) * tilePixels);
}

function drawRoute(path: Graphics, view: View, route: Route) {
  let fromX = tileCenter(x(view.hero));
  let fromY = tileCenter(y(view.hero));
  for (const step of route.steps) {
    const toX = tileCenter(x(step.at));
    const toY = tileCenter(y(step.at));
    const color = step.turn === view.turn ? 0xffdf88 : 0xd8f4f0;
    path
      .moveTo(fromX, fromY)
      .lineTo(toX, toY)
      .stroke({ color: 0x14252a, width: 6 });
    path.moveTo(fromX, fromY).lineTo(toX, toY).stroke({ color, width: 2 });
    path.circle(toX, toY, 5).fill(color).stroke({ color: 0x14252a, width: 2 });
    fromX = toX;
    fromY = toY;
  }
  path.circle(fromX, fromY, 13).stroke({ color: 0xffffff, width: 3 });
}

function tileCenter(coordinate: number) {
  return coordinate * tilePixels + tilePixels / 2;
}

function drawOverlay(
  path: Graphics,
  { view, selected, route, hover, inspected }: Scene,
) {
  path.clear();
  if (selected)
    path
      .roundRect(
        x(view.hero) * tilePixels + 1,
        y(view.hero) * tilePixels + 1,
        46,
        46,
        6,
      )
      .stroke({ color: 0xffdc82, width: 3 });

  if (route) drawRoute(path, view, route);
  const highlight = hover ?? inspected;
  if (highlight != null)
    path
      .rect(
        x(highlight) * tilePixels + 2,
        y(highlight) * tilePixels + 2,
        44,
        44,
      )
      .stroke({ color: 0xffffff, width: 2 });
}

export function createSceneLayers(app: Application, initial: Scene) {
  const world = app.stage.addChild(new Container());
  const textures = new Map<string, Texture>();
  const cells = initial.view.terrain.map(() => world.addChild(new Sprite()));
  const fortress = world.addChild(marker("fortress"));
  const landmarks = world.addChild(new Container());
  const siteMarkers = new Map<string, Graphics>();
  const path = world.addChild(new Graphics());
  const hero = world.addChild(marker("hero"));

  function terrainTexture(terrain: Terrain | null, tileId: number) {
    const variant = terrain
      ? (x(tileId) * 13 + y(tileId) * 17 + tileId * tileId) % 4
      : 0;
    const key = terrain + String(variant);
    let texture = textures.get(key);
    if (!texture) {
      const art = ground(terrain, variant);
      texture = app.renderer.generateTexture({
        target: art,
        resolution: 1,
      });
      texture.source.scaleMode = "nearest";
      textures.set(key, texture);
      art.destroy();
    }

    return texture;
  }

  function updateTerrain(view: View) {
    cells.forEach((sprite, tileId) => {
      const terrain = view.terrain[tileId];
      sprite.texture = terrainTexture(terrain, tileId);
      positionOnTile(sprite, tileId);
      const remembered = terrain !== null && !view.visible.has(tileId);
      sprite.tint = remembered ? 0x849499 : 0xffffff;
    });
    positionOnTile(fortress, view.fortress);
  }

  function updateLandmarks(view: View) {
    for (const report of view.reports) {
      let graphic = siteMarkers.get(report.id);
      if (!graphic) {
        graphic = landmarks.addChild(landmarkMarker(report.kind));
        positionOnTile(graphic, report.at);
        siteMarkers.set(report.id, graphic);
      }
      graphic.alpha = view.visible.has(report.at) ? 1 : 0.6;
      graphic.visible = view.hero !== report.at;
    }
  }

  let lastView: View | undefined;
  function update(scene: Scene, walking: boolean) {
    if (lastView !== scene.view) {
      updateTerrain(scene.view);
      updateLandmarks(scene.view);
    }
    lastView = scene.view;
    if (!walking) positionOnTile(hero, scene.view.hero);
    drawOverlay(path, scene);
    app.render();
  }

  function drawWalkFrame(from: number, to: number, fraction: number) {
    function interpolate(axis: typeof x) {
      return Math.round(
        tilePixels * (axis(from) + (axis(to) - axis(from)) * fraction),
      );
    }
    hero.position.set(interpolate(x), interpolate(y));
    app.render();
  }

  function destroyTextures() {
    textures.forEach((texture) => texture.destroy(true));
  }
  return { world, update, drawWalkFrame, destroyTextures };
}
