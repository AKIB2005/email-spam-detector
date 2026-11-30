// One owner for every timeout, animation frame, listener and observer cleanup.
export function motionScope() {
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const frames = new Set<number>();
  let active = true;
  return {
    later(callback: () => void, delay: number) {
      const id = setTimeout(() => {
        timers.delete(id);
        if (active) callback();
      }, delay);
      timers.add(id);
      return id;
    },
    frame(callback: (time: number) => void) {
      const id = requestAnimationFrame((time) => {
        frames.delete(id);
        if (active) callback(time);
      });
      frames.add(id);
      return id;
    },
    dispose() {
      active = false;
      timers.forEach(clearTimeout);
      frames.forEach(cancelAnimationFrame);
      timers.clear();
      frames.clear();
    },
  };
}
export type MotionScope = ReturnType<typeof motionScope>;
export function tween(
  scope: MotionScope,
  from: number,
  to: number,
  duration: number,
  callback: (value: number) => void,
) {
  const t0 = performance.now();
  const frame = (now: number) => {
    const p = Math.min(1, (now - t0) / duration);
    callback(from + (to - from) * (1 - Math.pow(1 - p, 3)));
    if (p < 1) scope.frame(frame);
  };
  frame(t0);
}
