import { planWoodlandBuildings, managedStands } from "./study/city/woodland";
import { planNeighborhoods } from "./study/city/neighborhoods";
import { Application, Container, Graphics, Sprite, Texture } from "pixi.js";
import { x, y, type View, type Terrain } from "../core/valley";
import type { DistrictPreview } from "../core/city/placement";
import { drawRoads, sameRoads } from "./study/roads";
import {
  planMarkets,
  type CityYard,
  type DistrictBuilding,
} from "./study/city/structures";
import { planFarms } from "./study/city/farms";
import { drawCityPaths } from "./study/city/paths";
import { drawDistrict } from "./study/city/overlay";
import type { SupplyPreview } from "../core/supply";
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
  towerOffset,
  type Detail,
} from "./study/landscape";

export interface Scene {
  grid?: boolean;
  view: View;
  district?: DistrictPreview | null;
  supply?: SupplyPreview | null;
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

function drawSupply(layer: Graphics, plan: Scene["supply"]) {
  layer.clear();
  if (!plan) return;
  const ink = 0x251c20;
  const coral = 0xff8864;
  for (const at of plan.roads) {
    layer
      .roundRect(tileCenter(x(at)) - 5, tileCenter(y(at)) - 5, 10, 10, 3)
      .fill(0x72ffce)
      .stroke({ color: ink, width: 2 });
  }
  for (let index = 1; index < plan.path.length; index++) {
    const from = plan.path[index - 1];
    const to = plan.path[index];
    const dx = x(to) - x(from);
    const dy = y(to) - y(from);
    const startX = tileCenter(x(from));
    const startY = tileCenter(y(from));
    const begin = index === 1 ? 16 : 0;
    const end = index === plan.path.length - 1 ? tilePixels - 16 : tilePixels;
    const color = plan.roads.has(to) ? 0x72ffce : 0xffdc83;
    const dotted = plan.uncertain.has(from) || plan.uncertain.has(to);
    if (dotted) {
      for (let offset = begin; offset < end; offset += 8) {
        layer
          .circle(startX + dx * offset, startY + dy * offset, 3)
          .fill(color)
          .stroke({ color: ink, width: 2 });
      }
    } else {
      for (const [width, strokeColor] of [
        [6, ink],
        [3, color],
      ]) {
        layer
          .moveTo(startX + dx * begin, startY + dy * begin)
          .lineTo(startX + dx * end, startY + dy * end)
          .stroke({ width, color: strokeColor });
      }
    }
  }
  for (const at of plan.waypoints) {
    const centerX = tileCenter(x(at)),
      centerY = tileCenter(y(at));
    layer
      .poly([
        centerX,
        centerY - 9,
        centerX + 9,
        centerY,
        centerX,
        centerY + 9,
        centerX - 9,
        centerY,
      ])
      .fill(0xffdf88)
      .stroke({ color: ink, width: 3 });
  }
  for (const at of plan.exposed) {
    layer
      .roundRect(
        x(at) * tilePixels + 3,
        y(at) * tilePixels + 3,
        tilePixels - 6,
        tilePixels - 6,
        10,
      )
      .fill({ color: coral, alpha: 0.24 })
      .stroke({ color: ink, width: 6 });
    layer
      .roundRect(
        x(at) * tilePixels + 3,
        y(at) * tilePixels + 3,
        tilePixels - 6,
        tilePixels - 6,
        10,
      )
      .stroke({ color: coral, width: 3 });
  }
  for (const threat of plan.threats) {
    layer
      .circle(tileCenter(x(threat.at)), tileCenter(y(threat.at)), 23)
      .stroke({ color: ink, width: 5 });
    layer
      .circle(tileCenter(x(threat.at)), tileCenter(y(threat.at)), 23)
      .stroke({ color: coral, width: 2 });
  }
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
  const fields = world.addChild(new Container<Sprite>());
  const yards = world.addChild(new Container<Sprite>());
  const paths = world.addChild(new Graphics());
  // Crops and paving continue up to the verges. Keep both wheel tracks readable.
  const roads = world.addChild(new Graphics());
  const relief = world.addChild(new Container<Sprite>());
  const districtBuildings = world.addChild(new Container<Sprite>());
  const fog = world.addChild(new Container<Sprite>());
  const domain = createDomainLayer();
  world.addChild(domain.layer);
  const fortress = world.addChild(
    atlas?.sprite("fortress") ?? marker("fortress"),
  );
  const placeholders = world.addChild(new Container<Graphics>());
  const landmarks = world.addChild(new Container());
  const siteMarkers = new Map<string, Graphics | Sprite>();
  const districtLayer = world.addChild(new Graphics());
  const path = world.addChild(new Graphics());
  // The route crosses Highkeep but passes behind reported sites. Nearby
  // treetops may overlap a facade. Vaelith must stay visible throughout a walk.
  if (atlas) world.swapChildren(path, landmarks);
  const towers = world.addChild(new Container<Sprite | Graphics>());
  const foregroundTerrain = world.addChild(new Container<Sprite>());
  const supplyTrail = world.addChild(new Graphics());
  const warning = world.addChild(new Graphics());
  const hero = world.addChild(atlas?.sprite("hero") ?? marker("hero"));
  // Only the placeholder rune belongs above the hero.
  if (!atlas) world.setChildIndex(towers, world.getChildIndex(hero));
  const changes = world.addChild(new Graphics());

  function updatePlaceholders(view: View) {
    for (const graphic of placeholders.children) graphic.visible = false;
    view.city.districts.forEach(({ at, kind }, index) => {
      if (!view.terrain[at]) return;
      const graphic =
        placeholders.children[index] ?? placeholders.addChild(new Graphics());
      graphic
        .clear()
        .rect(8, 14, 32, 24)
        .fill(kind === "farm" ? 0xbcc664 : 0xd98a60);
      positionOnTile(graphic, at);
      graphic.tint = view.visible.has(at) ? 0xffffff : 0xabb4ba;
      graphic.visible = true;
    });
  }

  function updateWardstones(view: View) {
    const { wardstones } = view;
    for (const graphic of towers.children) graphic.visible = false;
    wardstones.forEach((wardstone, index) => {
      const stone =
        towers.children[index] ??
        towers.addChild(atlas?.sprite("wardstone") ?? new Graphics());
      stone.visible = true;
      if (stone instanceof Graphics) return drawStone(stone, wardstone);
      if (!atlas) return;
      positionOnTile(stone, wardstone.at);
      stone.x += towerOffset(view, wardstone.at);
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

  let details: Detail[] = [];
  function planRelief(view: View, atlas: StudyAtlas) {
    const { crowns, glades } = planForest(view, managedStands(view));
    for (const at of glades) cells[at].texture = atlas.texture("glade");
    details = crowns.concat(planHighlands(view));
  }

  function updateRelief(view: View, atlas: StudyAtlas) {
    const farms = planFarms(view);
    farms.fields.forEach((plot, index) => {
      const sprite = fields.children[index] ?? fields.addChild(new Sprite());
      sprite.texture = atlas.fieldTexture(plot);
      sprite.tint = !atlas.connected && plot.remembered ? 0x849499 : 0xffffff;
      sprite.position.set(plot.left, plot.top);
      sprite.visible = true;
    });
    for (
      let index = farms.fields.length;
      index < fields.children.length;
      index++
    )
      fields.children[index].visible = false;
    const markets = planMarkets(view);
    const urban = planNeighborhoods(view);
    drawDetails(yards, markets.yards.concat(urban.yards), atlas);
    const buildings = farms.buildings.concat(
      markets.buildings,
      urban.buildings,
      planWoodlandBuildings(view),
    );
    drawDetails(districtBuildings, buildings, atlas);
    if (!atlas.connected) return;
    const { background, foreground } = planForeground(view, details, buildings);
    drawDetails(relief, background, atlas);
    drawDetails(foregroundTerrain, foreground, atlas);
  }

  function drawDetails(
    layer: Container<Sprite>,
    details: readonly (Detail | DistrictBuilding | CityYard)[],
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
      sprite.scale.set(detail.diameter / sprite.texture.width);
      if (detail.mirrored) sprite.scale.x *= -1;
      sprite.tint =
        (layer === foregroundTerrain || !atlas.connected) && detail.remembered
          ? 0x849499
          : 0xffffff;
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
      planRelief(view, atlas);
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

  let lastDistrict: Scene["district"];
  let lastSupply: Scene["supply"];
  let lastRoadMap: View | undefined;
  let lastView: View | undefined;
  let lastPreview: WardPreview | null = null;
  function update(scene: Scene, walking: boolean) {
    if (lastView !== scene.view) updateLandmarks(scene.view);
    const preview = scene.preview ?? null;
    const districtChanged = lastDistrict !== scene.district;
    const base = preview?.after ?? scene.view;
    const fieldChanged = lastView !== scene.view || preview !== lastPreview;
    if (fieldChanged || districtChanged) {
      // A prospect needs the same foundation and tree clearance as the completed building.
      const plan = scene.district;
      let field = plan?.afterRoads
        ? { ...base, roads: plan.afterRoads }
        : plan?.after
          ? { ...base, city: plan.after }
          : base;
      if (plan?.clearsForest) {
        const terrain = field.terrain.slice();
        terrain[plan.at] = field.ground[plan.at];
        field = { ...field, terrain };
      }
      // Extending a road onto meadow can also open an adjacent forest arm.
      const forestPreview = (proposal: Scene["district"]) =>
        proposal &&
        (proposal.afterRoads !== undefined ||
          scene.view.terrain[proposal.at] === "Forest");
      if (
        lastView !== scene.view ||
        (districtChanged &&
          (forestPreview(plan) || forestPreview(lastDistrict)))
      )
        updateTerrain(field);
      if (!sameRoads(lastRoadMap, field)) {
        drawRoads(roads, field);
        lastRoadMap = field;
      }
      if (lastView !== scene.view || districtChanged) {
        if (atlas)
          drawCityPaths(paths, field, atlas.connected ? "connected" : "study");
        else updatePlaceholders(field);
      }
      const previous = lastPreview?.after ?? lastView;
      const placementChanged =
        !previous ||
        previous.wardstones.length !== field.wardstones.length ||
        field.wardstones.some(
          (stone, index) => stone.at !== previous.wardstones[index].at,
        );
      if (
        atlas &&
        (lastView !== scene.view || districtChanged || placementChanged)
      )
        updateRelief(field, atlas);
      updateWardstones(field);
      drawChanges(changes, preview);
    }
    lastPreview = preview;
    if (scene.showDomain && (!domain.layer.visible || fieldChanged))
      domain.draw(base);
    domain.layer.visible = !!scene.showDomain;
    if (districtChanged) {
      drawDistrict(districtLayer, scene.district ?? null);
      lastDistrict = scene.district;
    }
    if (lastSupply !== scene.supply) {
      drawSupply(supplyTrail, scene.supply);
      lastSupply = scene.supply;
    }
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
