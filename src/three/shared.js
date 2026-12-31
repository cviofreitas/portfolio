import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';

/* A soft round glow, drawn once and shared by every sprite. */
let glow;
export function glowTexture() {
  if (glow) return glow;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.22, 'rgba(255,255,255,0.6)');
  grd.addColorStop(0.55, 'rgba(255,255,255,0.12)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  glow = new THREE.CanvasTexture(c);
  return glow;
}

export function Glow({ color = '#ffffff', size = 1, opacity = 1, ...props }) {
  return (
    <sprite scale={[size, size, size]} {...props}>
      <spriteMaterial
        map={glowTexture()}
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </sprite>
  );
}

export const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
/* 0 → 1 as t moves through [a, b]. */
export const span = (t, a, b) => clamp01((t - a) / (b - a));
/* Rises over `fade` after a, holds, falls over `fade` before b. */
export const pulse = (t, a, b, fade = 0.25) =>
  t < a || t > b ? 0 : Math.min(1, (t - a) / fade, (b - t) / fade);

export const finePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

/* Back the camera off on narrow screens until `halfWidth` world units fit
   either side of the target. On wide screens the base position is kept. */
export function useFitWidth(halfWidth, base, target = [0, 0, 0]) {
  const { camera, size } = useThree();
  useEffect(() => {
    const t = new THREE.Vector3(...target);
    const offset = new THREE.Vector3(...base).sub(t);
    const aspect = size.width / Math.max(1, size.height);
    const need = halfWidth / (Math.tan((camera.fov * Math.PI) / 360) * aspect);
    offset.setLength(Math.max(offset.length(), need));
    camera.position.copy(t).add(offset);
    camera.lookAt(t);
    camera.updateProjectionMatrix();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, camera]);
}

/* ---------- Canvas that sleeps when off screen ---------- */

export function Stage({ camera, children, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {
      rootMargin: '100px',
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`stage__canvas ${className}`}>
      <Canvas
        frameloop={visible ? 'always' : 'never'}
        dpr={[1, 1.75]}
        camera={camera}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        {children}
      </Canvas>
    </div>
  );
}

/* ---------- Timeline ----------
   The scenes read time from a ref every frame (no React renders while
   animating); the UI copies it into state ten times a second. */

export function useTimeline(duration, { loop = true, hold = 1.2 } = {}) {
  const ref = useRef({ t: 0, playing: true, duration, loop, hold });
  const [ui, setUi] = useState({ t: 0, playing: true });

  useEffect(() => {
    ref.current.duration = duration;
    ref.current.t = 0;
    ref.current.playing = true;
  }, [duration]);

  useEffect(() => {
    const id = setInterval(() => {
      const { t, playing } = ref.current;
      setUi((u) => (Math.abs(u.t - t) < 0.02 && u.playing === playing ? u : { t, playing }));
    }, 100);
    return () => clearInterval(id);
  }, []);

  const api = {
    ref,
    t: ui.t,
    playing: ui.playing,
    duration,
    advance(dt) {
      const s = ref.current;
      if (!s.playing) return;
      s.t += dt;
      if (s.t > s.duration + s.hold) {
        if (s.loop) s.t = 0;
        else {
          s.t = s.duration;
          s.playing = false;
        }
      }
    },
    seek(t) {
      ref.current.t = Math.max(0, Math.min(duration, t));
      ref.current.playing = false;
      setUi({ t: ref.current.t, playing: false });
    },
    toggle() {
      const s = ref.current;
      if (!s.playing && s.t >= s.duration) s.t = 0;
      s.playing = !s.playing;
      setUi({ t: s.t, playing: s.playing });
    },
    restart() {
      ref.current.t = 0;
      ref.current.playing = true;
      setUi({ t: 0, playing: true });
    },
  };
  return api;
}
