import type { ProjectKind } from "../../core/city/placement";

export function districtName(kind: ProjectKind) {
  return kind[0].toUpperCase() + kind.slice(1);
}
