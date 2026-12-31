import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import LiquidGlass from '../glass/LiquidGlass';
import './Nav.css';

export const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Work' },
  { id: 'photography', label: 'Photos' },
  { id: 'contact', label: 'Contact' },
];

// A floating glass tab bar. The selected tab sits under a liquid lens that
// magnifies its label. The lens glides (stretching as it travels) when the
// section changes, and it can be grabbed and dragged across the bar, where
// it swells and refracts the labels it passes over, then settles on the
// nearest tab when let go.
export default function Nav({ active, onSelect }) {
  const trackRef = useRef(null);
  const gesture = useRef(null);
  const [itemW, setItemW] = useState(0);
  const [itemH, setItemH] = useState(0);
  const [dragX, setDragX] = useState(null);
  const [moving, setMoving] = useState(false);

  const index = Math.max(0, NAV_ITEMS.findIndex((i) => i.id === active));
  const count = NAV_ITEMS.length;

  useLayoutEffect(() => {
    const track = trackRef.current;
    const measure = () => {
      const first = track.querySelector('.nav__item');
      if (first) {
        setItemW(first.offsetWidth);
        setItemH(first.offsetHeight);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    return () => ro.disconnect();
  }, []);

  // Stretch the lens while it travels between tabs.
  const lastIndex = useRef(index);
  useEffect(() => {
    if (lastIndex.current === index) return undefined;
    lastIndex.current = index;
    setMoving(true);
    const t = setTimeout(() => setMoving(false), 420);
    return () => clearTimeout(t);
  }, [index]);

  const clampX = (x) => Math.max(0, Math.min(x, itemW * (count - 1)));
  const pointerToX = (clientX) => {
    const r = trackRef.current.getBoundingClientRect();
    return clampX(clientX - r.left - itemW / 2);
  };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    trackRef.current.setPointerCapture(e.pointerId);
    gesture.current = { id: e.pointerId };
    setDragX(pointerToX(e.clientX));
  };

  const onPointerMove = (e) => {
    if (!gesture.current || gesture.current.id !== e.pointerId) return;
    setDragX(pointerToX(e.clientX));
  };

  const finish = (e) => {
    if (!gesture.current || gesture.current.id !== e.pointerId) return;
    gesture.current = null;
    const x = pointerToX(e.clientX);
    const target = Math.round(x / Math.max(1, itemW));
    setDragX(null);
    if (e.type === 'pointerup') onSelect(NAV_ITEMS[target].id);
  };

  const lifted = dragX !== null;
  const x = lifted ? dragX : index * itemW;
  const sx = lifted ? 1.22 : moving ? 1.14 : 1;
  const sy = lifted ? 1.22 : moving ? 0.9 : 1;

  return (
    <header className="nav">
      <LiquidGlass as="nav" className="nav__bar" radius={999} rim={12} bezel={18} blur={6} aria-label="Primary">
        <div
          ref={trackRef}
          className="nav__track"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={finish}
          onPointerCancel={finish}
        >
          {NAV_ITEMS.map((item, i) => (
            <button
              key={item.id}
              type="button"
              className={`nav__item ${i === index && !lifted ? 'is-active' : ''}`}
              aria-current={i === index ? 'true' : undefined}
              onClick={(e) => {
                // Mouse and touch are handled by the drag gesture; this is
                // for keyboard activation.
                if (e.detail === 0) onSelect(item.id);
              }}
            >
              {item.label}
            </button>
          ))}

          {itemW > 0 && (
            <LiquidGlass
              className={`nav__lens ${lifted ? 'is-lifted' : ''}`}
              radius={999}
              rim={10}
              bezel={14}
              zoom={lifted ? 0.2 : 0.1}
              blur={0}
              aberration={lifted ? 0.04 : 0.008}
              aria-hidden="true"
              style={{
                width: itemW,
                height: itemH,
                transform: `translate3d(${x}px, 0, 0) scale(${sx}, ${sy})`,
              }}
            />
          )}
        </div>
      </LiquidGlass>
    </header>
  );
}
