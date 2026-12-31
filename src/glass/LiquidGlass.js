import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { buildDisplacementMap } from './displacementMap';
import './LiquidGlass.css';

// Real refraction needs an SVG filter inside backdrop-filter, which only
// Chromium renders. Safari and Firefox get the frosted version: blur,
// saturation, specular rim and pointer light, without the bending.
const canRefract = (() => {
  if (typeof window === 'undefined') return false;
  if (new URLSearchParams(window.location.search).get('glass') === 'lite') return false;
  const brands = navigator.userAgentData?.brands || [];
  return brands.some((b) => /Chromium/.test(b.brand));
})();

/* ---------- shared light source ----------
   One listener moves the light for every glass surface: the rim highlight
   turns toward the pointer and a soft glare follows it. It only runs when
   the mouse moves; scrolling never touches it, so it costs nothing while
   the page scrolls. Touch screens keep the default top-left light. */
const surfaces = new Set();
let pointerX = null;
let pointerY = null;
let frame = 0;

function paintLight() {
  frame = 0;
  if (pointerX === null) return;
  const vh = window.innerHeight;
  // Read every rect first, then write, so the browser lays out only once.
  const updates = [];
  for (const el of surfaces) {
    const r = el.getBoundingClientRect();
    if (r.bottom < -50 || r.top > vh + 50) continue;
    updates.push([el, r]);
  }
  for (const [el, r] of updates) {
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const angle = (Math.atan2(pointerY - cy, pointerX - cx) * 180) / Math.PI + 270;
    const reach = Math.max(r.width, r.height) / 2 + 280;
    const near = Math.max(0, Math.min(1, 1 - Math.hypot(pointerX - cx, pointerY - cy) / reach));
    el.style.setProperty('--lg-mx', `${(((pointerX - r.left) / r.width) * 100).toFixed(1)}%`);
    el.style.setProperty('--lg-my', `${(((pointerY - r.top) / r.height) * 100).toFixed(1)}%`);
    el.style.setProperty('--lg-angle', `${angle.toFixed(1)}deg`);
    el.style.setProperty('--lg-near', near.toFixed(2));
  }
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(paintLight);
}

function onPointer(e) {
  if (e.pointerType === 'touch') return;
  pointerX = e.clientX;
  pointerY = e.clientY;
  schedule();
}

let listening = false;
function register(el) {
  surfaces.add(el);
  if (!listening) {
    listening = true;
    window.addEventListener('pointermove', onPointer, { passive: true });
  }
  schedule();
  return () => surfaces.delete(el);
}

/* ---------- component ---------- */

const LiquidGlass = React.forwardRef(function LiquidGlass(
  {
    as: Tag = 'div',
    radius = 28,
    refract = true,
    rim = 16,
    bezel,
    zoom = 0,
    blur = 2.5,
    aberration = 0.06,
    interactive = false,
    frost = true,
    className = '',
    style,
    children,
    ...rest
  },
  forwardedRef
) {
  const localRef = useRef(null);
  const setRef = (node) => {
    localRef.current = node;
    if (typeof forwardedRef === 'function') forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  };

  const id = `lg${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const useRefraction = refract && frost && canRefract;
  const [size, setSize] = useState(null);

  useEffect(() => register(localRef.current), []);

  useLayoutEffect(() => {
    if (!useRefraction) return undefined;
    const el = localRef.current;
    let t = 0;
    const measure = () => {
      // offsetWidth ignores transforms (the nav lens scales while moving).
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(measure, 80);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  }, [useRefraction]);

  const map =
    useRefraction && size && size.w > 4 && size.h > 4
      ? buildDisplacementMap(size.w, size.h, radius, { rim, bezel, zoom })
      : null;

  const classes = ['lg', interactive && 'lg--interactive', map && 'lg--refract', !frost && 'lg--flat', className]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag
      ref={setRef}
      className={classes}
      style={{ '--lg-r': `${radius}px`, ...style }}
      {...rest}
    >
      {map && (
        <svg className="lg__defs" aria-hidden="true" focusable="false">
          <filter
            id={id}
            x="0"
            y="0"
            width={map.width}
            height={map.height}
            filterUnits="userSpaceOnUse"
            primitiveUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation={blur} edgeMode="duplicate" result="soft" />
            <feImage
              href={map.url}
              x="0"
              y="0"
              width={map.width}
              height={map.height}
              preserveAspectRatio="none"
              result="map"
            />
            {/* Three passes with slightly different strength split the
                colours at the rim, like light through a real lens. */}
            <feDisplacementMap in="soft" in2="map" scale={map.scale} xChannelSelector="R" yChannelSelector="G" result="dr" />
            <feDisplacementMap in="soft" in2="map" scale={map.scale * (1 + aberration)} xChannelSelector="R" yChannelSelector="G" result="dg" />
            <feDisplacementMap in="soft" in2="map" scale={map.scale * (1 + aberration * 2)} xChannelSelector="R" yChannelSelector="G" result="db" />
            <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" result="rgb" />
            <feColorMatrix in="rgb" type="saturate" values="1.5" />
          </filter>
        </svg>
      )}
      <span
        className="lg__layer lg__fx"
        style={map ? { backdropFilter: `url(#${id})`, WebkitBackdropFilter: `url(#${id})` } : undefined}
      />
      <span className="lg__layer lg__tint" />
      <span className="lg__layer lg__glare" />
      <span className="lg__layer lg__shine" />
      <span className="lg__layer lg__rim" />
      {children}
    </Tag>
  );
});

export default LiquidGlass;
