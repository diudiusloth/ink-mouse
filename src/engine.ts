import { buildCrumbDom, buildMouseDom, createSvgEl, type MouseDomRefs } from './svg';
import type { InkMouseInstance, InkMouseMode, InkMouseOptions, MouseState } from './types';

interface Point {
  x: number;
  y: number;
}

interface CrumbEntity {
  x: number;
  y: number;
  el: SVGGElement;
  eaten: boolean;
}

interface MouseEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  scale: number;
  state: MouseState;
  prevState: MouseState;
  stateTimer: number;
  target: Point | null;
  targetCrumb: CrumbEntity | null;
  waddlePhase: number;
  idleTime: number;
  blinkTimer: number;
  blinkProgress: number;
  earTwitchTimer: number;
  earTwitchSide: number;
  earTwitchAmount: number;
  noseTwitchTimer: number;
  noseTwitchAmount: number;
  emoteOpacity: number;
  emoteType: 'exclaim' | 'question';
  tailSide: number;
  tailNodes: Point[];
  el: MouseDomRefs;
}

interface ResolvedConfig {
  mode: InkMouseMode;
  scale: number;
  opacity: number;
  inkColor: string;
  fillColor: string;
  zIndex: number;
  alertRadius: number;
  fleeRadius: number;
  curiousDelay: number;
  maxCrumbs: number;
  enableCrumbs: boolean;
  crumbIgnoreSelector: string;
  showEmotes: boolean;
  respectReducedMotion: boolean;
  debug: boolean;
  onStateChange?: (state: MouseState, mouseIndex: number) => void;
}

const DEFAULT_CRUMB_IGNORE =
  'a, button, input, textarea, select, label, [role="button"], [data-ink-mouse-ignore]';

const MAX_MICE = 12;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function angleDiff(target: number, current: number): number {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function localToWorld(mouse: MouseEntity, lx: number, ly: number): Point {
  const a = mouse.heading + Math.PI / 2;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const sx = lx * mouse.scale;
  const sy = ly * mouse.scale;
  return {
    x: mouse.x + sx * cos - sy * sin,
    y: mouse.y + sx * sin + sy * cos,
  };
}

function createNoopInstance(): InkMouseInstance {
  return {
    update() {},
    addMouse() {},
    removeMouse() {},
    reset() {},
    dropCrumb() {},
    clearCrumbs() {},
    pause() {},
    resume() {},
    getStates() {
      return [];
    },
    destroy() {},
  };
}

/**
 * Mounts an interactive minimalist ink SVG mouse companion into the page or a specific container.
 */
export function createInkMouse(options: InkMouseOptions = {}): InkMouseInstance {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return createNoopInstance();
  }

  const mountTarget = options.container ?? document.body;
  const isFullViewport = mountTarget === document.body || mountTarget === document.documentElement;
  let restoredPosition: string | null = null;

  if (!isFullViewport && window.getComputedStyle(mountTarget).position === 'static') {
    restoredPosition = mountTarget.style.position;
    mountTarget.style.position = 'relative';
  }

  const config: ResolvedConfig = {
    mode: options.mode ?? 'flee',
    scale: options.scale ?? 0.9,
    opacity: options.opacity ?? 0.85,
    inkColor: options.inkColor ?? 'var(--ink-mouse-ink, var(--ink, currentColor))',
    fillColor: options.fillColor ?? 'var(--ink-mouse-bg, var(--bg, #ffffff))',
    zIndex: options.zIndex ?? 1,
    alertRadius: options.alertRadius ?? 180,
    fleeRadius: options.fleeRadius ?? 115,
    curiousDelay: options.curiousDelay ?? 3.0,
    maxCrumbs: options.maxCrumbs ?? 6,
    enableCrumbs: options.enableCrumbs ?? true,
    crumbIgnoreSelector: options.crumbIgnoreSelector ?? DEFAULT_CRUMB_IGNORE,
    showEmotes: options.showEmotes ?? true,
    respectReducedMotion: options.respectReducedMotion ?? true,
    debug: options.debug ?? false,
    onStateChange: options.onStateChange,
  };

  // Create isolated SVG stage
  const stage = createSvgEl('svg', {
    'aria-hidden': 'true',
    'data-ink-mouse-stage': 'true',
  });
  stage.style.position = isFullViewport ? 'fixed' : 'absolute';
  stage.style.inset = '0';
  stage.style.width = isFullViewport ? '100vw' : '100%';
  stage.style.height = isFullViewport ? '100vh' : '100%';
  stage.style.pointerEvents = 'none';
  stage.style.display = 'block';
  stage.style.overflow = 'hidden';

  function applyStageStyles() {
    stage.style.zIndex = String(config.zIndex);
    stage.style.setProperty('--_im-ink', config.inkColor);
    stage.style.setProperty('--_im-bg', config.fillColor);
  }
  applyStageStyles();

  const debugLayer = createSvgEl('g');
  const crumbLayer = createSvgEl('g');
  const mouseLayer = createSvgEl('g');
  stage.append(debugLayer, crumbLayer, mouseLayer);
  mountTarget.append(stage);

  function getBounds(): { width: number; height: number; left: number; top: number } {
    if (isFullViewport) {
      return { width: window.innerWidth, height: window.innerHeight, left: 0, top: 0 };
    }
    const rect = mountTarget.getBoundingClientRect();
    return {
      width: Math.max(120, rect.width),
      height: Math.max(120, rect.height),
      left: rect.left,
      top: rect.top,
    };
  }

  const pointer = {
    x: -9999,
    y: -9999,
    lastActiveX: -9999,
    lastActiveY: -9999,
    active: false,
    lastMoveTime: performance.now(),
  };

  const crumbs: CrumbEntity[] = [];
  const mice: MouseEntity[] = [];

  function spawnMouse(x?: number, y?: number) {
    if (mice.length >= MAX_MICE) return;
    const { width, height } = getBounds();
    const pad = Math.min(80, width * 0.2, height * 0.2);
    const startX = x ?? (mice.length === 0 ? width * 0.5 : rand(pad, Math.max(pad + 1, width - pad)));
    const startY = y ?? (mice.length === 0 ? height * 0.52 : rand(pad, Math.max(pad + 1, height - pad)));

    const el = buildMouseDom();
    mouseLayer.append(el.root);
    debugLayer.append(el.debugGroup);

    const heading = rand(-Math.PI, Math.PI);
    const tailNodes: Point[] = [];
    for (let i = 0; i < 6; i++) {
      tailNodes.push({
        x: startX - Math.cos(heading) * i * 8,
        y: startY - Math.sin(heading) * i * 8,
      });
    }

    mice.push({
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      heading,
      scale: config.scale,
      state: 'idle',
      prevState: 'idle',
      stateTimer: rand(0.8, 2.2),
      target: null,
      targetCrumb: null,
      waddlePhase: rand(0, Math.PI * 2),
      idleTime: rand(0, 10),
      blinkTimer: rand(1.5, 4.5),
      blinkProgress: 0,
      earTwitchTimer: rand(1.2, 3.8),
      earTwitchSide: 1,
      earTwitchAmount: 0,
      noseTwitchTimer: rand(0.8, 2.5),
      noseTwitchAmount: 0,
      emoteOpacity: 0,
      emoteType: 'exclaim',
      tailSide: Math.random() < 0.5 ? -1 : 1,
      tailNodes,
      el,
    });
  }

  function dropCrumb(x: number, y: number) {
    while (crumbs.length >= Math.max(1, config.maxCrumbs)) {
      const old = crumbs.shift();
      old?.el.remove();
    }
    const el = buildCrumbDom(x, y);
    crumbLayer.append(el);
    crumbs.push({ x, y, el, eaten: false });
  }

  function clearCrumbs() {
    while (crumbs.length > 0) {
      crumbs.pop()?.el.remove();
    }
    for (const m of mice) {
      m.targetCrumb = null;
    }
  }

  function pickWanderPoint(mouse: MouseEntity, w: number, h: number): Point {
    const pad = Math.min(75, w * 0.2, h * 0.2);
    for (let tries = 0; tries < 8; tries++) {
      const a = rand(0, Math.PI * 2);
      const dist = rand(140, 380);
      const tx = mouse.x + Math.cos(a) * dist;
      const ty = mouse.y + Math.sin(a) * dist;
      if (tx > pad && tx < w - pad && ty > pad && ty < h - pad) {
        return { x: tx, y: ty };
      }
    }
    return {
      x: rand(pad, Math.max(pad + 1, w - pad)),
      y: rand(pad, Math.max(pad + 1, h - pad)),
    };
  }

  function updateTail(mouse: MouseEntity, dt: number, speed: number) {
    const nodes = mouse.tailNodes;
    const segLen = 9.2 * mouse.scale;

    const anchor = localToWorld(mouse, -mouse.tailSide * 6, 22);
    nodes[0].x = anchor.x;
    nodes[0].y = anchor.y;

    const idleBlend = clamp(1 - speed / 55, 0, 1);
    const wag = Math.sin(mouse.idleTime * 2.3) * 3.5;
    const s = mouse.tailSide;
    const restLocal: Point[] = [
      { x: -s * 6, y: 22 },
      { x: -s * 8, y: 31 },
      { x: s * 3, y: 39 },
      { x: s * 15, y: 40 },
      { x: s * 25, y: 34 + wag * 0.4 },
      { x: s * 31 + wag * 0.35, y: 24 + wag },
    ];

    for (let i = 1; i < nodes.length; i++) {
      const prev = nodes[i - 1];
      const curr = nodes[i];

      if (idleBlend > 0.02) {
        const targetW = localToWorld(mouse, restLocal[i].x, restLocal[i].y);
        const pull = idleBlend * Math.min(1, dt * 4.8);
        curr.x += (targetW.x - curr.x) * pull;
        curr.y += (targetW.y - curr.y) * pull;
      }

      if (speed > 20) {
        const perpAngle = mouse.heading + Math.PI / 2;
        const swish = Math.sin(mouse.waddlePhase - i * 0.72) * (speed * 0.025) * dt * 6;
        curr.x += Math.cos(perpAngle) * swish;
        curr.y += Math.sin(perpAngle) * swish;
      }

      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const d = Math.hypot(dx, dy) || 0.001;
      curr.x = prev.x + (dx / d) * segLen;
      curr.y = prev.y + (dy / d) * segLen;
    }
  }

  function renderMouse(mouse: MouseEntity, speed: number, alertR: number, fleeR: number) {
    const { el } = mouse;
    el.root.setAttribute('opacity', config.opacity.toFixed(2));

    const waddleDeg = speed > 6 ? Math.sin(mouse.waddlePhase) * Math.min(7.5, speed * 0.032) : 0;
    const shiverX = mouse.state === 'cornered' ? Math.sin(mouse.idleTime * 55) * 1.4 : 0;
    const shiverY = mouse.state === 'cornered' ? Math.cos(mouse.idleTime * 48) * 1.4 : 0;

    const stretch = clamp(speed / 420, 0, 1) * 0.09;
    const breath = speed < 15 ? Math.sin(mouse.idleTime * 2.4) * 0.018 : 0;
    const sx = mouse.scale * (1 - stretch * 0.65 + breath);
    const sy = mouse.scale * (1 + stretch - breath * 0.5);

    const deg = ((mouse.heading + Math.PI / 2) * 180) / Math.PI + waddleDeg;
    el.bodyGroup.setAttribute(
      'transform',
      `translate(${(mouse.x + shiverX).toFixed(2)}, ${(mouse.y + shiverY).toFixed(2)}) rotate(${deg.toFixed(2)}) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`,
    );

    const earPin =
      mouse.state === 'flee'
        ? 14
        : mouse.state === 'alert'
          ? -7
          : mouse.state === 'curious' || mouse.state === 'sniff'
            ? -4
            : 0;
    const twitchWave = Math.sin(mouse.earTwitchAmount * Math.PI * 3) * 10 * mouse.earTwitchAmount;
    const leftEarRot = -(earPin + (mouse.earTwitchSide < 0 ? twitchWave : 0));
    const rightEarRot = earPin + (mouse.earTwitchSide > 0 ? twitchWave : 0);
    el.earLeftGroup.setAttribute('transform', `rotate(${leftEarRot.toFixed(1)}, -15, -4)`);
    el.earRightGroup.setAttribute('transform', `rotate(${rightEarRot.toFixed(1)}, 15, -4)`);

    const noseWiggle = Math.sin(mouse.noseTwitchAmount * Math.PI * 4) * 1.4 * mouse.noseTwitchAmount;
    el.noseGroup.setAttribute('transform', `translate(${noseWiggle.toFixed(2)}, 0)`);

    const blinkScaleY = 1 - Math.sin(mouse.blinkProgress * Math.PI) * 0.88;
    let eyeShiftX = 0;
    let eyeShiftY = 0;
    if (
      pointer.active &&
      (mouse.state === 'alert' ||
        mouse.state === 'curious' ||
        mouse.state === 'sniff' ||
        mouse.state === 'cornered')
    ) {
      const angToCursor = Math.atan2(pointer.y - mouse.y, pointer.x - mouse.x);
      const rel = angleDiff(angToCursor, mouse.heading);
      eyeShiftX = clamp(Math.sin(rel) * 1.3, -1.2, 1.2);
      eyeShiftY = clamp(-Math.cos(rel) * 1.0, -1.0, 1.0);
    }
    el.eyeLeftGroup.setAttribute(
      'transform',
      `translate(${(-6.2 + eyeShiftX).toFixed(2)}, ${(-19.5 + eyeShiftY).toFixed(2)}) scale(1, ${blinkScaleY.toFixed(2)})`,
    );
    el.eyeRightGroup.setAttribute(
      'transform',
      `translate(${(6.2 + eyeShiftX).toFixed(2)}, ${(-19.5 + eyeShiftY).toFixed(2)}) scale(1, ${blinkScaleY.toFixed(2)})`,
    );

    const n = mouse.tailNodes;
    let d = `M ${n[0].x.toFixed(1)} ${n[0].y.toFixed(1)}`;
    for (let i = 1; i < n.length - 1; i++) {
      const midX = (n[i].x + n[i + 1].x) / 2;
      const midY = (n[i].y + n[i + 1].y) / 2;
      d += ` Q ${n[i].x.toFixed(1)} ${n[i].y.toFixed(1)}, ${midX.toFixed(1)} ${midY.toFixed(1)}`;
    }
    const last = n[n.length - 1];
    d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
    el.tailPath.setAttribute('d', d);
    el.tailPath.setAttribute('stroke-width', (3.2 * mouse.scale).toFixed(2));

    if (config.showEmotes && mouse.emoteOpacity > 0.02) {
      el.emoteGroup.setAttribute('opacity', mouse.emoteOpacity.toFixed(2));
      el.emoteGroup.setAttribute(
        'transform',
        `translate(${(mouse.x + 18 * mouse.scale).toFixed(1)}, ${(mouse.y - 38 * mouse.scale).toFixed(1)}) scale(${mouse.scale.toFixed(2)})`,
      );
      el.emoteExclaim.setAttribute('opacity', mouse.emoteType === 'exclaim' ? '1' : '0');
      el.emoteQuestion.setAttribute('opacity', mouse.emoteType === 'question' ? '1' : '0');
    } else {
      el.emoteGroup.setAttribute('opacity', '0');
    }

    if (config.debug) {
      el.debugGroup.setAttribute('opacity', '1');
      el.debugGroup.setAttribute('transform', `translate(${mouse.x.toFixed(1)}, ${mouse.y.toFixed(1)})`);
      el.ringAlert.setAttribute('r', alertR.toFixed(0));
      el.ringFlee.setAttribute('r', fleeR.toFixed(0));
      el.debugLabel.textContent = `${mouse.state} · ${Math.round(speed)}px/s`;
    } else {
      el.debugGroup.setAttribute('opacity', '0');
    }
  }

  function updateMouse(mouse: MouseEntity, index: number, dt: number, now: number) {
    mouse.scale = config.scale;
    const { width: w, height: h } = getBounds();
    const pad = Math.min(44 * mouse.scale, w * 0.25, h * 0.25);

    const scaleFactor = Math.max(0.85, mouse.scale);
    const alertR = config.alertRadius * scaleFactor;
    const fleeR = config.fleeRadius * scaleFactor;
    const sniffDist = 48 * mouse.scale;

    const dxCursor = mouse.x - pointer.x;
    const dyCursor = mouse.y - pointer.y;
    const distCursor = pointer.active ? Math.hypot(dxCursor, dyCursor) : Infinity;
    const cursorStillSec = (now - pointer.lastMoveTime) / 1000;
    const cursorMoving = pointer.active && cursorStillSec < 0.45;

    let nearestCrumb: CrumbEntity | null = null;
    let nearestCrumbDist = Infinity;
    for (const c of crumbs) {
      if (c.eaten) continue;
      const d = Math.hypot(c.x - mouse.x, c.y - mouse.y);
      if (d < nearestCrumbDist) {
        nearestCrumbDist = d;
        nearestCrumb = c;
      }
    }

    const nearLeft = mouse.x < pad + 42;
    const nearRight = mouse.x > w - pad - 42;
    const nearTop = mouse.y < pad + 42;
    const nearBottom = mouse.y > h - pad - 42;
    const inCorner = (nearLeft || nearRight) && (nearTop || nearBottom);

    if (config.mode === 'flee' && cursorMoving && distCursor < fleeR) {
      mouse.state = inCorner && distCursor < fleeR * 0.72 ? 'cornered' : 'flee';
      mouse.targetCrumb = null;
    } else if (config.mode === 'flee' && cursorMoving && distCursor < alertR) {
      if (mouse.state !== 'flee') {
        mouse.state = 'alert';
        mouse.stateTimer = 0.6;
      } else if (distCursor > fleeR * 1.35) {
        mouse.state = 'alert';
        mouse.stateTimer = 0.5;
      }
    } else if (nearestCrumb && mouse.state !== 'flee') {
      const wasNibbling = mouse.state === 'nibble';
      mouse.targetCrumb = nearestCrumb;
      mouse.state = nearestCrumbDist < 28 * mouse.scale ? 'nibble' : 'crumb';
      if (mouse.state === 'nibble' && !wasNibbling) {
        mouse.stateTimer = 0.65;
      }
    } else if (config.mode === 'follow' && pointer.active && distCursor > 54 * mouse.scale) {
      mouse.state = 'curious';
    } else if (
      config.mode === 'flee' &&
      pointer.active &&
      cursorStillSec >= config.curiousDelay &&
      distCursor < 340
    ) {
      if (mouse.state === 'sniff') {
        if (distCursor > sniffDist + 14) mouse.state = 'curious';
      } else {
        mouse.state = distCursor <= sniffDist ? 'sniff' : 'curious';
      }
    } else if (
      mouse.state === 'flee' ||
      mouse.state === 'cornered' ||
      mouse.state === 'alert' ||
      mouse.state === 'curious' ||
      mouse.state === 'sniff'
    ) {
      mouse.state = 'idle';
      mouse.stateTimer = rand(1.0, 2.6);
      mouse.tailSide = Math.random() < 0.5 ? -1 : 1;
    }

    let desiredVx = 0;
    let desiredVy = 0;
    let accel = 6.5;

    if (mouse.state === 'flee') {
      const fleeSpeed = 380;
      let fx = dxCursor / (distCursor || 1);
      let fy = dyCursor / (distCursor || 1);

      const wallZone = 145;
      let wx = 0;
      let wy = 0;
      if (mouse.x < wallZone) wx += (wallZone - mouse.x) / wallZone;
      if (mouse.x > w - wallZone) wx -= (mouse.x - (w - wallZone)) / wallZone;
      if (mouse.y < wallZone) wy += (wallZone - mouse.y) / wallZone;
      if (mouse.y > h - wallZone) wy -= (mouse.y - (h - wallZone)) / wallZone;

      fx += wx * 1.75;
      fy += wy * 1.75;

      if (Math.hypot(fx, fy) < 0.35) {
        const perpX = -dyCursor / (distCursor || 1);
        const perpY = dxCursor / (distCursor || 1);
        const toCenterX = w / 2 - mouse.x;
        const toCenterY = h / 2 - mouse.y;
        const sign = perpX * toCenterX + perpY * toCenterY >= 0 ? 1 : -1;
        fx += perpX * sign * 1.4;
        fy += perpY * sign * 1.4;
      }

      const len = Math.hypot(fx, fy) || 1;
      desiredVx = (fx / len) * fleeSpeed;
      desiredVy = (fy / len) * fleeSpeed;
      accel = 13;
    } else if (mouse.state === 'cornered') {
      desiredVx = 0;
      desiredVy = 0;
      accel = 16;
    } else if (mouse.state === 'alert') {
      desiredVx = 0;
      desiredVy = 0;
      accel = 11;
      const lookAngle = Math.atan2(pointer.y - mouse.y, pointer.x - mouse.x);
      mouse.heading += angleDiff(lookAngle, mouse.heading) * Math.min(1, dt * 7);
    } else if (mouse.state === 'curious') {
      const speed = config.mode === 'follow' ? 175 : 64;
      const dx = pointer.x - mouse.x;
      const dy = pointer.y - mouse.y;
      const d = Math.hypot(dx, dy) || 1;
      const slowFactor = clamp((d - sniffDist * 0.8) / 70, 0.28, 1);
      desiredVx = (dx / d) * speed * slowFactor;
      desiredVy = (dy / d) * speed * slowFactor;
      accel = 5.5;
    } else if (mouse.state === 'sniff') {
      desiredVx = 0;
      desiredVy = 0;
      accel = 11;
      const lookAngle = Math.atan2(pointer.y - mouse.y, pointer.x - mouse.x);
      mouse.heading += angleDiff(lookAngle, mouse.heading) * Math.min(1, dt * 8);
      if (mouse.noseTwitchTimer > 0.65) mouse.noseTwitchTimer = 0.65;
    } else if (mouse.state === 'crumb' && mouse.targetCrumb) {
      const dx = mouse.targetCrumb.x - mouse.x;
      const dy = mouse.targetCrumb.y - mouse.y;
      const d = Math.hypot(dx, dy) || 1;
      const speed = 185 * clamp(d / 45, 0.3, 1);
      desiredVx = (dx / d) * speed;
      desiredVy = (dy / d) * speed;
      accel = 8;
    } else if (mouse.state === 'nibble') {
      desiredVx = 0;
      desiredVy = 0;
      accel = 12;
      mouse.noseTwitchAmount = 1;
      if (mouse.targetCrumb) {
        const look = Math.atan2(mouse.targetCrumb.y - mouse.y, mouse.targetCrumb.x - mouse.x);
        mouse.heading += angleDiff(look, mouse.heading) * Math.min(1, dt * 10);
      }
      mouse.stateTimer -= dt;
      if (mouse.stateTimer <= 0) {
        if (mouse.targetCrumb && !mouse.targetCrumb.eaten) {
          mouse.targetCrumb.eaten = true;
          mouse.targetCrumb.el.remove();
        }
        mouse.targetCrumb = null;
        mouse.state = 'idle';
        mouse.stateTimer = rand(0.9, 2.0);
      }
    } else if (mouse.state === 'wander') {
      if (!mouse.target) mouse.target = pickWanderPoint(mouse, w, h);
      const dx = mouse.target.x - mouse.x;
      const dy = mouse.target.y - mouse.y;
      const d = Math.hypot(dx, dy);
      if (d < 22) {
        mouse.target = null;
        mouse.state = 'idle';
        mouse.stateTimer = rand(1.4, 3.6);
        mouse.tailSide = Math.random() < 0.5 ? -1 : 1;
      } else {
        const speed = 92 * clamp(d / 70, 0.35, 1);
        desiredVx = (dx / d) * speed;
        desiredVy = (dy / d) * speed;
        accel = 4.5;
      }
    } else {
      desiredVx = 0;
      desiredVy = 0;
      accel = 8;
      mouse.stateTimer -= dt;
      if (mouse.stateTimer <= 0) {
        mouse.state = 'wander';
        mouse.target = pickWanderPoint(mouse, w, h);
      }
    }

    // Soft separation between sibling mice
    for (const other of mice) {
      if (other === mouse) continue;
      const ox = mouse.x - other.x;
      const oy = mouse.y - other.y;
      const od = Math.hypot(ox, oy);
      const minSep = 74 * mouse.scale;
      if (od > 0.1 && od < minSep) {
        const push = ((minSep - od) / minSep) * 120;
        desiredVx += (ox / od) * push;
        desiredVy += (oy / od) * push;
      }
    }

    const blend = 1 - Math.exp(-accel * dt);
    mouse.vx += (desiredVx - mouse.vx) * blend;
    mouse.vy += (desiredVy - mouse.vy) * blend;
    mouse.x += mouse.vx * dt;
    mouse.y += mouse.vy * dt;

    if (mouse.x < pad) {
      mouse.x = pad;
      mouse.vx = Math.max(0, mouse.vx);
    } else if (mouse.x > w - pad) {
      mouse.x = w - pad;
      mouse.vx = Math.min(0, mouse.vx);
    }
    if (mouse.y < pad) {
      mouse.y = pad;
      mouse.vy = Math.max(0, mouse.vy);
    } else if (mouse.y > h - pad) {
      mouse.y = h - pad;
      mouse.vy = Math.min(0, mouse.vy);
    }

    const speed = Math.hypot(mouse.vx, mouse.vy);

    if (speed > 8) {
      const targetHeading = Math.atan2(mouse.vy, mouse.vx);
      const turnRate = mouse.state === 'flee' ? 16 : 9;
      mouse.heading += angleDiff(targetHeading, mouse.heading) * Math.min(1, dt * turnRate);
    }

    mouse.idleTime += dt;
    if (speed > 6) {
      mouse.waddlePhase += dt * (6 + speed * 0.055);
    }

    mouse.blinkTimer -= dt;
    if (mouse.blinkTimer <= 0) {
      mouse.blinkProgress = 1;
      mouse.blinkTimer = rand(2.2, 5.4);
    }
    if (mouse.blinkProgress > 0) {
      mouse.blinkProgress = Math.max(0, mouse.blinkProgress - dt * 6.5);
    }

    mouse.earTwitchTimer -= dt;
    if (mouse.earTwitchTimer <= 0 && speed < 35) {
      mouse.earTwitchAmount = 1;
      mouse.earTwitchSide = Math.random() < 0.5 ? -1 : 1;
      mouse.earTwitchTimer = rand(2.0, 5.0);
    }
    mouse.earTwitchAmount = Math.max(0, mouse.earTwitchAmount - dt * 5.2);

    mouse.noseTwitchTimer -= dt;
    if (mouse.noseTwitchTimer <= 0 && speed < 40) {
      mouse.noseTwitchAmount = 1;
      mouse.noseTwitchTimer = rand(1.6, 4.0);
    }
    mouse.noseTwitchAmount = Math.max(0, mouse.noseTwitchAmount - dt * 4.5);

    const isCuriousEmote = (mouse.state === 'curious' || mouse.state === 'sniff') && config.mode === 'flee';
    const wantEmote =
      mouse.state === 'alert' ||
      mouse.state === 'cornered' ||
      (mouse.state === 'flee' && distCursor < fleeR * 0.95) ||
      isCuriousEmote;
    if (isCuriousEmote) {
      mouse.emoteType = 'question';
    } else if (wantEmote) {
      mouse.emoteType = 'exclaim';
    }
    mouse.emoteOpacity += ((wantEmote ? 1 : 0) - mouse.emoteOpacity) * Math.min(1, dt * 10);

    if (mouse.state !== mouse.prevState) {
      mouse.prevState = mouse.state;
      config.onStateChange?.(mouse.state, index);
    }

    updateTail(mouse, dt, speed);
    renderMouse(mouse, speed, alertR, fleeR);
  }

  // Pointer listeners
  function onPointerMove(e: PointerEvent) {
    const { left, top, width, height } = getBounds();
    const x = e.clientX - left;
    const y = e.clientY - top;

    if (!isFullViewport && (x < 0 || y < 0 || x > width || y > height)) {
      pointer.active = false;
      return;
    }

    const movedDist = Math.hypot(x - pointer.lastActiveX, y - pointer.lastActiveY);
    pointer.x = x;
    pointer.y = y;
    if (!pointer.active || movedDist >= 3) {
      pointer.lastMoveTime = performance.now();
      pointer.lastActiveX = x;
      pointer.lastActiveY = y;
    }
    pointer.active = true;
  }

  function onPointerLeave() {
    pointer.active = false;
  }

  function onPointerDown(e: PointerEvent) {
    if (!config.enableCrumbs) return;
    if (e.button !== 0) return;
    if (
      config.crumbIgnoreSelector &&
      e.target instanceof Element &&
      e.target.closest(config.crumbIgnoreSelector)
    ) {
      return;
    }
    const { left, top, width, height } = getBounds();
    const x = e.clientX - left;
    const y = e.clientY - top;
    if (x < 0 || y < 0 || x > width || y > height) return;
    dropCrumb(x, y);
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('pointerdown', onPointerDown);

  // Reduced motion support
  const motionQuery =
    typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  let userPaused = false;
  let rafId = 0;
  let destroyed = false;
  let lastTime = performance.now();

  function isEffectivelyPaused(): boolean {
    if (destroyed || userPaused) return true;
    if (config.respectReducedMotion && motionQuery?.matches) return true;
    return false;
  }

  function syncLoopState() {
    if (isEffectivelyPaused()) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      stage.style.display = 'none';
      return;
    }
    stage.style.display = 'block';
    if (!rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function onMotionChange() {
    syncLoopState();
  }
  motionQuery?.addEventListener('change', onMotionChange);

  function tick(now: number) {
    if (isEffectivelyPaused()) {
      rafId = 0;
      return;
    }
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Clean up eaten crumbs from array
    for (let i = crumbs.length - 1; i >= 0; i--) {
      if (crumbs[i].eaten) crumbs.splice(i, 1);
    }

    for (let i = 0; i < mice.length; i++) {
      updateMouse(mice[i], i, dt, now);
    }

    rafId = requestAnimationFrame(tick);
  }

  const initialCount = clamp(Math.round(options.count ?? 1), 1, MAX_MICE);
  for (let i = 0; i < initialCount; i++) {
    spawnMouse();
  }

  syncLoopState();

  return {
    update(next) {
      if (destroyed) return;
      if (next.mode !== undefined) config.mode = next.mode;
      if (next.scale !== undefined) config.scale = next.scale;
      if (next.opacity !== undefined) config.opacity = next.opacity;
      if (next.inkColor !== undefined) config.inkColor = next.inkColor;
      if (next.fillColor !== undefined) config.fillColor = next.fillColor;
      if (next.zIndex !== undefined) config.zIndex = next.zIndex;
      if (next.alertRadius !== undefined) config.alertRadius = next.alertRadius;
      if (next.fleeRadius !== undefined) config.fleeRadius = next.fleeRadius;
      if (next.curiousDelay !== undefined) config.curiousDelay = next.curiousDelay;
      if (next.maxCrumbs !== undefined) config.maxCrumbs = next.maxCrumbs;
      if (next.enableCrumbs !== undefined) config.enableCrumbs = next.enableCrumbs;
      if (next.crumbIgnoreSelector !== undefined) config.crumbIgnoreSelector = next.crumbIgnoreSelector;
      if (next.showEmotes !== undefined) config.showEmotes = next.showEmotes;
      if (next.respectReducedMotion !== undefined) config.respectReducedMotion = next.respectReducedMotion;
      if (next.debug !== undefined) config.debug = next.debug;
      if ('onStateChange' in next) config.onStateChange = next.onStateChange;

      applyStageStyles();
      syncLoopState();
    },

    addMouse(x, y) {
      if (destroyed) return;
      spawnMouse(x, y);
    },

    removeMouse() {
      if (destroyed || mice.length === 0) return;
      const removed = mice.pop();
      removed?.el.root.remove();
      removed?.el.debugGroup.remove();
    },

    reset(count = 1) {
      if (destroyed) return;
      while (mice.length > 0) {
        const m = mice.pop();
        m?.el.root.remove();
        m?.el.debugGroup.remove();
      }
      clearCrumbs();
      const targetCount = clamp(Math.round(count), 1, MAX_MICE);
      for (let i = 0; i < targetCount; i++) {
        spawnMouse();
      }
    },

    dropCrumb(x, y) {
      if (destroyed) return;
      dropCrumb(x, y);
    },

    clearCrumbs() {
      if (destroyed) return;
      clearCrumbs();
    },

    pause() {
      userPaused = true;
      syncLoopState();
    },

    resume() {
      userPaused = false;
      syncLoopState();
    },

    getStates() {
      return mice.map((m) => m.state);
    },

    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerdown', onPointerDown);
      motionQuery?.removeEventListener('change', onMotionChange);
      stage.remove();
      if (restoredPosition !== null) {
        mountTarget.style.position = restoredPosition;
      }
    },
  };
}
