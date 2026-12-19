import { test, expect } from "vitest";
import { createSession } from "../session/session";
import { tile } from "../core/valley";
import { moves, playback } from "./playback";

test("skipping halfway or finishing after suspension publishes the same snapshot once", () => {
  function run(mode: "skip" | "suspend") {
    const session = createSession();
    const views: ReturnType<typeof session.view>[] = [];
    session.dispatch(
      { type: "move", stackId: session.view().stack.id, to: tile(18, 16) },
      (facts) => {
        const sequence = playback(
          moves(facts),
          () => {},
          () => views.push(session.view()),
        );
        expect(sequence.advance(330)).toBe(true);
        if (mode === "skip") sequence.skip();
        expect(sequence.advance(60000)).toBe(false);
        sequence.skip();
      },
    );
    expect(views).toHaveLength(1);
    return views[0];
  }
  expect(run("skip")).toEqual(run("suspend"));
});
