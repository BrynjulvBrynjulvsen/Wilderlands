// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { bindEndTurn } from "./keyboard";

function setup() {
  const button = document.createElement("button");
  document.body.append(button);
  const end = vi.fn();
  button.onclick = end;
  const dispose = bindEndTurn(button);
  return { button, end, dispose };
}

function enter(options: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key: "Enter",
    bubbles: true,
    cancelable: true,
    ...options,
  });
  document.activeElement!.dispatchEvent(event);
  return event.defaultPrevented;
}

afterEach(() => document.body.replaceChildren());

test("Enter activates End Turn once per press, including when focused", () => {
  const { button, end, dispose } = setup();
  try {
    expect(enter()).toBe(true);
    enter({ repeat: true });
    expect(end).toHaveBeenCalledTimes(1);
    button.focus();
    expect(enter()).toBe(true);
    expect(enter({ repeat: true })).toBe(true);
    expect(end).toHaveBeenCalledTimes(2);
  } finally {
    dispose();
  }
  enter();
  expect(end).toHaveBeenCalledTimes(2);
});

test("disabled turns, composition, modifiers and focused controls never advance the turn", () => {
  const { button, end, dispose } = setup();
  try {
    button.disabled = true;
    enter();
    button.disabled = false;
    for (const flag of [
      "isComposing",
      "altKey",
      "shiftKey",
      "ctrlKey",
      "metaKey",
    ])
      enter({ [flag]: true });
    for (const tag of ["button", "input", "textarea"]) {
      const control = document.createElement(tag);
      document.body.append(control);
      control.focus();
      expect(enter()).toBe(false);
    }
    expect(end).not.toHaveBeenCalled();
  } finally {
    dispose();
  }
});
