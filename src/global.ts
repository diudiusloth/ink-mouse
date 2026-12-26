import { createInkMouse } from './engine';
import { InkMouseElement, registerInkMouseElement } from './element';

registerInkMouseElement();

// Support zero-config `<script src="ink-mouse.global.js" data-autostart></script>`
if (typeof document !== 'undefined') {
  const current = document.currentScript;
  if (current && current.hasAttribute('data-autostart')) {
    const boot = () => {
      createInkMouse({
        mode: (current.getAttribute('data-mode') as 'flee' | 'follow' | 'wander' | null) ?? undefined,
        scale: current.hasAttribute('data-scale') ? Number(current.getAttribute('data-scale')) : undefined,
        opacity: current.hasAttribute('data-opacity') ? Number(current.getAttribute('data-opacity')) : undefined,
        count: current.hasAttribute('data-count') ? Number(current.getAttribute('data-count')) : undefined,
      });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  }
}

export { createInkMouse, InkMouseElement, registerInkMouseElement };
