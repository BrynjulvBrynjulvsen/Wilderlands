import type { SiteReport } from "../core/discovery";
import { formatCoordinates } from "./TileInfo";

interface DiscoveriesProps {
  reports: readonly SiteReport[];
  inspected: number | null;
  busy: boolean;
  onInspect: (at: number) => void;
}

export function Discoveries({
  reports,
  inspected,
  busy,
  onInspect,
}: DiscoveriesProps) {
  return (
    <div className="discoveries">
      <small id="discoveries-title">Discoveries</small>
      <div
        className="discovery-list"
        role="group"
        aria-labelledby="discoveries-title"
      >
        {reports.map((report) => (
          <button
            key={report.id}
            disabled={busy}
            aria-pressed={inspected === report.at}
            onClick={() => onInspect(report.at)}
          >
            <span>{report.name}</span>
            <span>
              {report.visit ? "Visited" : "Sighted"} ·{" "}
              {formatCoordinates(report.at)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
