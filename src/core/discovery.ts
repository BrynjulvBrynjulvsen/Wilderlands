import { copyInscription } from "./knowledgeReturn";
import type { Stack } from "./units";

export const earthNode = { strength: 3, output: 6 } as const;

type SiteState =
  | { kind: "node"; condition: "guarded" | "cleared" }
  | { kind: "mine"; condition: "abandoned"; oreLimit: number }
  | {
      kind: "lair";
      threatRange: number;
      occupation: "occupied" | "empty" | "cleared";
    }
  | { kind: "observatory"; condition: "sealed" };

type VisibleSite = SiteState & {
  id: string;
  at: number;
  name: string;
};

export type Site = VisibleSite & { finding: string } & (
    | { kind: "mine" | "observatory" }
    | { kind: "node"; defenders: string }
    | {
        kind: "lair";
        defenders: string;
        treasure: string;
        firstClearedTurn?: number;
      }
  );

export type SiteReport = VisibleSite & {
  discoveredTurn: number;
  lastSeenTurn: number;
  copiedTurn?: number;
  visit?: { turn: number; stackId: string; finding: string };
};

export function isGuardedSite(site: SiteState) {
  if (site.kind === "node") return site.condition === "guarded";
  return site.kind === "lair" && site.occupation === "occupied";
}

// Copy only observable fields. In particular, sight alone never reveals a finding.
function observedState(site: Site): SiteState {
  switch (site.kind) {
    case "lair":
      return {
        kind: "lair",
        threatRange: site.threatRange,
        occupation: site.occupation,
      };
    case "node":
      return { kind: "node", condition: site.condition };
    case "mine":
      return {
        kind: "mine",
        condition: site.condition,
        oreLimit: site.oreLimit,
      };
    case "observatory":
      return { kind: "observatory", condition: site.condition };
  }
}

export type DiscoveryFact =
  | { type: "discovered"; siteId: string }
  | { type: "investigated"; siteId: string; stackId: string };

interface Observation {
  sites: readonly Site[];
  reports: readonly SiteReport[];
  visible: ReadonlySet<number>;
  stack: Stack;
  turn: number;
}

// Preserve discovery order. Never refresh an old report from an unseen site.
export function observeSites({
  sites,
  reports,
  visible,
  stack,
  turn,
}: Observation) {
  const updated = new Map(reports.map((report) => [report.id, report]));
  const facts: DiscoveryFact[] = [];
  for (const site of sites) {
    if (!visible.has(site.at)) continue;
    const previous = updated.get(site.id);
    if (!previous) facts.push({ type: "discovered", siteId: site.id });
    const report: SiteReport = {
      id: site.id,
      at: site.at,
      ...observedState(site),
      name: site.name,
      discoveredTurn: previous?.discoveredTurn ?? turn,
      lastSeenTurn: turn,
      visit: previous?.visit,
    };
    if (site.at === stack.at && !report.visit) {
      report.visit = { turn, stackId: stack.id, finding: site.finding };
      facts.push({ type: "investigated", siteId: site.id, stackId: stack.id });
    }
    // Keep the one-time claim independent of the first visit and current roster.
    if (previous?.copiedTurn !== undefined)
      report.copiedTurn = previous.copiedTurn;
    else if (site.kind === "observatory" && site.at === stack.at) {
      const equipped = copyInscription(stack, {
        kind: "inscription",
        siteId: site.id,
        origin: site.name,
        turn,
      });
      if (equipped) {
        report.copiedTurn = turn;
        stack = equipped;
      }
    }
    updated.set(site.id, report);
  }
  return { stack, reports: [...updated.values()], facts };
}
