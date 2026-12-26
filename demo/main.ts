import { createInkMouse, type InkMouseMode } from '../src';

const stateLabel = document.getElementById('stateLabel')!;
const scaleSlider = document.getElementById('scaleSlider') as HTMLInputElement;
const opacitySlider = document.getElementById('opacitySlider') as HTMLInputElement;

let debug = false;
let currentOpacity = 0.88;

const mouse = createInkMouse({
  mode: 'flee',
  scale: 0.9,
  opacity: currentOpacity,
  onStateChange(state, index) {
    if (index === 0) {
      stateLabel.textContent = state;
    }
  },
});

document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode as InkMouseMode;
    mouse.update({ mode });
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

scaleSlider.addEventListener('input', () => {
  mouse.update({ scale: Number(scaleSlider.value) });
});

opacitySlider.addEventListener('input', () => {
  currentOpacity = Number(opacitySlider.value);
  mouse.update({ opacity: currentOpacity });
});

document.getElementById('btnAdd')?.addEventListener('click', () => {
  mouse.addMouse();
});

document.getElementById('btnReset')?.addEventListener('click', () => {
  mouse.reset(1);
});

document.getElementById('btnBlog')?.addEventListener('click', (e) => {
  const on = document.body.classList.toggle('show-blog');
  (e.currentTarget as HTMLElement).classList.toggle('active', on);
  if (on && currentOpacity > 0.5) {
    currentOpacity = 0.34;
    opacitySlider.value = '0.34';
    mouse.update({ opacity: currentOpacity });
  } else if (!on && currentOpacity < 0.5) {
    currentOpacity = 0.88;
    opacitySlider.value = '0.88';
    mouse.update({ opacity: currentOpacity });
  }
});

document.getElementById('btnDebug')?.addEventListener('click', (e) => {
  debug = !debug;
  (e.currentTarget as HTMLElement).classList.toggle('active', debug);
  mouse.update({ debug });
});

document.getElementById('btnTheme')?.addEventListener('click', (e) => {
  const isDark = document.documentElement.dataset.theme === 'dark';
  document.documentElement.dataset.theme = isDark ? 'light' : 'dark';
  (e.currentTarget as HTMLElement).textContent = isDark ? '深色' : '浅色';
});
