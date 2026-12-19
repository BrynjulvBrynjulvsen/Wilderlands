import { knowledgeReturn, type InscriptionCopy } from "../core/knowledgeReturn";
import type { Stack } from "../core/units";

export function KnowledgeReturn({
  item,
  stack,
  fortress,
}: {
  item: InscriptionCopy;
  stack: Stack;
  fortress?: number;
}) {
  const status =
    fortress === undefined
      ? null
      : knowledgeReturn({ stack, fortress }, item.siteId);
  return (
    <div>
      <strong>Inscription copy</strong> · {item.origin} · Turn {item.turn}
      {status && (
        <div className="knowledge-return">
          {status === "atHome"
            ? "Copy at Highkeep"
            : "Bring the copy to Highkeep"}
        </div>
      )}
    </div>
  );
}
