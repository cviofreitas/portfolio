import { useEffect } from 'react';

// Parallax layers.
//
//   data-parallax      marks a root; layers move relative to it.
//   data-speed="-0.3"  moves the layer as its root crosses the screen.
//                      Negative lags behind the scroll, positive runs ahead.
//   data-progress      on a root, exposes --progress (0 → 1) as it scrolls
//                      out of view (script fallback only).
//
// Where the browser supports scroll-driven animations (Chrome, Edge,
// Safari 26), the movement runs in CSS on the compositor, in step with the
// scroll (see global.css). This hook then only measures how far each layer
// travels, once on load and on resize. Other browsers fall back to a
// scroll listener.
const scrollDriven =
  typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timeline: view()');

function rootOf(el) {
  return el.parentElement.closest('[data-parallax]') || el.parentElement;
}

export default function useParallax(routeKey) {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (scrollDriven) {
      const measure = () => {
        const vh = window.innerHeight;
        document.querySelectorAll('[data-speed]').forEach((el) => {
          const speed = parseFloat(el.dataset.speed) || 0;
          const shift = reduce.matches ? 0 : (speed * (vh + rootOf(el).offsetHeight)) / 2;
          el.style.setProperty('--shift', `${shift.toFixed(1)}px`);
        });
      };
      measure();
      const ro = new ResizeObserver(measure);
      document.querySelectorAll('[data-parallax]').forEach((el) => ro.observe(el));
      window.addEventListener('resize', measure);
      reduce.addEventListener('change', measure);
      return () => {
        ro.disconnect();
        window.removeEventListener('resize', measure);
        reduce.removeEventListener('change', measure);
      };
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const still = reduce.matches;
      document.querySelectorAll('[data-speed]').forEach((el) => {
        if (still) {
          el.style.translate = '';
          return;
        }
        const r = rootOf(el).getBoundingClientRect();
        if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) return;
        const delta = r.top + r.height / 2 - vh / 2;
        el.style.translate = `0 ${(delta * (parseFloat(el.dataset.speed) || 0)).toFixed(1)}px`;
      });
      document.querySelectorAll('[data-progress]').forEach((el) => {
        const r = el.getBoundingClientRect();
        const p = still ? 0 : Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
        el.style.setProperty('--progress', p.toFixed(4));
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    const late = setTimeout(update, 400);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    reduce.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(late);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      reduce.removeEventListener('change', schedule);
    };
  }, [routeKey]);
}
