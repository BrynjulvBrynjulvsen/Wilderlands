import { Application, Container, Graphics, Sprite, Texture } from "pixi.js";
import { x, y, type View, type Terrain } from "../core/valley";
import type { Route } from "../core/movement";
import type { WardPreview } from "../core/wardstone";
import { drawChanges, drawStone } from "./wardstone";
import { createDomainLayer } from "./domain";
import { tilePixels } from "./camera";
import { ground, landmarkMarker, marker } from "./markers";
import { bankShape, quarters, type StudyAtlas } from "./study/atlas";
import { planForest } from "./study/forest";
import { visibilityAt, visibility, veilShape } from "./study/fog";
import {
  isNodeRidge,
  planHighlands,
  planGroundPatches,
  planForeground,
  type Detail,
} from "./study/landscape";

export interface Scene {
  view: View;
  route: Route | null;
  hover: number | null;
  selected: boolean;
  showDomain?: boolean;
  preview?: WardPreview | null;
  inspected?: number | null;
}

function positionOnTile(sprite: Container, tileId: number) {
  sprite.position.set(x(tileId) * tilePixels, y(tileId) * tilePixels);
}

function drawRoute(path: Graphics, view: View, route: Route) {
  let fromX = tileCenter(x(view.stack.at));
  let fromY = tileCenter(y(view.stack.at));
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

// Mark the crossing above both terrain and buildings, leaving the site visible.
function drawWarning(marker: Graphics, route: Route | null) {
  marker.clear();
  if (!route?.warning) return;
  const { approach, report } = route.warning;
  const centerX = (tileCenter(x(approach)) + tileCenter(x(report.at))) / 2;
  const centerY = (tileCenter(y(approach)) + tileCenter(y(report.at))) / 2;
  marker.position.set(centerX, centerY);
  marker
    .poly([0, -13, 13, 0, 0, 13, -13, 0])
    .fill(0x942f21)
    .stroke({ color: 0x271918, width: 5 })
    .stroke({ color: 0xffdc91, width: 2 });
  marker.rect(-1.5, -7, 3, 8).rect(-1.5, 3, 3, 3).fill(0xfff4ce);
}

function drawOverlay(
  path: Graphics,
  { view, selected, route, hover, inspected }: Scene,
) {
  path.clear();
  if (selected)
    path
      .roundRect(
        x(view.stack.at) * tilePixels + 1,
        y(view.stack.at) * tilePixels + 1,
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

export function createSceneLayers(
  app: Application,
  initial: Scene,
  atlas?: StudyAtlas,
) {
  const world = app.stage.addChild(new Container());
  const textures = new Map<string, Texture>();
  const cells = initial.view.terrain.map(() => world.addChild(new Sprite()));
  const soil = world.addChild(new Container<Sprite>());
  const banks = world.addChild(new Container<Sprite>());
  const relief = world.addChild(new Container<Sprite>());
  const fog = world.addChild(new Container<Sprite>());
  const domain = createDomainLayer();
  world.addChild(domain.layer);
  const fortress = world.addChild(
    atlas?.sprite("fortress") ?? marker("fortress"),
  );
  const landmarks = world.addChild(new Container());
  const siteMarkers = new Map<string, Graphics | Sprite>();
  const path = world.addChild(new Graphics());
  // The route crosses Highkeep but passes behind reported sites. Nearby
  // treetops may overlap a facade. Vaelith must stay visible throughout a walk.
  if (atlas) world.swapChildren(path, landmarks);
  const towers = world.addChild(new Container<Sprite | Graphics>());
  const foregroundTrees = world.addChild(new Container<Sprite>());
  const warning = world.addChild(new Graphics());
  const hero = world.addChild(atlas?.sprite("hero") ?? marker("hero"));
  // Only the placeholder rune belongs above the hero.
  if (!atlas) world.setChildIndex(towers, world.getChildIndex(hero));
  const changes = world.addChild(new Graphics());

  function updateWardstones({ wardstones, fortress, reports }: View) {
    for (const graphic of towers.children) graphic.visible = false;
    wardstones.forEach((wardstone, index) => {
      const stone =
        towers.children[index] ??
        towers.addChild(atlas?.sprite("wardstone") ?? new Graphics());
      stone.visible = true;
      if (stone instanceof Graphics) return drawStone(stone, wardstone);
      if (!atlas) return;
      positionOnTile(stone, wardstone.at);
      // Flank entrances and keep the beacon visible above the expedition.
      const sharesSite =
        wardstone.at === fortress ||
        reports.some((report) => report.at === wardstone.at);
      if (!sharesSite) stone.x += 5;
      stone.texture = atlas.texture(
        wardstone.status === "active" ? "wardstone" : "wardstoneDisabled",
      );
    });
  }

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

  function updateSoil(view: View, atlas: StudyAtlas) {
    const patches = planGroundPatches(view);
    patches.forEach((patch, index) => {
      const sprite = soil.children[index] ?? soil.addChild(new Sprite());
      sprite.visible = true;
      sprite.texture = atlas.texture(patch.frame);
      sprite.position.set(
        patch.centerX - tilePixels / 2,
        patch.centerY - tilePixels / 2,
      );
    });
    for (let index = patches.length; index < soil.children.length; index++)
      soil.children[index].visible = false;
  }

  function updateBanks(view: View, atlas: StudyAtlas) {
    let used = 0;
    view.terrain.forEach((ground, at) => {
      if (ground !== "River") return;
      quarters.forEach((quarter, index) => {
        const shape = bankShape(view, at, quarter);

        const sprite = banks.children[used] ?? banks.addChild(new Sprite());
        used++;
        sprite.visible = true;
        sprite.texture = atlas.bankTexture(at, shape, index);
        sprite.position.set(
          x(at) * tilePixels + (quarter.dx > 0 ? tilePixels / 2 : 0),
          y(at) * tilePixels + (quarter.dy > 0 ? tilePixels / 2 : 0),
        );
      });
    });
    for (let index = used; index < banks.children.length; index++)
      banks.children[index].visible = false;
  }

  function updateRelief(view: View, atlas: StudyAtlas) {
    const { crowns, glades } = planForest(view);
    for (const at of glades) cells[at].texture = atlas.texture("glade");
    // Sort once per new view. Both passes reuse sprites during camera and hover updates.
    const details = crowns.concat(planHighlands(view));
    // Keep the mineral seam above foothills and impassable snowcaps above both.
    function reliefOrder(detail: Detail) {
      if (detail.frame === "summit") return 2;
      if (detail.frame === "node") return 1;
      return 0;
    }
    details.sort(
      (back, front) =>
        reliefOrder(back) - reliefOrder(front) || back.centerY - front.centerY,
    );
    const { background, foreground } = planForeground(view, details);
    drawDetails(relief, background, atlas);
    drawDetails(foregroundTrees, foreground, atlas);
  }

  function drawDetails(
    layer: Container<Sprite>,
    details: Detail[],
    atlas: StudyAtlas,
  ) {
    details.forEach((detail, index) => {
      const sprite = layer.children[index] ?? layer.addChild(new Sprite());
      sprite.visible = true;
      sprite.texture = atlas.texture(detail.frame);
      sprite.position.set(
        detail.centerX +
          (detail.mirrored ? detail.diameter : 0) -
          Math.floor(detail.diameter / 2),
        detail.centerY - Math.floor(detail.diameter / 2),
      );
      sprite.scale.set(detail.diameter / tilePixels);
      if (detail.mirrored) sprite.scale.x *= -1;
      sprite.tint =
        layer === foregroundTrees && detail.remembered ? 0x849499 : 0xffffff;
    });
    for (let index = details.length; index < layer.children.length; index++)
      layer.children[index].visible = false;
  }

  function updateFog(view: View, atlas: StudyAtlas) {
    let used = 0;
    function place(texture: Texture, left: number, top: number, alpha: number) {
      const sprite = fog.children[used] ?? fog.addChild(new Sprite());
      used++;
      sprite.visible = true;
      sprite.texture = texture;
      sprite.position.set(left, top);
      sprite.alpha = alpha;
    }
    const memoryOpacity = 0.45;
    view.terrain.forEach((ground, at) => {
      if (ground === null) return; // Already opaque in the base layer.
      const left = x(at) * tilePixels;
      const top = y(at) * tilePixels;
      const remembered = visibilityAt(view, at) === visibility.remembered;
      if (remembered)
        place(atlas.texture("veil-solid"), left, top, memoryOpacity);
      quarters.forEach((quarter, index) => {
        const edgeX = left + (quarter.dx > 0 ? tilePixels / 2 : 0);
        const edgeY = top + (quarter.dy > 0 ? tilePixels / 2 : 0);
        const unknown = veilShape(view, at, quarter, visibility.unknown);
        if (!remembered) {
          const memory = veilShape(view, at, quarter, visibility.remembered);
          // Identical opaque dots would hide the entire memory pass.
          if (memory && memory !== unknown)
            place(
              atlas.texture("veil-" + memory + "-" + index),
              edgeX,
              edgeY,
              memoryOpacity,
            );
        }
        if (unknown)
          place(
            atlas.texture("veil-" + unknown + "-" + index),
            edgeX,
            edgeY,
            1,
          );
      });
    });
    for (let index = used; index < fog.children.length; index++)
      fog.children[index].visible = false;
  }

  function updateTerrain(view: View) {
    cells.forEach((sprite, tileId) => {
      const terrain = view.terrain[tileId];
      sprite.texture =
        atlas?.terrain(view, tileId) ?? terrainTexture(terrain, tileId);
      positionOnTile(sprite, tileId);
      const remembered = terrain !== null && !view.visible.has(tileId);
      sprite.tint = remembered && !atlas?.connected ? 0x849499 : 0xffffff;
    });
    if (atlas?.connected) {
      updateSoil(view, atlas);
      updateBanks(view, atlas);
      updateRelief(view, atlas);
      updateFog(view, atlas);
    }
    positionOnTile(fortress, view.fortress);
  }

  function updateLandmarks(view: View) {
    // A fresh snapshot may know fewer sites than the previous one.
    for (const graphic of siteMarkers.values()) graphic.visible = false;
    for (const report of view.reports) {
      // A mineral ridge is already in the relief pass, below foothills and fog.
      if (atlas?.connected && isNodeRidge(view, report)) continue;
      let graphic = siteMarkers.get(report.id);
      if (!graphic) {
        graphic = landmarks.addChild(
          atlas?.sprite(report.kind) ?? landmarkMarker(report.kind),
        );
        siteMarkers.set(report.id, graphic);
      }
      positionOnTile(graphic, report.at);
      const remembered = !view.visible.has(report.at);
      // Dim the illustration without letting branches show through its walls.
      if (atlas) graphic.tint = remembered ? 0xabb4ba : 0xffffff;
      else graphic.alpha = remembered ? 0.6 : 1;
      // Only the hero moves during playback. Leave the site beneath her
      // so each step away immediately uncovers the building.
      graphic.visible = true;
    }
  }

  let lastView: View | undefined;
  let lastPreview: WardPreview | null = null;
  function update(scene: Scene, walking: boolean) {
    if (lastView !== scene.view) {
      updateTerrain(scene.view);
      updateLandmarks(scene.view);
    }
    const preview = scene.preview ?? null;
    const field = preview?.after ?? scene.view;
    const fieldChanged = lastView !== scene.view || preview !== lastPreview;
    if (fieldChanged) {
      updateWardstones(field);
      drawChanges(changes, preview);
    }
    lastPreview = preview;
    if (scene.showDomain && (!domain.layer.visible || fieldChanged))
      domain.draw(field);
    domain.layer.visible = !!scene.showDomain;
    lastView = scene.view;
    if (!walking) positionOnTile(hero, scene.view.stack.at);
    drawOverlay(path, scene);
    drawWarning(warning, walking ? null : scene.route);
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
    domain.destroy();
    atlas?.destroy();
    textures.forEach((texture) => texture.destroy(true));
  }
  return { world, update, drawWalkFrame, destroyTextures };
}
