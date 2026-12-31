import React from 'react';
import { Link } from 'react-router-dom';
import LiquidGlass from '../../glass/LiquidGlass';
import './Systems.css';

// Shared shell for the system case studies: intro, the interactive stage,
// headline numbers, the design decisions, and a link onward.
export default function SystemLayout({ eyebrow, title, intro, stack, note, stage, stats, decisions, next, theme }) {
  return (
    <main className={`system ${theme ? `system--${theme}` : ''}`}>
      <header className="system__hero container">
        <Link className="text-link system__back" to="/" state={{ to: 'work' }}>
          ← All work
        </Link>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="system__title">{title}</h1>
        <p className="system__intro">{intro}</p>
        <p className="project__stack">{stack.join('  ·  ')}</p>
      </header>

      <section className="system__stage" aria-label="Interactive diagram">
        {stage}
        {note && <p className="system__note">{note}</p>}
      </section>

      <section className="container system__stats" aria-label="By the numbers">
        {stats.map((s) => (
          <div key={s.label} className="stat">
            <span className="stat__value">{s.value}</span>
            <span className="stat__label">{s.label}</span>
          </div>
        ))}
      </section>

      <section className="container system__decisions">
        <p className="eyebrow">Design decisions</p>
        <h2 className="display display--md">
          Why it's <em>built this way</em>
        </h2>
        <div className="decisions">
          {decisions.map((d, i) => (
            <LiquidGlass as="article" key={d.title} className="decision" radius={28} frost={false}>
              <span className="decision__num">{String(i + 1).padStart(2, '0')}</span>
              <h3>{d.title}</h3>
              <p>{d.body}</p>
            </LiquidGlass>
          ))}
        </div>
      </section>

      <section className="container system__next">
        <p className="eyebrow">Next</p>
        <LiquidGlass as={Link} to={next.to} state={next.state} className="next-card" radius={36} rim={18} interactive>
          <span className="next-card__label">{next.label}</span>
          <span className="next-card__arrow" aria-hidden="true">→</span>
        </LiquidGlass>
      </section>
    </main>
  );
}
