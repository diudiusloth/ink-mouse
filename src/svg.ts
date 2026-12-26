export const SVG_NS = 'http://www.w3.org/2000/svg';

export const INK_VAR = 'var(--_im-ink)';
export const BG_VAR = 'var(--_im-bg)';

export function createSvgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

export interface MouseDomRefs {
  root: SVGGElement;
  bodyGroup: SVGGElement;
  earLeftGroup: SVGGElement;
  earRightGroup: SVGGElement;
  noseGroup: SVGGElement;
  eyeLeftGroup: SVGGElement;
  eyeRightGroup: SVGGElement;
  tailPath: SVGPathElement;
  emoteGroup: SVGGElement;
  emoteExclaim: SVGGElement;
  emoteQuestion: SVGPathElement;
  debugGroup: SVGGElement;
  ringAlert: SVGCircleElement;
  ringFlee: SVGCircleElement;
  debugLabel: SVGTextElement;
}

const STROKE_BASE = {
  stroke: INK_VAR,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
};

/**
 * Builds the minimalist hand-drawn top-down mouse SVG nodes.
 * Local coordinate space faces UP (`-Y`): snout at `(0, -33)`, rump at `(0, 33)`.
 */
export function buildMouseDom(): MouseDomRefs {
  const root = createSvgEl('g');
  const bodyGroup = createSvgEl('g');

  // Plump teardrop body
  const bodyPath = createSvgEl('path', {
    ...STROKE_BASE,
    fill: BG_VAR,
    'stroke-width': 3.2,
    d: 'M 0 -31 C 11 -31, 22 -17, 26 -1 C 30 16, 22 33, 0 33 C -22 33, -30 16, -26 -1 C -22 -17, -11 -31, 0 -31 Z',
  });

  // Left ear: fill mask hides underlying body outline, open C-stroke sits on top
  const earLeftGroup = createSvgEl('g');
  earLeftGroup.append(
    createSvgEl('path', {
      fill: BG_VAR,
      stroke: 'none',
      d: 'M -14 -13 C -30 -21, -40 -4, -33 8 C -27 17, -16 15, -13 7 C -12 0, -13 -8, -14 -13 Z',
    }),
    createSvgEl('path', {
      ...STROKE_BASE,
      fill: 'none',
      'stroke-width': 3.2,
      d: 'M -14 -13 C -30 -21, -40 -4, -33 8 C -27 17, -16 15, -13 7',
    }),
  );

  // Right ear
  const earRightGroup = createSvgEl('g');
  earRightGroup.append(
    createSvgEl('path', {
      fill: BG_VAR,
      stroke: 'none',
      d: 'M 14 -13 C 30 -21, 40 -4, 33 8 C 27 17, 16 15, 13 7 C 12 0, 13 -8, 14 -13 Z',
    }),
    createSvgEl('path', {
      ...STROKE_BASE,
      fill: 'none',
      'stroke-width': 3.2,
      d: 'M 14 -13 C 30 -21, 40 -4, 33 8 C 27 17, 16 15, 13 7',
    }),
  );

  // Round nose button
  const noseGroup = createSvgEl('g');
  noseGroup.append(
    createSvgEl('circle', {
      ...STROKE_BASE,
      fill: BG_VAR,
      cx: 0,
      cy: -33,
      r: 4.5,
      'stroke-width': 3.2,
    }),
  );

  // Beady ring eyes
  const eyeLeftGroup = createSvgEl('g');
  eyeLeftGroup.append(
    createSvgEl('circle', {
      ...STROKE_BASE,
      fill: BG_VAR,
      cx: 0,
      cy: 0,
      r: 2.1,
      'stroke-width': 2.4,
    }),
  );

  const eyeRightGroup = createSvgEl('g');
  eyeRightGroup.append(
    createSvgEl('circle', {
      ...STROKE_BASE,
      fill: BG_VAR,
      cx: 0,
      cy: 0,
      r: 2.1,
      'stroke-width': 2.4,
    }),
  );

  bodyGroup.append(bodyPath, earLeftGroup, earRightGroup, noseGroup, eyeLeftGroup, eyeRightGroup);

  // World-space dynamic tail (layered above body so the root starts cleanly inside the rump)
  const tailPath = createSvgEl('path', {
    ...STROKE_BASE,
    fill: 'none',
    'stroke-width': 3.2,
  });

  // Minimal ink emotes (`!` / `?`)
  const emoteGroup = createSvgEl('g', { opacity: 0 });
  const emoteExclaim = createSvgEl('g');
  emoteExclaim.append(
    createSvgEl('line', {
      ...STROKE_BASE,
      fill: 'none',
      x1: 0,
      y1: -12,
      x2: 0,
      y2: -4,
      'stroke-width': 2.5,
    }),
    createSvgEl('circle', {
      cx: 0,
      cy: 0.5,
      r: 1.5,
      fill: INK_VAR,
    }),
  );
  const emoteQuestion = createSvgEl('path', {
    ...STROKE_BASE,
    fill: 'none',
    'stroke-width': 2.3,
    d: 'M -3 -10 C -3 -14, 3 -14, 3 -10 C 3 -7, 0 -7, 0 -4 M 0 0 L 0 0.2',
    opacity: 0,
  });
  emoteGroup.append(emoteExclaim, emoteQuestion);

  root.append(bodyGroup, tailPath, emoteGroup);

  // Debug overlays
  const debugGroup = createSvgEl('g', { opacity: 0 });
  const ringAlert = createSvgEl('circle', {
    fill: 'none',
    stroke: INK_VAR,
    'stroke-dasharray': '4 5',
    opacity: 0.2,
    r: 180,
  });
  const ringFlee = createSvgEl('circle', {
    fill: 'none',
    stroke: INK_VAR,
    'stroke-dasharray': '2 3',
    opacity: 0.35,
    r: 115,
  });
  const debugLabel = createSvgEl('text', {
    fill: INK_VAR,
    opacity: 0.65,
    'font-size': 11,
    'font-family': 'ui-monospace, SFMono-Regular, Consolas, monospace',
    'text-anchor': 'middle',
    dy: -46,
  });
  debugGroup.append(ringAlert, ringFlee, debugLabel);

  return {
    root,
    bodyGroup,
    earLeftGroup,
    earRightGroup,
    noseGroup,
    eyeLeftGroup,
    eyeRightGroup,
    tailPath,
    emoteGroup,
    emoteExclaim,
    emoteQuestion,
    debugGroup,
    ringAlert,
    ringFlee,
    debugLabel,
  };
}

export function buildCrumbDom(x: number, y: number): SVGGElement {
  const g = createSvgEl('g', { transform: `translate(${x.toFixed(1)}, ${y.toFixed(1)})` });
  g.append(
    createSvgEl('circle', { fill: INK_VAR, opacity: 0.72, cx: 0, cy: 0, r: 3.1 }),
    createSvgEl('circle', { fill: INK_VAR, opacity: 0.72, cx: 4.5, cy: -2, r: 1.8 }),
    createSvgEl('circle', { fill: INK_VAR, opacity: 0.72, cx: -3.5, cy: 2.5, r: 1.5 }),
  );
  return g;
}
