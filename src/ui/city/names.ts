import type { Density } from "../../core/city/density";
import type { ProjectKind } from "../../core/city/placement";

export function districtName(kind: ProjectKind) {
  return kind[0].toUpperCase() + kind.slice(1);
}

export const densityName: Record<Density, string> = {
  low: "Low",
  medium: "Medium",
  dense: "Dense",
};
