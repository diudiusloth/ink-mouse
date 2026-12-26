export type InkMouseMode = 'flee' | 'follow' | 'wander';

export type MouseState =
  | 'idle'
  | 'wander'
  | 'alert'
  | 'flee'
  | 'cornered'
  | 'curious'
  | 'sniff'
  | 'crumb'
  | 'nibble';

export interface InkMouseOptions {
  /**
   * Mount container element. Defaults to `document.body` (fixed full-viewport overlay).
   * When set to a custom element, the stage attaches inside that container (`position: absolute`).
   */
  container?: HTMLElement | null;
  /** Initial number of mice (1–12). Defaults to `1`. */
  count?: number;
  /** Interaction mode: `'flee'` | `'follow'` | `'wander'`. Defaults to `'flee'`. */
  mode?: InkMouseMode;
  /** Size scale multiplier. Defaults to `0.9`. */
  scale?: number;
  /** Overall opacity (0–1). Defaults to `0.85`. */
  opacity?: number;
  /** Line stroke color. Defaults to `'var(--ink-mouse-ink, var(--ink, currentColor))'`. */
  inkColor?: string;
  /** Body/ear mask fill color. Defaults to `'var(--ink-mouse-bg, var(--bg, #ffffff))'`. */
  fillColor?: string;
  /** CSS `z-index` of the SVG layer. Defaults to `1`. */
  zIndex?: number;
  /** Outer radius (px) to trigger alert look. Defaults to `180`. */
  alertRadius?: number;
  /** Inner radius (px) to trigger flee burst. Defaults to `115`. */
  fleeRadius?: number;
  /** Seconds cursor must remain still before a mouse creeps over to sniff. Defaults to `3.0`. */
  curiousDelay?: number;
  /** Maximum number of crumbs allowed simultaneously. Defaults to `6`. */
  maxCrumbs?: number;
  /** Click empty background to drop crumbs. Defaults to `true`. */
  enableCrumbs?: boolean;
  /** CSS selector for interactive elements where clicks do not drop crumbs. */
  crumbIgnoreSelector?: string;
  /** Show minimal `!` / `?` emotes above the mouse. Defaults to `true`. */
  showEmotes?: boolean;
  /** Pause automatically when OS `prefers-reduced-motion: reduce` is enabled. Defaults to `true`. */
  respectReducedMotion?: boolean;
  /** Render detection rings and state labels for debugging. Defaults to `false`. */
  debug?: boolean;
  /** Callback fired whenever any mouse changes behavior state. */
  onStateChange?: (state: MouseState, mouseIndex: number) => void;
}

export interface InkMouseInstance {
  /** Update options dynamically without remounting. */
  update(options: Partial<Omit<InkMouseOptions, 'container' | 'count'>>): void;
  /** Spawn an additional mouse (up to 12). */
  addMouse(x?: number, y?: number): void;
  /** Remove the most recently added mouse. */
  removeMouse(): void;
  /** Clear crumbs and reset mice to the given count (defaults to 1). */
  reset(count?: number): void;
  /** Programmatically drop a crumb at `(x, y)` relative to the stage. */
  dropCrumb(x: number, y: number): void;
  /** Remove all crumbs currently on stage. */
  clearCrumbs(): void;
  /** Pause animation loop and hide stage. */
  pause(): void;
  /** Resume animation loop and show stage. */
  resume(): void;
  /** Return current behavior states of all mice. */
  getStates(): MouseState[];
  /** Unmount SVG DOM and clean up all listeners. */
  destroy(): void;
}
