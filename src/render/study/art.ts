export type ArtMode = "study" | "forest" | "painted";

export function currentArtMode() {
  const art = new URLSearchParams(location.search).get("art");
  if (art === "study" || art === "forest" || art === "placeholder") return art;
  return "painted";
}

export function atlasUrl(mode: ArtMode) {
  return mode === "painted"
    ? new URL("./northvale-painted.png", import.meta.url).href
    : new URL("./northvale.png", import.meta.url).href;
}
