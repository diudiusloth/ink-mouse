import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { createInkMouse } from './engine';
import type { InkMouseInstance, InkMouseOptions } from './types';

export interface InkMouseProps extends InkMouseOptions {
  /** Pause animation and hide stage when `true`. */
  paused?: boolean;
}

export const InkMouse = forwardRef<InkMouseInstance | null, InkMouseProps>(function InkMouse(props, ref) {
  const {
    container,
    count = 1,
    mode = 'flee',
    scale = 0.9,
    opacity = 0.85,
    inkColor,
    fillColor,
    zIndex = 1,
    alertRadius = 180,
    fleeRadius = 115,
    curiousDelay = 3.0,
    maxCrumbs = 6,
    enableCrumbs = true,
    crumbIgnoreSelector,
    showEmotes = true,
    respectReducedMotion = true,
    debug = false,
    paused = false,
    onStateChange,
  } = props;

  const instanceRef = useRef<InkMouseInstance | null>(null);
  const stateChangeRef = useRef(onStateChange);
  stateChangeRef.current = onStateChange;

  useEffect(() => {
    const instance = createInkMouse({
      container,
      count,
      mode,
      scale,
      opacity,
      inkColor,
      fillColor,
      zIndex,
      alertRadius,
      fleeRadius,
      curiousDelay,
      maxCrumbs,
      enableCrumbs,
      crumbIgnoreSelector,
      showEmotes,
      respectReducedMotion,
      debug,
      onStateChange(state, index) {
        stateChangeRef.current?.(state, index);
      },
    });
    if (paused) instance.pause();
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      instanceRef.current = null;
    };
  }, [container, count]);

  useEffect(() => {
    instanceRef.current?.update({
      mode,
      scale,
      opacity,
      inkColor,
      fillColor,
      zIndex,
      alertRadius,
      fleeRadius,
      curiousDelay,
      maxCrumbs,
      enableCrumbs,
      crumbIgnoreSelector,
      showEmotes,
      respectReducedMotion,
      debug,
    });
  }, [
    mode,
    scale,
    opacity,
    inkColor,
    fillColor,
    zIndex,
    alertRadius,
    fleeRadius,
    curiousDelay,
    maxCrumbs,
    enableCrumbs,
    crumbIgnoreSelector,
    showEmotes,
    respectReducedMotion,
    debug,
  ]);

  useEffect(() => {
    if (!instanceRef.current) return;
    if (paused) instanceRef.current.pause();
    else instanceRef.current.resume();
  }, [paused]);

  useImperativeHandle(
    ref,
    () => ({
      update: (next) => instanceRef.current?.update(next),
      addMouse: (x, y) => instanceRef.current?.addMouse(x, y),
      removeMouse: () => instanceRef.current?.removeMouse(),
      reset: (nextCount) => instanceRef.current?.reset(nextCount),
      dropCrumb: (x, y) => instanceRef.current?.dropCrumb(x, y),
      clearCrumbs: () => instanceRef.current?.clearCrumbs(),
      pause: () => instanceRef.current?.pause(),
      resume: () => instanceRef.current?.resume(),
      getStates: () => instanceRef.current?.getStates() ?? [],
      destroy: () => instanceRef.current?.destroy(),
    }),
    [],
  );

  return null;
});

export type { InkMouseInstance, InkMouseMode, InkMouseOptions, MouseState } from './types';
export default InkMouse;
