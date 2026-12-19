export function bindEndTurn(button: HTMLButtonElement) {
  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.defaultPrevented) return;
    // Leave Enter to focused controls such as Continue and Skip walk.
    if (event.target !== document.body && event.target !== button) return;

    // Suppress native button activation too, including repeated keydown events.
    event.preventDefault();
    if (
      event.repeat ||
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      button.disabled
    )
      return;
    button.click();
  }

  document.addEventListener("keydown", onKeyDown);
  return () => document.removeEventListener("keydown", onKeyDown);
}
