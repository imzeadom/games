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

  // Movement follows the stick's latest position, even across several moves
  // between two ticks. Don't buffer opposite directions as button taps.
  steer(id: number, x: number, y: number) {
    const radius = Math.max(1, Math.hypot(x, y));
    x /= radius;
    y /= radius;
    if (Math.abs(x) < 0.18) this.release(id);
    else this.held.set(id, x < 0 ? "left" : "right");
    return { x, y };
  }

  setFireLock(locked: boolean) {
    if (locked) this.held.set("fire-lock", "fire");
    else this.release("fire-lock");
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

  // The pad disappears during the draw, but physical keys still receive keyup.
  releaseTouches() {
    for (const id of this.held.keys()) {
      if (typeof id === "number") this.release(id);
    }
    this.setFireLock(false);
    this.taps.clear();
  }

  reset() {
    this.held.clear();
    this.taps.clear();
  }
}

export const formatScore = (n: number) => n.toString().padStart(6, "0");
