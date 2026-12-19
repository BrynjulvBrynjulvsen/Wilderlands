import { valley, snapshot } from "../core/valley";
import { resolve, type Command, type Fact } from "../core/movement";

type ReceiveResult = (facts: Fact[], error?: string) => void;
interface PendingCommand {
  command: Command;
  receive: ReceiveResult;
}

export function createSession(initial = valley()) {
  let game = initial;
  const queue: PendingCommand[] = [];
  let draining = false;

  function resolveAndNotify({ command, receive }: PendingCommand) {
    const result = resolve(game, command);
    game = result.state;
    receive(result.facts, result.error);
  }

  function dispatch(command: Command, receive: ReceiveResult) {
    queue.push({ command, receive });
    // A callback may dispatch again. Finish notifying it before resolving the next command.
    if (draining) return;
    draining = true;
    try {
      while (queue.length) resolveAndNotify(queue.shift()!);
    } finally {
      draining = false;
      queue.length = 0;
    }
  }

  return { view: () => snapshot(game), dispatch };
}
