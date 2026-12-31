import React, { useCallback, useEffect, useRef, useState } from 'react';
import LiquidGlass from '../../glass/LiquidGlass';
import { Stage } from '../../three/shared';
import CubeScene from './CubeScene';
import { QUESTIONS, THEMES } from './botScript';
import './BotDiagram.css';

const TIMING = { ask: 350, turn: 900, perChar: 4, perWord: 26, found: 500, hold: 2400, release: 500 };
const STOPS = 16; // points the search string visits
// Matches CubeScene: the string takes 90 ms per hop.
const SEARCH_MS = (STOPS + 1) * 90 + 150;
const IDLE_LOG = ['idle ▸ waiting for a question'];

/* A hard-coded replay: a physician asks, the knowledge cube turns to the
   right section, the agent reads a handful of points (streaming what it
   reads), and the answer streams into the chat. It runs on its own while on
   screen; picking a question jumps to it, then the tour carries on. */
export default function BotDiagram() {
  const rootRef = useRef(null);
  const msgRef = useRef(null);
  const stateRef = useRef({ section: -1, request: null, plan: null, searchAt: null, foundAt: null });
  const boxRef = useRef(null);
  const portRef = useRef(null);
  const searchRef = useRef(null);
  const keptRef = useRef(null);
  const searchMeshRef = useRef(null);
  const keptMeshRef = useRef(null);
  const agentRef = useRef(null);
  const agentOutRef = useRef(null);
  const chatPortRef = useRef(null);
  const linkRef = useRef(null);
  const pulseRef = useRef(null);
  const overlay = useRef({
    agent: agentRef,
    agentOut: agentOutRef,
    chatPort: chatPortRef,
    link: linkRef,
    pulse: pulseRef,
    box: boxRef,
    port: portRef,
    search: searchRef,
    kept: keptRef,
    searchMesh: searchMeshRef,
    keptMesh: keptMeshRef,
  }).current;
  const token = useRef(0);
  const pending = useRef(0);
  const ids = useRef(0);

  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState(false);
  const [log, setLog] = useState(IDLE_LOG);
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(-1);
  const [theme, setTheme] = useState(null);
  const [visible, setVisible] = useState(false);

  const run = useCallback((qi) => {
    const my = ++token.current;
    clearTimeout(pending.current);
    const alive = () => my === token.current;
    const wait = (ms) => new Promise((res, rej) => setTimeout(() => (alive() ? res() : rej(new Error('cancel'))), ms));
    const item = QUESTIONS[qi];
    const st = stateRef.current;

    (async () => {
      setActive(qi);
      setTyping(false);
      // Keep the last couple of exchanges so the chat never overflows.
      setMessages((m) => [...m.slice(-3), { id: ++ids.current, role: 'user', text: item.q }]);
      st.askAt = performance.now() / 1000;
      st.answerAt = null;
      await wait(TIMING.ask);

      setTyping(true);
      setBusy(true);
      setLog(['question ▸ received']);
      st.section = THEMES.indexOf(item.theme);
      setTheme(null);
      st.plan = null;
      st.searchAt = null;
      st.foundAt = null;
      await wait(TIMING.turn);

      // Search: ask the scene for a path through points that will stay in
      // view, then one string hops along it while the log streams.
      st.plan = null;
      st.request = { section: st.section, seed: qi + 1, stops: STOPS, keep: 6 };
      for (let tries = 0; tries < 30 && !st.plan; tries++) await wait(16);
      st.request = null;
      const keep = st.plan ? st.plan.keep : [];
      const searchStart = performance.now();
      st.searchAt = searchStart / 1000;
      const lines = [];
      for (const line of item.log) {
        lines.push('');
        for (let c = 0; c < line.length; c += 3) {
          lines[lines.length - 1] = line.slice(0, c + 3);
          setLog(['question ▸ received', ...lines]);
          await wait(TIMING.perChar * 3);
        }
        await wait(40);
      }
      await wait(Math.max(0, SEARCH_MS - (performance.now() - searchStart)));

      // Found: only the pieces it used stay lit, and the section's title
      // animates in now that every point is connected.
      st.foundAt = performance.now() / 1000;
      setTheme(item.theme);
      setLog(['question ▸ received', ...lines, `found ▸ ${keep.length} relevant pieces`]);
      await wait(TIMING.found);

      // Stream the answer in, word by word.
      setTyping(false);
      st.answerAt = performance.now() / 1000;
      const id = ++ids.current;
      const words = item.a.split(' ');
      setMessages((m) => [...m, { id, role: 'agent', text: '', sources: item.sources, done: false }]);
      for (let w = 1; w <= words.length; w++) {
        const text = words.slice(0, w).join(' ');
        setMessages((m) => m.map((x) => (x.id === id ? { ...x, text } : x)));
        await wait(TIMING.perWord);
      }
      setMessages((m) => m.map((x) => (x.id === id ? { ...x, done: true } : x)));
      setBusy(false);
      await wait(TIMING.hold);

      st.section = -1;
      st.plan = null;
      st.searchAt = null;
      st.foundAt = null;
      setTheme(null);
      setLog(IDLE_LOG);
      await wait(TIMING.release);
    })()
      .then(() => {
        if (alive()) pending.current = setTimeout(() => run((qi + 1) % QUESTIONS.length), 0);
      })
      .catch(() => {});
  }, []);

  // Run only while on screen.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '60px' });
    io.observe(rootRef.current);
    return () => io.disconnect();
  }, []);

  const resumeAt = useRef(0);
  useEffect(() => {
    if (visible) {
      run(resumeAt.current);
    } else {
      // Pause: cancel the current run and remember where to pick up.
      token.current++;
      clearTimeout(pending.current);
      resumeAt.current = active < 0 ? 0 : (active + 1) % QUESTIONS.length;
      stateRef.current.section = -1;
      stateRef.current.plan = null;
      stateRef.current.searchAt = null;
      stateRef.current.foundAt = null;
      setTyping(false);
      setBusy(false);
      setLog(IDLE_LOG);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, run]);

  useEffect(() => () => {
    token.current++;
    clearTimeout(pending.current);
  }, []);

  // Keep the newest message in view.
  useEffect(() => {
    const el = msgRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  return (
    <div className="bd" ref={rootRef}>
      <div className="bd__canvas" ref={boxRef}>
        <Stage camera={{ position: [1.35, 0.2, 9.2], fov: 40 }}>
          <CubeScene stateRef={stateRef} overlay={overlay} />
        </Stage>

        {/* One string from the agent, hopping across the points it checks. */}
        <svg className="bd__strings" aria-hidden="true">
          <path ref={searchMeshRef} className="bd__mesh" />
          <path ref={keptMeshRef} className="bd__mesh bd__mesh--kept" />
          <path ref={searchRef} className="bd__string" />
          <path ref={keptRef} className="bd__string bd__string--kept" />
          <path ref={linkRef} className="bd__link" />
          <circle ref={pulseRef} r="4.5" className="bd__pulse" />
        </svg>

        <div ref={agentRef} className={`bd-agent ${busy ? 'is-live' : ''}`}>
          <span ref={portRef} className="bd-agent__port" />
          <span ref={agentOutRef} className="bd-agent__port bd-agent__port--out" />
          <header className="bd-agent__head">
            <span className="bd-agent__dot" />
            <span className="bd-agent__title">Agent</span>
            <span className="bd-agent__kind">{busy ? 'researching' : 'idle'}</span>
          </header>
          <div className="bd-agent__log">
            {log.map((l, i) => (
              <div key={i} className="bd-agent__line">
                {l}
              </div>
            ))}
          </div>
        </div>

        <span className={`cube-label ${theme ? 'is-on' : ''}`}>{theme}</span>
        <p className="bd__legend">Each point is one piece of knowledge about the portal</p>
      </div>

      <LiquidGlass as="aside" className="bd__chat" radius={28} frost={false}>
        <span ref={chatPortRef} className="bd__chat-port" />
        <header className="bd__chat-head">
          <span className="bd__chat-dot" />
          <span className="bd__chat-title">Support assistant</span>
          <span className="bd__chat-tag">illustrative replay</span>
        </header>

        <div className="bd__messages" ref={msgRef} aria-live="polite">
          {messages.map((m) => (
            <div key={m.id} className={`msg msg--${m.role}`}>
              <p>{m.text}</p>
              {m.role === 'agent' && m.done && (
                <div className="msg__sources">
                  {m.sources.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
          {typing && (
            <div className="msg msg--agent msg--typing" aria-label="Researching">
              <span />
              <span />
              <span />
            </div>
          )}
        </div>

        <div className="bd__suggest">
          <p className="eyebrow">Try a question</p>
          <div className="bd__chips">
            {QUESTIONS.map((item, i) => (
              <button
                key={item.q}
                type="button"
                className={i === active ? 'is-on' : ''}
                onClick={() => run(i)}
              >
                {item.q}
              </button>
            ))}
          </div>
        </div>
      </LiquidGlass>
    </div>
  );
}
