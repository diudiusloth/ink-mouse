import { defineComponent, onBeforeUnmount, onMounted, watch, type PropType } from 'vue';
import { createInkMouse } from './engine';
import type { InkMouseInstance, InkMouseMode, MouseState } from './types';

export const InkMouse = defineComponent({
  name: 'InkMouse',
  props: {
    container: { type: Object as PropType<HTMLElement | null>, default: null },
    count: { type: Number, default: 1 },
    mode: { type: String as PropType<InkMouseMode>, default: 'flee' },
    scale: { type: Number, default: 0.9 },
    opacity: { type: Number, default: 0.85 },
    inkColor: { type: String, default: undefined },
    fillColor: { type: String, default: undefined },
    zIndex: { type: Number, default: 1 },
    alertRadius: { type: Number, default: 180 },
    fleeRadius: { type: Number, default: 115 },
    curiousDelay: { type: Number, default: 3.0 },
    maxCrumbs: { type: Number, default: 6 },
    enableCrumbs: { type: Boolean, default: true },
    crumbIgnoreSelector: { type: String, default: undefined },
    showEmotes: { type: Boolean, default: true },
    respectReducedMotion: { type: Boolean, default: true },
    debug: { type: Boolean, default: false },
    paused: { type: Boolean, default: false },
  },
  emits: {
    stateChange: (_state: MouseState, _mouseIndex: number) => true,
  },
  setup(props, { emit, expose }) {
    let instance: InkMouseInstance | null = null;

    function mount() {
      instance?.destroy();
      instance = createInkMouse({
        container: props.container,
        count: props.count,
        mode: props.mode,
        scale: props.scale,
        opacity: props.opacity,
        inkColor: props.inkColor,
        fillColor: props.fillColor,
        zIndex: props.zIndex,
        alertRadius: props.alertRadius,
        fleeRadius: props.fleeRadius,
        curiousDelay: props.curiousDelay,
        maxCrumbs: props.maxCrumbs,
        enableCrumbs: props.enableCrumbs,
        crumbIgnoreSelector: props.crumbIgnoreSelector,
        showEmotes: props.showEmotes,
        respectReducedMotion: props.respectReducedMotion,
        debug: props.debug,
        onStateChange(state, index) {
          emit('stateChange', state, index);
        },
      });
      if (props.paused) {
        instance.pause();
      }
    }

    onMounted(() => {
      mount();
    });

    onBeforeUnmount(() => {
      instance?.destroy();
      instance = null;
    });

    watch(
      () => [props.container, props.count] as const,
      () => {
        if (instance) mount();
      },
    );

    watch(
      () => ({
        mode: props.mode,
        scale: props.scale,
        opacity: props.opacity,
        inkColor: props.inkColor,
        fillColor: props.fillColor,
        zIndex: props.zIndex,
        alertRadius: props.alertRadius,
        fleeRadius: props.fleeRadius,
        curiousDelay: props.curiousDelay,
        maxCrumbs: props.maxCrumbs,
        enableCrumbs: props.enableCrumbs,
        crumbIgnoreSelector: props.crumbIgnoreSelector,
        showEmotes: props.showEmotes,
        respectReducedMotion: props.respectReducedMotion,
        debug: props.debug,
      }),
      (next) => {
        instance?.update(next);
      },
    );

    watch(
      () => props.paused,
      (paused) => {
        if (!instance) return;
        if (paused) instance.pause();
        else instance.resume();
      },
    );

    expose({
      addMouse: (x?: number, y?: number) => instance?.addMouse(x, y),
      removeMouse: () => instance?.removeMouse(),
      reset: (count?: number) => instance?.reset(count),
      dropCrumb: (x: number, y: number) => instance?.dropCrumb(x, y),
      clearCrumbs: () => instance?.clearCrumbs(),
      pause: () => instance?.pause(),
      resume: () => instance?.resume(),
      getStates: () => instance?.getStates() ?? [],
      getInstance: () => instance,
    });

    return () => null;
  },
});

export type { InkMouseInstance, InkMouseMode, InkMouseOptions, MouseState } from './types';
export default InkMouse;
