import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useFitWidth } from '../../three/shared';

/* ---------- The knowledge cube ----------
   10 × 10 × 10 = 1,000 points, one per piece of knowledge, split into eight
   themed sections (the cube's octants). The shape is made only by the
   points; the ones further away are dimmer, which gives it depth. */

// The cube is deliberately larger than the stage, so it is cut off at the
// edges. Connections are only made to points that stay in view.
const SIDE = 10;
const GAP = 0.72;
const HALF = ((SIDE - 1) * GAP) / 2;
const RADIUS = HALF * Math.sqrt(3); // furthest a corner reaches as it turns
// Warm ambers, golds, corals and pinks, to stand out against the blue page.
const PALETTE = ['#ffb36b', '#ff8f6b', '#ffd27a', '#ff7a8a', '#ffc48c', '#ffa04f', '#ff9fb8', '#ffe08a'];

function buildCube() {
  const n = SIDE ** 3;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const section = new Uint8Array(n);
  const c = new THREE.Color();
  let i = 0;
  for (let x = 0; x < SIDE; x++) {
    for (let y = 0; y < SIDE; y++) {
      for (let z = 0; z < SIDE; z++) {
        const px = x * GAP - HALF;
        const py = y * GAP - HALF;
        const pz = z * GAP - HALF;
        pos.set([px, py, pz], i * 3);
        const s = (px > 0 ? 1 : 0) + (py > 0 ? 2 : 0) + (pz > 0 ? 4 : 0);
        section[i] = s;
        c.set(PALETTE[s]);
        col.set([c.r, c.g, c.b], i * 3);
        i++;
      }
    }
  }
  return { n, pos, col, section };
}

export const CUBE = buildCube();

/* Each point drifts gently around its grid spot on its own rhythm. The same
   formula runs in the shader and here, so strings stay on the points. */
const PHASE = new Float32Array(CUBE.n).map((_, i) => ((i * 2654435761) % 1000) / 1000 * Math.PI * 2);
const DRIFT = 0.055; // how far a point wanders from its spot
const SPEED = [2.0, 1.75, 2.25]; // wobble rate on x, y, z
// Points the string is connected to are locked: their drift eases to zero.
const LOCK = new Float32Array(CUBE.n);
export function pointAt(i, t, out) {
  const ph = PHASE[i];
  const d = DRIFT * (1 - LOCK[i]);
  return out.set(
    CUBE.pos[i * 3] + Math.sin(t * SPEED[0] + ph) * d,
    CUBE.pos[i * 3 + 1] + Math.cos(t * SPEED[1] + ph * 1.3) * d,
    CUBE.pos[i * 3 + 2] + Math.sin(t * SPEED[2] + ph * 0.7) * d
  );
}

/* Unit vector pointing at a section's outer corner. */
export function sectionDir(s) {
  return new THREE.Vector3(s & 1 ? 1 : -1, s & 2 ? 1 : -1, s & 4 ? 1 : -1).normalize();
}

function seeded(seed) {
  let r = seed * 9301 + 49297;
  return () => {
    r = (r * 9301 + 49297) % 233280;
    return r / 233280;
  };
}

/* Order stops as one path: start at the first, always hop to the nearest. */
function chain(stops) {
  const p = (i) => new THREE.Vector3().fromArray(CUBE.pos, i * 3);
  const path = [stops[0]];
  const left = new Set(stops.slice(1));
  let cur = stops[0];
  while (left.size) {
    let next = null;
    let d = Infinity;
    const from = p(cur);
    for (const i of left) {
      const dd = p(i).distanceToSquared(from);
      if (dd < d) {
        d = dd;
        next = i;
      }
    }
    path.push(next);
    left.delete(next);
    cur = next;
  }
  return path;
}

const vertex = `
  attribute vec3 aColor; attribute float aGlow; attribute float aPhase; attribute float aLock;
  uniform float uScale; uniform float uCenter; uniform float uRange; uniform float uTime;
  varying vec3 vColor; varying float vGlow; varying float vFar;
  void main() {
    vColor = aColor; vGlow = aGlow;
    vec3 p = position + vec3(
      sin(uTime * ${SPEED[0].toFixed(2)} + aPhase),
      cos(uTime * ${SPEED[1].toFixed(2)} + aPhase * 1.3),
      sin(uTime * ${SPEED[2].toFixed(2)} + aPhase * 0.7)
    ) * ${DRIFT.toFixed(3)} * (1.0 - aLock);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    // 0 at the nearest face of the cube, 1 at the furthest.
    vFar = clamp((-mv.z - (uCenter - uRange)) / (2.0 * uRange), 0.0, 1.0);
    gl_PointSize = max(0.05, 0.19 + aGlow * 0.12) * (1.0 - vFar * 0.3) * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;
const fragment = `
  varying vec3 vColor; varying float vGlow; varying float vFar;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    // A bright core with a soft halo around it.
    float core = smoothstep(0.2, 0.04, d);
    float halo = pow(smoothstep(0.5, 0.0, d), 2.2) * 0.55;
    float a = core + halo;
    float g = clamp(vGlow, -0.6, 2.0);
    // Lit points keep their brightness; everything else dims with distance.
    float depth = mix(1.0 - vFar * 0.62, 1.0, clamp(g - 0.4, 0.0, 1.0));
    vec3 c = mix(vColor, vec3(1.0, 0.95, 0.88), core * 0.35);
    gl_FragColor = vec4(c * max(0.15, 0.95 + g * 1.1) * depth, a * clamp(0.85 + g * 0.6, 0.15, 1.0) * depth);
  }`;

const HOP = 0.09; // seconds per hop of the search string
const FADE = 0.45;

const SPIN = 0.1; // radians per second
const LOOKAHEAD = [0, 1.5, 3, 4.5, 6]; // seconds a chosen point must stay in view

/* stateRef.current = { section, request, plan: { path, keep }, searchAt, foundAt }
   request = { section, seed, stops, keep } asks the scene to plan a search;
   the scene answers with plan, using only points that stay in view.
   with wall-clock seconds.
   overlay = { box, port, search, kept, searchMesh, keptMesh }: DOM refs for the
   2D layer. The meshes link each point back to the one two hops earlier, so
   the path becomes a strip of triangles. */
export default function CubeScene({ stateRef, overlay }) {
  const cube = useRef(null);
  const glow = useMemo(() => new Float32Array(CUBE.n), []);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(CUBE.pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(CUBE.col, 3));
    g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(PHASE, 1));
    g.setAttribute('aLock', new THREE.BufferAttribute(LOCK, 1));
    return g;
  }, [glow]);
  const uniforms = useMemo(
    () => ({ uScale: { value: 800 }, uCenter: { value: 9 }, uRange: { value: RADIUS }, uTime: { value: 0 } }),
    []
  );

  const q = useMemo(() => new THREE.Quaternion(), []);
  const spinAxis = useMemo(() => new THREE.Vector3(0.35, 1, 0.1).normalize(), []);
  const dq = useMemo(() => new THREE.Quaternion(), []);
  const v = useMemo(() => new THREE.Vector3(), []);

  // Wide: the cube sits left of centre and the agent card takes the right.
  // Narrow: the cube is centred near the top, above the agent card.
  const size = useThree((s) => s.size);
  const narrow = size.width / Math.max(1, size.height) < 1.05;
  useFitWidth(narrow ? 3.0 : 3.9, narrow ? [0, -0.4, 9] : [1.35, 0.3, 9.2], narrow ? [0, -0.4, 0] : [1.35, 0.1, 0]);

  useFrame((state, dt) => {
    const st = stateRef.current;
    const now = performance.now() / 1000;
    uniforms.uScale.value = state.size.height * 1.1;
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uCenter.value = -v.set(0, 0, 0).applyMatrix4(state.camera.matrixWorldInverse).z;
    const g = cube.current;
    if (!g) return;

    // The cube never stops turning; the string follows the points wherever
    // they are at that moment.
    dq.setFromAxisAngle(spinAxis, dt * SPIN);
    q.premultiply(dq);
    g.quaternion.copy(q);
    g.updateMatrixWorld();

    // Plan a search when asked: only points of the section that stay inside
    // the safe area (clear of the edges, the title and the agent card) for
    // the next few seconds of rotation.
    if (st.request && !st.plan && overlay.box.current) {
      const req = st.request;
      const r = overlay.box.current.getBoundingClientRect();
      const agentEl = overlay.agent.current;
      const safe = narrow
        ? { x0: 30, x1: r.width - 30, y0: 70, y1: r.height - (agentEl ? agentEl.offsetHeight : 160) - 40 }
        : { x0: 40, x1: (agentEl ? agentEl.offsetLeft : r.width * 0.65) - 50, y0: 80, y1: r.height - 60 };
      const fq = new THREE.Quaternion();
      const step = new THREE.Quaternion();
      const inView = (i, tau) => {
        step.setFromAxisAngle(spinAxis, SPIN * tau);
        fq.copy(q).premultiply(step);
        v.fromArray(CUBE.pos, i * 3).applyQuaternion(fq).project(state.camera);
        const x = ((v.x + 1) / 2) * r.width;
        const y = ((1 - v.y) / 2) * r.height;
        return v.z < 1 && x > safe.x0 && x < safe.x1 && y > safe.y0 && y < safe.y1;
      };
      const pick = (filter) => {
        const out = [];
        for (let i = 0; i < CUBE.n; i++) if (filter(i)) out.push(i);
        return out;
      };
      let cands = pick((i) => CUBE.section[i] === req.section && LOOKAHEAD.every((t) => inView(i, t)));
      if (cands.length < req.stops) cands = pick((i) => LOOKAHEAD.every((t) => inView(i, t)));
      if (cands.length < req.stops) cands = pick((i) => inView(i, 0));
      // Seeded shuffle, then take the stops and, among them, the answer's points.
      const rnd = seeded(req.seed);
      for (let k = cands.length - 1; k > 0; k--) {
        const j = Math.floor(rnd() * (k + 1));
        [cands[k], cands[j]] = [cands[j], cands[k]];
      }
      const stops = cands.slice(0, req.stops);
      const path = stops.length ? chain(stops) : [];
      const keepSet = new Set(stops.slice(0, req.keep));
      st.plan = { path, keep: path.filter((i) => keepSet.has(i)) };
    }

    // Brightness: everything is lit until the agent finds what it needs;
    // then only the pieces it used stay bright.
    const found = st.foundAt ? Math.min(1, (now - st.foundAt) / FADE) : 0;
    for (let i = 0; i < CUBE.n; i++) {
      const inSection = st.section >= 0 && CUBE.section[i] === st.section;
      const base = inSection ? 0.3 : 0.1;
      glow[i] = base + (0 - base) * found;
    }
    const searchAt = st.searchAt ?? Infinity;
    const path = st.plan ? st.plan.path : [];
    const keep = st.plan ? st.plan.keep : [];
    const hops = Math.max(0, (now - searchAt) / HOP); // how far along the path the string is
    // Lock every point the string currently connects; ease locks in and out.
    const lockTarget = new Set();
    path.forEach((pt, k) => {
      if (hops - (k + 1) >= 0 && (!st.foundAt || keep.includes(pt))) lockTarget.add(pt);
    });
    const ease = Math.min(1, dt * 12);
    for (let i = 0; i < CUBE.n; i++) {
      const tgt = lockTarget.has(i) ? 1 : 0;
      if (LOCK[i] !== tgt) LOCK[i] += (tgt - LOCK[i]) * ease;
      if (Math.abs(LOCK[i] - tgt) < 0.002) LOCK[i] = tgt;
    }
    geo.attributes.aLock.needsUpdate = true;

    path.forEach((pt, k) => {
      const reached = hops - (k + 1);
      if (reached < 0) return;
      if (keep.includes(pt)) glow[pt] = Math.max(glow[pt], 0.7 + found * 1.1);
      else if (!st.foundAt) glow[pt] = Math.max(glow[pt], 0.9 * Math.max(0, 1 - reached * 0.4) + 0.4);
    });
    geo.attributes.aGlow.needsUpdate = true;

    // 2D overlay: one string from the agent's port, hopping point to point.
    const box = overlay.box.current;
    const portEl = overlay.port.current;
    const searchEl = overlay.search.current;
    const keptEl = overlay.kept.current;
    const searchMeshEl = overlay.searchMesh.current;
    const keptMeshEl = overlay.keptMesh.current;

    // Wide layout: keep the agent card centred between the cube and the chat,
    // and draw the link from the agent to the chat with its pulses.
    const agentEl = overlay.agent.current;
    if (box && agentEl) {
      const r = box.getBoundingClientRect();
      if (narrow) {
        agentEl.style.left = '';
      } else {
        const c = v.set(0, 0, 0).project(state.camera);
        const cx = ((c.x + 1) / 2) * r.width;
        const edge = v.set(RADIUS * 0.82, 0, 0).project(state.camera);
        const cubeRight = ((edge.x + 1) / 2) * r.width;
        const centred = (cubeRight + r.width) / 2 - agentEl.offsetWidth / 2;
        // The cube is bigger than the stage, so cap it at a 70px gap to the chat.
        const left = Math.round(Math.min(centred, r.width - agentEl.offsetWidth - 70));
        if (Math.abs((parseFloat(agentEl.style.left) || 0) - left) > 1 && cx < cubeRight) agentEl.style.left = `${left}px`;
      }
      const linkEl = overlay.link.current;
      const pulseEl = overlay.pulse.current;
      const outEl = overlay.agentOut.current;
      const chatEl = overlay.chatPort.current;
      if (linkEl && outEl && chatEl && pulseEl) {
        if (narrow) {
          linkEl.style.opacity = 0;
          pulseEl.style.opacity = 0;
        } else {
          const a = outEl.getBoundingClientRect();
          const b = chatEl.getBoundingClientRect();
          const ax = a.left + a.width / 2 - r.left;
          const ay = a.top + a.height / 2 - r.top;
          const bx = b.left + b.width / 2 - r.left;
          const by = b.top + b.height / 2 - r.top;
          linkEl.setAttribute('d', `M ${ax} ${ay} C ${ax + 40} ${ay}, ${bx - 40} ${by}, ${bx} ${by}`);
          linkEl.style.opacity = 0.7;
          // Question travels chat → agent; answer travels agent → chat.
          const ask = st.askAt ? (now - st.askAt) / 0.45 : 2;
          const ans = st.answerAt ? (now - st.answerAt) / 0.45 : 2;
          let k = -1;
          if (ask >= 0 && ask <= 1) k = 1 - ask;
          else if (ans >= 0 && ans <= 1) k = ans;
          if (k >= 0) {
            const len = linkEl.getTotalLength();
            const pt = linkEl.getPointAtLength(len * k);
            pulseEl.setAttribute('cx', pt.x);
            pulseEl.setAttribute('cy', pt.y);
            pulseEl.style.opacity = 1;
          } else {
            pulseEl.style.opacity = 0;
          }
        }
      }
    }
    if (box && portEl && searchEl && keptEl && searchMeshEl && keptMeshEl) {
      const r = box.getBoundingClientRect();
      const pr = portEl.getBoundingClientRect();
      const origin = { x: pr.left + pr.width / 2 - r.left, y: pr.top + pr.height / 2 - r.top };
      const screen = (i) => {
        pointAt(i, state.clock.elapsedTime, v).applyMatrix4(g.matrixWorld).project(state.camera);
        return { x: ((v.x + 1) / 2) * r.width, y: ((1 - v.y) / 2) * r.height };
      };
      const draw = (stops, progress) => {
        const pts = [origin, ...stops.map(screen)];
        const full = Math.min(pts.length - 1, Math.floor(progress));
        let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
        for (let k = 1; k <= full; k++) d += ` L ${pts[k].x.toFixed(1)} ${pts[k].y.toFixed(1)}`;
        if (full < pts.length - 1) {
          const f = progress - full;
          const a = pts[full];
          const b = pts[full + 1];
          d += ` L ${(a.x + (b.x - a.x) * f).toFixed(1)} ${(a.y + (b.y - a.y) * f).toFixed(1)}`;
        }
        return d;
      };
      // Triangle chords: each reached point links back two hops.
      const mesh = (stops, progress) => {
        const reached = Math.min(stops.length, Math.floor(progress));
        let d = '';
        for (let k = 2; k < reached; k++) {
          const a = screen(stops[k]);
          const b = screen(stops[k - 2]);
          d += `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} L ${b.x.toFixed(1)} ${b.y.toFixed(1)} `;
        }
        return d || 'M 0 0';
      };
      if (path.length && now >= searchAt) {
        searchEl.setAttribute('d', draw(path, hops));
        searchMeshEl.setAttribute('d', mesh(path, hops));
        searchEl.style.opacity = 0.75 * (1 - found);
        searchMeshEl.style.opacity = 0.4 * (1 - found);
      } else {
        searchEl.style.opacity = 0;
        searchMeshEl.style.opacity = 0;
      }
      if (keep.length && st.foundAt) {
        // The kept path draws itself quickly through only the useful points.
        const kp = Math.min(keep.length, ((now - st.foundAt) / FADE) * keep.length);
        keptEl.setAttribute('d', draw(keep, kp));
        keptMeshEl.setAttribute('d', mesh(keep, kp));
        keptEl.style.opacity = 1;
        keptMeshEl.style.opacity = 0.6;
      } else {
        keptEl.style.opacity = 0;
        keptMeshEl.style.opacity = 0;
      }
    }

  });

  return (
    <>
      <group ref={cube}>
        <points geometry={geo}>
          <shaderMaterial
            uniforms={uniforms}
            vertexShader={vertex}
            fragmentShader={fragment}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </group>
    </>
  );
}
