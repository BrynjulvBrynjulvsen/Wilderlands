import type { SiteReport } from "./discovery";
import type { View } from "./valley";

export function knowledgeReturn(
  { stack, fortress }: View,
  report: SiteReport | undefined,
) {
  if (report?.kind !== "observatory" || !report.visit) return null;

  // The copy stays with the visiting stack, even after crossing Highkeep.
  const visitorAtHome =
    report.visit.stackId === stack.id && stack.at === fortress;
  return visitorAtHome ? "atHome" : "away";
}
