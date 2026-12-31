import React, { useCallback, useEffect, useRef, useState } from 'react';
import './PaymentsDiagram.css';


/* ---------- Data ----------
   The endpoints are the service's real routes (under /v1/gateways/:gateway).
   Which endpoints each driver supports is real too; processor names are
   hidden and the letters are not in alphabetical order of the names. */

const ENDPOINTS = [
  { id: 'dropin', method: 'POST', path: '/drop-in', label: 'card form' },
  { id: 'charge', method: 'POST', path: '/charge', label: 'charge' },
  { id: 'authorize', method: 'POST', path: '/authorize', label: 'authorize' },
  { id: 'capture', method: 'POST', path: '/transactions/:id/capture', label: 'capture' },
  { id: 'void', method: 'POST', path: '/transactions/:id/void', label: 'void' },
  { id: 'refund', method: 'POST', path: '/transactions/:id/refund', label: 'refund' },
  { id: 'inquire', method: 'GET', path: '/transactions/:id', label: 'look up' },
  { id: 'wallet', method: 'POST', path: '/customers/:id/wallet', label: 'saved cards' },
];

const ALL = ENDPOINTS.map((e) => e.id);
const without = (...ids) => ALL.filter((id) => !ids.includes(id));

const GATEWAYS = [
  { id: 'A', has: ALL },
  { id: 'B', has: without('wallet') },
  { id: 'C', has: without('authorize', 'capture', 'void') },
  { id: 'D', has: ALL },
  { id: 'E', has: ALL },
  { id: 'F', has: without('wallet') },
  { id: 'G', has: without('wallet') },
];

const OPS = [
  { id: 'take', label: 'Take a payment', ep: 'dropin' },
  { id: 'charge', label: 'Charge a card', ep: 'charge' },
  { id: 'authorize', label: 'Hold funds', ep: 'authorize' },
  { id: 'capture', label: 'Capture a hold', ep: 'capture' },
  { id: 'void', label: 'Void a charge', ep: 'void' },
  { id: 'refund', label: 'Refund an order', ep: 'refund' },
  { id: 'inquire', label: 'Look up a payment', ep: 'inquire' },
  { id: 'wallet', label: 'Save a card', ep: 'wallet' },
];

/* The self-running tour: one stop per driver, in wheel order, with two
   stops where the driver doesn't offer that endpoint. */
const TOUR = [
  ['take', 'D'],
  ['charge', 'E'],
  ['wallet', 'F'], // F has no saved cards
  ['authorize', 'G'],
  ['refund', 'A'],
  ['capture', 'B'],
  ['void', 'C'], // C can't void
].map(([o, g]) => ({ op: OPS.findIndex((x) => x.id === o), gw: GATEWAYS.findIndex((x) => x.id === g) }));

const N = GATEWAYS.length;
const STEP = 360 / N;
const mod = (a, n) => ((a % n) + n) % n;
const epIndex = (id) => ENDPOINTS.findIndex((e) => e.id === id);

const TIMING = { wire: 420, call: 380, think: 160, ret: 480, rest: 900, rotate: 650, resume: 5000 };

/* ---------- Wire geometry ---------- */

function center(el, origin) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2 - origin.left, y: r.top + r.height / 2 - origin.top };
}

function curve(a, b, sag = 0) {
  if (sag) return `M ${a.x} ${a.y} C ${a.x} ${a.y + sag}, ${b.x} ${b.y + sag}, ${b.x} ${b.y}`;
  const dx = Math.max(60, Math.abs(b.x - a.x) * 0.5);
  return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
}

const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

/* ---------- Component ----------
   The tour runs on its own whenever the diagram is on screen. Each request
   goes portal → API endpoint → the same endpoint on the chosen driver, and
   back. Clicking an action or a driver takes over for a few seconds. */

export default function PaymentsDiagram() {
  const stageRef = useRef(null);
  const sceneRef = useRef(null);
  const ports = useRef({ op: [], apiIn: [], apiOut: [], drv: {} });
  const wires = useRef({});
  const flows = useRef({});
  const pulseEl = useRef(null);
  const pulse = useRef(null);
  const tilt = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const token = useRef(0);
  const awake = useRef(0);
  const holdUntil = useRef(0);
  const pending = useRef(0);
  const tourIdx = useRef(0);

  const [pos, setPos] = useState(3); // unbounded, so the wheel always turns the short way
  const gwIndex = mod(pos, N);
  const [opIndex, setOpIndex] = useState(0);
  const op = OPS[opIndex];
  const [phase, setPhase] = useState('idle');
  const [result, setResult] = useState(null);
  const [visible, setVisible] = useState(false);

  const posRef = useRef(pos);
  posRef.current = pos;
  const opIndexRef = useRef(opIndex);
  opIndexRef.current = opIndex;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const wake = (ms = 1200) => {
    awake.current = Math.max(awake.current, performance.now() + ms);
  };

  /* --- one request, end to end --- */
  const run = useCallback((opI, gwI) => {
    const my = ++token.current;
    const wait = (ms) =>
      new Promise((res, rej) => setTimeout(() => (my === token.current ? res() : rej(new Error('cancel'))), ms));
    const fire = (wire, color, dur, reverse = false) => {
      pulse.current = { wire, color, dur, reverse, t0: performance.now() };
      awake.current = Math.max(awake.current, performance.now() + dur + 100);
    };
    const ok = GATEWAYS[gwI].has.includes(OPS[opI].ep);

    (async () => {
      setResult(null);
      setPhase('toApi');
      fire('w1', '#a9e4d7', TIMING.wire);
      await wait(TIMING.wire);
      setPhase('atApi');
      await wait(TIMING.think);
      if (ok) {
        setPhase('toDriver');
        fire('w2', '#86d3ff', TIMING.call);
        await wait(TIMING.call);
        setPhase('atDriver');
        await wait(TIMING.think);
        setPhase('fromDriver');
        fire('w2', '#86d3ff', TIMING.call, true);
        await wait(TIMING.call);
        setPhase('return');
        fire('w3', '#8ef0a8', TIMING.ret);
      } else {
        setPhase('missing');
        await wait(TIMING.call + TIMING.think * 2);
        setPhase('refused');
        fire('w3', '#ff7a7a', TIMING.ret);
      }
      await wait(TIMING.ret);
      setResult(ok ? 'ok' : 'refused');
      setPhase('done');
      await wait(TIMING.rest);
    })()
      .then(() => {
        if (my === token.current) setPhase('idle');
      })
      .catch(() => {});
  }, []);

  /* --- the tour --- */
  useEffect(() => {
    if (!visible || phase !== 'idle') return undefined;
    const delay = Math.max(250, holdUntil.current - Date.now());
    const t = setTimeout(() => {
      tourIdx.current = (tourIdx.current + 1) % TOUR.length;
      const stop = TOUR[tourIdx.current];
      const d = mod(stop.gw - mod(posRef.current, N), N);
      const nextPos = posRef.current + (d > N / 2 ? d - N : d);
      setPhase('swap');
      setResult(null);
      setPos(nextPos);
      // Kept outside this effect: the phase change re-runs the effect, and its
      // cleanup must not cancel the next run.
      clearTimeout(pending.current);
      pending.current = setTimeout(() => {
        setOpIndex(stop.op);
        run(stop.op, stop.gw);
      }, TIMING.rotate);
    }, delay);
    return () => clearTimeout(t);
  }, [visible, phase, run]);

  // If a swap is ever left hanging, carry on.
  useEffect(() => {
    if (phase !== 'swap') return undefined;
    const t = setTimeout(() => phaseRef.current === 'swap' && setPhase('idle'), TIMING.rotate + 1500);
    return () => clearTimeout(t);
  }, [phase]);

  const started = useRef(false);
  useEffect(() => {
    if (visible && !started.current) {
      started.current = true;
      run(opIndexRef.current, mod(posRef.current, N));
    }
  }, [visible, run]);

  const takeOver = () => {
    holdUntil.current = Date.now() + TIMING.resume;
    clearTimeout(pending.current);
  };
  const chooseOp = (i) => {
    takeOver();
    setOpIndex(i);
    run(i, gwIndex);
  };
  const turn = (delta) => {
    takeOver();
    token.current++;
    setPhase('swap');
    setResult(null);
    const next = pos + delta;
    setPos(next);
    pending.current = setTimeout(() => run(opIndexRef.current, mod(next, N)), TIMING.rotate);
  };
  const goTo = (i) => {
    const d = mod(i - gwIndex, N);
    if (d) turn(d > N / 2 ? d - N : d);
  };

  useEffect(() => () => clearTimeout(pending.current), []);

  /* --- visibility, tilt and wires --- */
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '80px' });
    io.observe(stageRef.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let first = true;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const stage = stageRef.current;
      if (!stage) return;
      const tl = tilt.current;
      const tilting = Math.abs(tl.tx - tl.x) > 0.01 || Math.abs(tl.ty - tl.y) > 0.01;
      if (!first && !tilting && !pulse.current && now > awake.current) return;
      first = false;
      if (tilting) {
        tl.x += (tl.tx - tl.x) * 0.08;
        tl.y += (tl.ty - tl.y) * 0.08;
      } else {
        tl.x = tl.tx;
        tl.y = tl.ty;
      }
      if (sceneRef.current && !reduce) {
        sceneRef.current.style.transform = `rotateX(${(6 + tl.y).toFixed(2)}deg) rotateY(${tl.x.toFixed(2)}deg)`;
      }

      const o = stage.getBoundingClientRect();
      const p = ports.current;
      const curOp = OPS[opIndexRef.current];
      const e = epIndex(curOp.ep);
      const g = GATEWAYS[mod(posRef.current, N)];
      const opPort = p.op[opIndexRef.current];
      const apiIn = p.apiIn[e];
      const apiOut = p.apiOut[e];
      const drvPort = p.drv[`${g.id}-${curOp.ep}`];
      if (!opPort || !apiIn || !apiOut || !drvPort || !p.apiResult || !p.portalIn) return;
      const paths = {
        w1: curve(center(opPort, o), center(apiIn, o)),
        w2: curve(center(apiOut, o), center(drvPort, o)),
        w3: curve(center(p.apiResult, o), center(p.portalIn, o), Math.max(90, o.height * 0.11)),
      };
      Object.entries(paths).forEach(([k, d]) => {
        wires.current[k]?.setAttribute('d', d);
        flows.current[k]?.setAttribute('d', d);
      });

      const pl = pulse.current;
      const dot = pulseEl.current;
      if (pl && dot) {
        const k = Math.min(1, (now - pl.t0) / pl.dur);
        const path = wires.current[pl.wire];
        if (path && k < 1) {
          const len = path.getTotalLength();
          const pt = path.getPointAtLength(len * (pl.reverse ? 1 - ease(k) : ease(k)));
          dot.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
          dot.style.opacity = 1;
          dot.style.color = pl.color;
        } else {
          dot.style.opacity = 0;
          if (k >= 1) pulse.current = null;
        }
      }
    };
    raf = requestAnimationFrame(loop);
    const onResize = () => wake(300);
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [visible]);

  useEffect(() => {
    wake(TIMING.rotate + 300);
  }, [pos, opIndex, phase, result]);

  const onPointerMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = stageRef.current.getBoundingClientRect();
    tilt.current.tx = ((e.clientX - r.left) / r.width - 0.5) * 10;
    tilt.current.ty = -((e.clientY - r.top) / r.height - 0.5) * 6;
  };
  const onPointerLeave = () => {
    tilt.current.tx = 0;
    tilt.current.ty = 0;
  };

  /* --- state for rendering --- */
  const refusedRun = phase === 'missing' || phase === 'refused' || (phase === 'done' && result === 'refused');
  const live = {
    app: phase === 'toApi' || phase === 'done',
    api: ['atApi', 'fromDriver', 'return', 'missing', 'refused'].includes(phase),
    gw: ['toDriver', 'atDriver'].includes(phase),
  };
  const liveClass = (key) => (live[key] ? (refusedRun && key !== 'gw' ? 'is-live is-bad' : 'is-live') : '');
  const apiLit = ['atApi', 'toDriver', 'atDriver', 'fromDriver', 'missing', 'return', 'refused'].includes(phase);
  const drvLit = ['atDriver', 'fromDriver'].includes(phase);
  const drvMissing = ['missing', 'refused'].includes(phase) || (phase === 'done' && result === 'refused');

  const lit = (wire) =>
    (wire === 'w1' && phase === 'toApi') ||
    (wire === 'w2' && (phase === 'toDriver' || phase === 'fromDriver' || phase === 'atDriver')) ||
    (wire === 'w3' && (phase === 'return' || phase === 'refused'));

  return (
    <div className="pd" ref={stageRef} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
      <svg className="pd__wires" aria-hidden="true">
        <defs>
          <filter id="pd-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>
        {['w1', 'w2', 'w3'].map((w) => (
          <g key={w}>
            <path
              ref={(el) => (wires.current[w] = el)}
              className={`pd__wire pd__wire--${w} ${lit(w) ? 'is-lit' : ''} ${
                (w === 'w3' && phase === 'refused') || (w === 'w2' && drvMissing) ? 'is-error' : ''
              }`}
            />
            <path ref={(el) => (flows.current[w] = el)} className={`pd__flow pd__flow--${w} ${w === 'w2' && drvMissing ? 'is-off' : ''}`} />
          </g>
        ))}
        <g ref={pulseEl} className="pd__pulse" style={{ opacity: 0 }}>
          <circle r="10" fill="currentColor" filter="url(#pd-glow)" opacity="0.8" />
          <circle r="4.5" fill="#fff" />
        </g>
      </svg>

      <div className="pd__scene" ref={sceneRef}>
        {/* Layer 1: the app */}
        <section className="pd__col pd__col--app">
          <p className="pd__layer-label">1 · The app</p>
          <div className={`node node--app ${liveClass('app')}`}>
            <header className="node__head">
              <span className="node__dot" />
              <span className="node__title">Pharmacy portal</span>
              <span className="node__kind">app</span>
            </header>
            <ul className="node__rows">
              {OPS.map((o, i) => (
                <li key={o.id}>
                  <button
                    type="button"
                    className={`row row--op ${i === opIndex ? 'is-active' : ''}`}
                    onClick={() => chooseOp(i)}
                  >
                    <span className="row__label">{o.label}</span>
                    {i === opIndex && result && (
                      <span className={`row__result row__result--${result}`}>{result === 'ok' ? '✓' : '✕'}</span>
                    )}
                    <span className="port port--out" ref={(el) => (ports.current.op[i] = el)} />
                  </button>
                </li>
              ))}
            </ul>
            <p className="node__foot">One answer back, every time</p>
            <span className="port port--bottom port--result" ref={(el) => (ports.current.portalIn = el)} />
          </div>
        </section>

        {/* Layer 2: the API service and its endpoints */}
        <section className="pd__col pd__col--api">
          <p className="pd__layer-label">2 · API service</p>
          <div className={`node node--api ${liveClass('api')}`}>
            <header className="node__head">
              <span className="node__dot" />
              <span className="node__title">Payments API</span>
              <span className="node__kind">endpoints</span>
            </header>
            <p className="node__prefix">/v1/gateways/:gateway</p>
            <ol className="node__rows">
              {ENDPOINTS.map((e, i) => {
                const active = e.id === op.ep && apiLit;
                const refused = active && (phase === 'missing' || phase === 'refused');
                return (
                  <li key={e.id} className={`ep ${active ? 'is-active' : ''} ${refused ? 'is-refused' : ''}`}>
                    <span className="port port--in" ref={(el) => (ports.current.apiIn[i] = el)} />
                    <span className={`ep__method ep__method--${e.method.toLowerCase()}`}>{e.method}</span>
                    <span className="ep__path">{e.path}</span>
                    <span className="port port--out" ref={(el) => (ports.current.apiOut[i] = el)} />
                  </li>
                );
              })}
            </ol>
            <p className="node__foot">Same endpoints for every processor</p>
            <span className="port port--bottom port--result" ref={(el) => (ports.current.apiResult = el)} />
          </div>
        </section>

        {/* Layer 3: the driver of choice, on a wheel */}
        <section className="pd__col pd__col--drum">
          <p className="pd__layer-label">3 · Driver of choice</p>
          <div className="drum">
            <div className="drum__wheel" style={{ transform: `translateZ(calc(var(--drum-r) * -1)) rotateX(${-pos * STEP}deg)` }}>
              {GATEWAYS.map((g, i) => {
                const dist = Math.min(mod(i - gwIndex, N), mod(gwIndex - i, N));
                const front = dist === 0;
                return (
                  <div
                    key={g.id}
                    className={`node node--gw ${front ? 'is-front' : ''} ${front && live.gw ? 'is-live' : ''} ${
                      front && drvMissing ? 'is-live is-bad' : ''
                    }`}
                    style={{
                      transform: `rotateX(${i * STEP}deg) translateZ(var(--drum-r))`,
                      opacity: [1, 0.45, 0.12, 0.03][Math.min(dist, 3)],
                    }}
                    onClick={() => !front && goTo(i)}
                  >
                    <header className="node__head">
                      <span className="node__dot" />
                      <span className="node__title">Gateway {g.id}</span>
                      <span className="node__kind">{g.has.length}/8</span>
                    </header>
                    <ul className="dep-list">
                      {ENDPOINTS.map((e) => {
                        const has = g.has.includes(e.id);
                        const target = front && e.id === op.ep;
                        return (
                          <li
                            key={e.id}
                            className={`dep ${has ? '' : 'is-missing'} ${target && drvLit ? 'is-hit' : ''} ${
                              target && drvMissing ? 'is-refused' : ''
                            }`}
                          >
                            <span className="port port--in" ref={(el) => (ports.current.drv[`${g.id}-${e.id}`] = el)} />
                            <span className="dep__label">{e.label}</span>
                            <span className="dep__mark">{has ? '✓' : '—'}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="drum__controls">
            <button type="button" className="drum__arrow" onClick={() => turn(-1)} aria-label="Previous driver">
              ▲
            </button>
            <div className="drum__chips">
              {GATEWAYS.map((g, i) => (
                <button
                  key={g.id}
                  type="button"
                  className={i === gwIndex ? 'is-on' : ''}
                  onClick={() => goTo(i)}
                  aria-label={`Gateway ${g.id}`}
                >
                  {g.id}
                </button>
              ))}
            </div>
            <button type="button" className="drum__arrow" onClick={() => turn(1)} aria-label="Next driver">
              ▼
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
