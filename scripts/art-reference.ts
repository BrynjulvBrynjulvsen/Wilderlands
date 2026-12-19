import type { Canvas } from "@napi-rs/canvas";
import { mkdir, writeFile } from "node:fs/promises";
import { harmonize } from "./palette";

export async function writeReference(
  scene: Canvas,
  density: number,
  treatment: "original" | "painted",
) {
  const directory = "art/reference";
  await mkdir(directory, { recursive: true });
  const name = treatment === "original" ? "current" : "balanced";
  await writeFile(
    directory + "/" + name + "-" + density + ".png",
    scene.toBuffer("image/png"),
  );
  // Strict art repeats the same logical pixels at both screen densities.
  if (treatment === "original" && density === 1)
    await writeFile(
      directory + "/strict.png",
      harmonize(scene, 1).toBuffer("image/png"),
    );
}
