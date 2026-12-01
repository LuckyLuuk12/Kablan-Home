/**
 * Gentle scroll snapping. Unlike CSS scroll-snap, nothing happens while the
 * visitor scrolls: once they have paused for a moment, the page eases slowly
 * to the nearest resting point ([data-snap] elements).
 *
 * - data-snap="start": the element's top meets the top of the viewport
 * - data-snap="center": the element is centred (or top-aligned if taller than the screen)
 *
 * Any user input cancels a snap in progress. Reduced motion disables it entirely.
 */
export function enableSmoothSnap(options: { idleMs?: number; headerOffset?: number; force?: boolean } = {}) {
  const idleMs = options.idleMs ?? 260;
  const headerOffset = options.headerOffset ?? 88;
  if (!options.force && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => undefined;

  let idleTimer = 0;
  let frame = 0;
  let animating = false;
  let touching = false;

  const pageTop = (element: Element) => element.getBoundingClientRect().top + window.scrollY;

  function targets() {
    const vh = window.innerHeight;
    const points: Array<{ y: number; tall: boolean }> = [];
    for (const element of document.querySelectorAll<HTMLElement>('[data-snap]')) {
      const top = pageTop(element);
      const height = element.offsetHeight;
      if (element.dataset.snap === 'start') points.push({ y: top, tall: false });
      else if (height < vh - headerOffset) points.push({ y: top + height / 2 - vh / 2, tall: false });
      else {
        // Taller than the screen: rest with either its top or its bottom in view.
        points.push({ y: top - headerOffset, tall: true });
        points.push({ y: top + height - vh + 40, tall: true });
      }
    }
    return points.sort((a, b) => a.y - b.y);
  }

  function settle() {
    if (touching || animating) return;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const maxY = document.documentElement.scrollHeight - vh;
    const points = targets();
    if (!points.length) return;
    // Below the last resting point (e.g. in the footer): don't pull back up.
    if (y > points[points.length - 1].y + 8) return;
    let best = points[0];
    for (const point of points) if (Math.abs(point.y - y) < Math.abs(best.y - y)) best = point;
    const to = Math.max(0, Math.min(maxY, best.y));
    const distance = to - y;
    // Mid-way through reading a tall section, only nudge when already close to its edge.
    const reach = best.tall ? vh * 0.25 : vh * 0.6;
    if (Math.abs(distance) < 4 || Math.abs(distance) > reach) return;
    animateTo(to);
  }

  function animateTo(to: number) {
    const from = window.scrollY;
    const distance = to - from;
    const duration = Math.min(1200, 650 + Math.abs(distance) * 0.7);
    const start = performance.now();
    animating = true;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Ease in-out sine: starts softly so it never feels like a yank.
      const eased = 0.5 - Math.cos(Math.PI * t) / 2;
      window.scrollTo({ top: from + distance * eased, behavior: 'instant' });
      if (t < 1) frame = requestAnimationFrame(step);
      else animating = false;
    };
    frame = requestAnimationFrame(step);
  }

  function cancel() {
    if (animating) {
      cancelAnimationFrame(frame);
      animating = false;
    }
    window.clearTimeout(idleTimer);
  }

  const onScroll = () => {
    if (animating) return;
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(settle, idleMs);
  };
  const onTouchStart = () => {
    touching = true;
    cancel();
  };
  const onTouchEnd = () => {
    touching = false;
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(settle, idleMs + 200);
  };
  const onKey = (event: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) cancel();
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('wheel', cancel, { passive: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchend', onTouchEnd, { passive: true });
  window.addEventListener('keydown', onKey);

  return () => {
    cancel();
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('wheel', cancel);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchend', onTouchEnd);
    window.removeEventListener('keydown', onKey);
  };
}
