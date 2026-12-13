import type { Input } from "./simulation";

export type Action = keyof Input;

export const KEYS: Record<string, Action> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  Space: "jump",
  KeyK: "jump",
  ArrowUp: "jump",
  KeyW: "jump",
  KeyJ: "fire",
  KeyZ: "fire",
  KeyL: "dash",
  ShiftLeft: "dash",
  ShiftRight: "dash",
  KeyI: "burst",
  KeyU: "burst",
  KeyX: "burst",
};

export class Controls {
  private held = new Map<string | number, Action>();
  private taps = new Set<Action>();

  press(id: string | number, action: Action) {
    this.held.set(id, action);
    this.taps.add(action);
  }

  release(id: string | number) {
    this.held.delete(id);
  }

  // Don't lose quick taps that happen entirely between two simulation ticks.
  sample(): Input {
    const input: Input = {};
    for (const action of this.held.values()) input[action] = true;
    for (const action of this.taps) input[action] = true;
    this.taps.clear();
    return input;
  }

  reset() {
    this.held.clear();
    this.taps.clear();
  }
}

export const formatScore = (n: number) => n.toString().padStart(6, "0");
