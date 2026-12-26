import { createInkMouse } from './engine';
import type { InkMouseInstance, InkMouseMode, InkMouseOptions } from './types';

const OBSERVED_ATTRIBUTES = [
  'mode',
  'count',
  'scale',
  'opacity',
  'ink-color',
  'fill-color',
  'z-index',
  'alert-radius',
  'flee-radius',
  'curious-delay',
  'enable-crumbs',
  'show-emotes',
  'respect-reduced-motion',
  'debug',
  'scoped',
] as const;

function parseNumber(val: string | null): number | undefined {
  if (val === null || val === '') return undefined;
  const n = Number(val);
  return Number.isFinite(n) ? n : undefined;
}

function parseBool(val: string | null, fallback?: boolean): boolean | undefined {
  if (val === null) return fallback;
  if (val === '' || val === 'true' || val === '1') return true;
  if (val === 'false' || val === '0') return false;
  return fallback;
}

function parseMode(val: string | null): InkMouseMode | undefined {
  if (val === 'flee' || val === 'follow' || val === 'wander') return val;
  return undefined;
}

const BaseElement: typeof HTMLElement =
  typeof HTMLElement !== 'undefined' ? HTMLElement : (class {} as unknown as typeof HTMLElement);

export class InkMouseElement extends BaseElement {
  static observedAttributes = [...OBSERVED_ATTRIBUTES];

  private _instance: InkMouseInstance | null = null;

  get controller(): InkMouseInstance | null {
    return this._instance;
  }

  private readOptions(): InkMouseOptions {
    const scoped = this.hasAttribute('scoped');
    return {
      container: scoped ? this.parentElement : document.body,
      mode: parseMode(this.getAttribute('mode')),
      count: parseNumber(this.getAttribute('count')),
      scale: parseNumber(this.getAttribute('scale')),
      opacity: parseNumber(this.getAttribute('opacity')),
      inkColor: this.getAttribute('ink-color') ?? undefined,
      fillColor: this.getAttribute('fill-color') ?? undefined,
      zIndex: parseNumber(this.getAttribute('z-index')),
      alertRadius: parseNumber(this.getAttribute('alert-radius')),
      fleeRadius: parseNumber(this.getAttribute('flee-radius')),
      curiousDelay: parseNumber(this.getAttribute('curious-delay')),
      enableCrumbs: parseBool(this.getAttribute('enable-crumbs')),
      showEmotes: parseBool(this.getAttribute('show-emotes')),
      respectReducedMotion: parseBool(this.getAttribute('respect-reduced-motion')),
      debug: parseBool(this.getAttribute('debug')),
      onStateChange: (state, index) => {
        this.dispatchEvent(
          new CustomEvent('statechange', {
            detail: { state, index },
            bubbles: true,
          }),
        );
      },
    };
  }

  connectedCallback() {
    this.style.display = 'none';
    this._instance?.destroy();
    this._instance = createInkMouse(this.readOptions());
  }

  attributeChangedCallback(name: string) {
    if (!this._instance) return;
    if (name === 'count' || name === 'scoped') {
      this._instance.destroy();
      this._instance = createInkMouse(this.readOptions());
      return;
    }
    const opts = this.readOptions();
    this._instance.update(opts);
  }

  disconnectedCallback() {
    this._instance?.destroy();
    this._instance = null;
  }
}

/**
 * Registers the `<ink-mouse>` custom element. Safe to call multiple times and in SSR.
 */
export function registerInkMouseElement(tagName = 'ink-mouse'): void {
  if (typeof window === 'undefined' || typeof customElements === 'undefined') return;
  if (!customElements.get(tagName)) {
    customElements.define(tagName, InkMouseElement);
  }
}
