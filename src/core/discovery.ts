export interface Site {
  id: string;
  at: number;
  kind: "mine" | "lair" | "observatory";
  name: string;
  condition: string;
  finding: string;
}

export interface SiteReport extends Omit<Site, "finding"> {
  discoveredTurn: number;
  lastSeenTurn: number;
  visit?: { turn: number; heroId: string; finding: string };
}

export type DiscoveryFact =
  | { type: "discovered"; siteId: string }
  | { type: "investigated"; siteId: string; heroId: string };

interface Observation {
  sites: readonly Site[];
  reports: readonly SiteReport[];
  visible: ReadonlySet<number>;
  hero: number;
  heroId: string;
  turn: number;
}

// Preserve discovery order. Never refresh an old report from an unseen site.
export function observeSites({
  sites,
  reports,
  visible,
  hero,
  heroId,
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
      kind: site.kind,
      name: site.name,
      condition: site.condition,
      discoveredTurn: previous?.discoveredTurn ?? turn,
      lastSeenTurn: turn,
      visit: previous?.visit,
    };
    if (site.at === hero && !report.visit) {
      report.visit = { turn, heroId, finding: site.finding };
      facts.push({ type: "investigated", siteId: site.id, heroId });
    }
    updated.set(site.id, report);
  }
  return { reports: [...updated.values()], facts };
}
