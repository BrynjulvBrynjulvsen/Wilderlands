import type { Stack } from "./units";

export interface InscriptionCopy {
  readonly kind: "inscription";
  readonly siteId: string;
  readonly origin: string;
  readonly turn: number;
}

export function copyInscription(
  stack: Stack,
  item: InscriptionCopy,
): Stack | null {
  const bearer = stack.units.find(
    (unit) => unit.kind === "hero" && unit.hp > 0,
  );
  if (!bearer) return null;
  return {
    ...stack,
    units: stack.units.map((unit) =>
      unit === bearer
        ? { ...unit, inventory: [...(unit.inventory ?? []), item] }
        : unit,
    ),
  };
}

export function knowledgeReturn(
  { stack, fortress }: { stack: Stack; fortress: number },
  siteId: string,
) {
  const bearer = stack.units.find((unit) =>
    unit.inventory?.some((item) => item.siteId === siteId),
  );
  if (!bearer) return null;
  return stack.at === fortress ? "atHome" : "away";
}
