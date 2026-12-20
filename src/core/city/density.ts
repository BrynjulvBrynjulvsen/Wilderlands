import type { District, DistrictKind } from "./placement";

export const densities = ["low", "medium", "dense"] as const;
export type Density = (typeof densities)[number];
export const slotCount = { low: 1, medium: 2, dense: 3 } as const;
export const housing = {
  low: "cottages",
  medium: "terraces",
  dense: "tenements",
} as const;

export function isHousing(kind: DistrictKind) {
  return kind === "cottages" || kind === "terraces" || kind === "tenements";
}

// Older art fixtures omit density. Keep their established silhouettes.
export function defaultDensity(kind: DistrictKind): Density {
  if (kind === "cottages") return "low";
  if (kind === "tenements" || kind === "shops" || kind === "industry")
    return "dense";
  return "medium";
}
export function densityOf(district: Pick<District, "kind" | "density">) {
  return district.density ?? defaultDensity(district.kind);
}
export function buildingSlots(district: District) {
  return slotCount[densityOf(district)];
}
export function nextDensity(district: District): Density | null {
  const current = densityOf(district);
  if (current === "dense") return null;
  return current === "low" ? "medium" : "dense";
}
export function slotLimit(district: District) {
  const slots = buildingSlots(district);
  if (district.buildings.length < slots) return null;
  if (slots === 1) return "The building slot is full.";
  return slots === 2
    ? "Both building slots are full."
    : "All three building slots are full.";
}
