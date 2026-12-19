import type { SiteReport } from "../core/discovery";
import { knowledgeReturn } from "../core/knowledgeReturn";
import type { View } from "../core/valley";

interface KnowledgeReturnProps {
  view: View;
  report: SiteReport;
}

export function KnowledgeReturn({ view, report }: KnowledgeReturnProps) {
  const status = knowledgeReturn(view, report);
  if (!status) return null;

  return (
    <span className="knowledge-return">
      {status === "atHome" ? "Copy at Highkeep" : "Bring the copy to Highkeep"}
    </span>
  );
}
