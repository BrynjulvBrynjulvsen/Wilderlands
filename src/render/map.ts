import { Application } from "pixi.js";
import { hexCenter, worldHeight, worldWidth } from "../core/hex";
import { pickTile, zoomAround, tilePixels } from "./camera";
import { type Scene } from "./scene";
import { playback, type Walk } from "../presentation/playback";
import { atlasUrl, currentArtMode } from "./study/art";
import { createHexLayers } from "./hex/scene";

export async function mount(
  host: HTMLElement,
  initial: Scene,
  actions: {
    hover: (at: number | null) => void;
    select: (at: number | null) => void;
    move: (at: number) => void;
    scale: (percent: number) => void;
  },
) {
  const mode = currentArtMode();
  const atlas = new Image();
  atlas.src = atlasUrl(mode === "placeholder" ? "study" : mode);
  await atlas.decode();
  const app = new Application();
  await app.init({
    width: host.clientWidth,
    height: host.clientHeight,
    resolution: window.devicePixelRatio,
    autoDensity: true,
    autoStart: false,
    background: 0x101920,
  });
  const canvas = app.canvas;
  host.append(canvas);

  const layers = createHexLayers(app, atlas);
  const { world } = layers;
  let scene = initial;
  let tileSize = tilePixels;
  world.scale.set(tileSize / 96);
  let frame = 0;
  let skipWalk: (() => void) | undefined;

  function update(next: Scene) {
    scene = next;
    layers.update(scene, Boolean(skipWalk));
  }

  function camera() {
    return { left: world.x, top: world.y, tileSize };
  }
  function pick(event: MouseEvent) {
    return pickTile({ x: event.offsetX, y: event.offsetY }, camera());
  }

  function pan(left: number, top: number) {
    // Keep the center of the viewport inside the valley.
    function clamp(origin: number, extent: number, pixels: number) {
      const midpoint = extent / 2;
      return Math.round(
        Math.min(
          midpoint,
          Math.max(midpoint - (pixels * tileSize) / 96, origin),
        ),
      );
    }
    world.position.set(
      clamp(left, app.screen.width, worldWidth),
      clamp(top, app.screen.height, worldHeight),
    );
    app.render();
  }
  function center(tileId = scene.view.stack.at) {
    pan(
      app.screen.width / 2 - (hexCenter(tileId).x * tileSize) / 96,
      app.screen.height / 2 - (hexCenter(tileId).y * tileSize) / 96,
    );
  }

  // The trial can pan and zoom without displacing the expedition on exit.
  function previewLocation(at: number) {
    const previous = camera();
    center(at);
    return () => {
      // Escape may close the trial before the pointer is released.
      drag = undefined;
      tileSize = previous.tileSize;
      world.scale.set(tileSize / 96);
      pan(previous.left, previous.top);
      actions.scale(Math.round((tileSize / tilePixels) * 100));
    };
  }

  function zoom(
    direction: number,
    anchor = { x: app.screen.width / 2, y: app.screen.height / 2 },
  ) {
    const nextSize = Math.max(24, Math.min(96, tileSize + direction * 12));
    const next = zoomAround(camera(), anchor, nextSize);
    tileSize = next.tileSize;
    world.scale.set(tileSize / 96);
    pan(next.left, next.top);
    actions.scale(Math.round((tileSize / tilePixels) * 100));
  }
  let drag:
    | {
        startX: number;
        startY: number;
        left: number;
        top: number;
        moved: boolean;
      }
    | undefined;
  canvas.onpointerdown = (event) => {
    if (event.button !== 0 || skipWalk) return;
    canvas.setPointerCapture(event.pointerId);
    drag = {
      startX: event.offsetX,
      startY: event.offsetY,
      left: world.x,
      top: world.y,
      moved: false,
    };
  };
  canvas.onpointermove = (event) => {
    if (skipWalk) return;
    if (drag) {
      const dx = event.offsetX - drag.startX,
        dy = event.offsetY - drag.startY;
      if (Math.hypot(dx, dy) > 3) drag.moved = true;
      if (drag.moved) pan(drag.left + dx, drag.top + dy);
    }
    actions.hover(pick(event));
  };
  canvas.onpointerup = (event) => {
    if (drag && !drag.moved && !skipWalk) actions.select(pick(event));
    drag = undefined;
  };
  canvas.onpointercancel = () => {
    drag = undefined;
  };
  canvas.onpointerleave = () => actions.hover(null);
  canvas.oncontextmenu = (event) => {
    event.preventDefault();
    const target = pick(event);
    if (!skipWalk && target !== null) actions.move(target);
  };
  canvas.onwheel = (event) => {
    event.preventDefault();
    if (skipWalk || drag) return;
    zoom(-Math.sign(event.deltaY), { x: event.offsetX, y: event.offsetY });
    actions.hover(pick(event));
  };
  const observer = new ResizeObserver(() => {
    const dx = host.clientWidth - app.screen.width,
      dy = host.clientHeight - app.screen.height;
    app.renderer.resize(host.clientWidth, host.clientHeight);
    pan(world.x + dx / 2, world.y + dy / 2);
  });
  observer.observe(host);
  function play(walk: Walk, done: () => void) {
    drag = undefined;
    const start = performance.now();
    const animation = playback(walk, layers.drawWalkFrame, () => {
      cancelAnimationFrame(frame);
      skipWalk = undefined;
      done();
    });
    skipWalk = animation.skip;
    function tick(time: number) {
      if (animation.advance(time - start)) frame = requestAnimationFrame(tick);
    }
    if (
      document.hidden ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      skipWalk();
    else frame = requestAnimationFrame(tick);
  }
  const skipWhenHidden = () => {
    if (document.hidden) skipWalk?.();
  };
  document.addEventListener("visibilitychange", skipWhenHidden);
  update(scene);
  center();
  return {
    update,
    previewLocation,
    zoom,
    center,
    play,
    skip: () => skipWalk?.(),
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", skipWhenHidden);
      app.destroy(true, { children: true });
      layers.destroyTextures();
    },
  };
}
