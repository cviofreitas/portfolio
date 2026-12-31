import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import LiquidGlass from '../glass/LiquidGlass';
import ProjectRow from '../components/ProjectRow';
import { featured, earlier, skills } from '../data/projects';
import photos from '../data/photos';
import me from '../assets/photos/Portrait.jpg';
import heroPhoto from '../assets/photos/GoldenGateBridge.jpg';
import isolated from '../assets/photos/Isolated.jpg';
import sunset from '../assets/photos/TurquoiseSunset.jpg';
import './Home.css';

const PREVIEW = [0, 4, 9, 23].map((i) => photos[i]);

export function scrollToSection(id, behavior = 'smooth') {
  if (id === 'home') {
    window.scrollTo({ top: 0, behavior });
    return;
  }
  const el = document.getElementById(id);
  if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior });
}

export default function Home({ onSection, lockRef }) {
  const location = useLocation();

  // Arriving from another page with a section to show.
  useEffect(() => {
    const target = location.state?.to;
    if (target) requestAnimationFrame(() => scrollToSection(target, 'auto'));
  }, [location.state]);

  // Keep the nav lens on the section being read.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        if (lockRef.current > Date.now()) return;
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) onSection(hit.target.dataset.nav);
      },
      { rootMargin: '-45% 0px -54% 0px' }
    );
    document.querySelectorAll('[data-nav]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [onSection, lockRef]);

  return (
    <main className="home">
      {/* ---------- Hero ---------- */}
      <section id="home" className="hero" data-nav="home" data-parallax data-progress>
        <div className="hero__media" data-speed="-0.4">
          <img decoding="async" src={heroPhoto} alt="" />
        </div>
        <div className="hero__shade" />

        <div className="container hero__grid">
          <div className="hero__copy">
            <LiquidGlass as="p" className="hero__hello" radius={999} rim={12}>
              <span className="dot" aria-hidden="true" /> Hi, I'm Caio Freitas
            </LiquidGlass>
            <h1 className="hero__title">I design and build software that feels effortless.</h1>
            <p className="hero__intro">
              Software developer, photographer and architect. I bring the world of design and creativity
              to the digital realm: interfaces that marry form and function.
            </p>
            <div className="hero__actions">
              <LiquidGlass
                as="button"
                type="button"
                className="button button--primary"
                radius={999}
                rim={12}
                interactive
                onClick={() => scrollToSection('work')}
              >
                See my work <span aria-hidden="true">↓</span>
              </LiquidGlass>
              <LiquidGlass as={Link} to="/photography" className="button" radius={999} rim={12} interactive>
                Photography <span aria-hidden="true">→</span>
              </LiquidGlass>
            </div>
          </div>

          <div className="hero__portrait" data-parallax>
            <div className="hero__glow" aria-hidden="true" />
            {/* Parallax moves plain wrappers: Chrome won't run the motion on the
                compositor when the moving element is itself a glass surface. */}
            <div className="hero__frame-wrap" data-speed="-0.06">
              <LiquidGlass className="hero__frame" radius={40} rim={22} bezel={28}>
                <img decoding="async" src={me} alt="Caio Freitas on the Brooklyn waterfront" />
              </LiquidGlass>
            </div>
            <div className="hero__tag-wrap" data-speed="0.12">
              <LiquidGlass className="hero__tag" radius={999} rim={12}>
                <span className="dot" aria-hidden="true" /> Now building 503 Success
              </LiquidGlass>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- About ---------- */}
      <section id="about" className="section about" data-nav="about">
        <div className="container about__grid">
          <div className="about__copy">
            <p className="eyebrow">01 · About</p>
            <h2 className="display">
              Where architecture <em>meets</em> code.
            </h2>
            <p className="lede">
              With over 3 years of software development, design and project management experience, I've
              worked on several projects including Davey Award winning websites, and developed frontend
              code in collaboration with Webby Award winning UI/UX teams.
            </p>
          </div>

          <LiquidGlass className="about__panel" radius={36} refract={false}>
            <p>
              My background in architecture is a blend of aesthetics and functionality. It lets me create
              digital spaces that marry <strong>form</strong> and <strong>function</strong>. As an
              architect designs buildings, I craft UI/UX where every pixel and interaction is considered,
              turning web pages into experiences that <strong>invite, captivate and inspire</strong>.
            </p>
            <p className="eyebrow about__tools">Tools I use</p>
            <ul className="skills" aria-label="Skills">
              {skills.map((s) => (
                <li key={s}>
                  <LiquidGlass as="span" className="chip" radius={999} frost={false}>
                    {s}
                  </LiquidGlass>
                </li>
              ))}
            </ul>
          </LiquidGlass>
        </div>
      </section>

      {/* ---------- Quote band ---------- */}
      <section className="band" data-nav="about" data-parallax aria-label="Quote">
        <div className="band__media" data-speed="-0.3">
          <img decoding="async" src={isolated} alt="" loading="lazy" />
        </div>
        <div className="band__shade" />
        <div className="container band__inner">
          <LiquidGlass as="figure" className="quote" radius={40} rim={26} bezel={34}>
            <blockquote>
              “Every line of code is an architectural blueprint, and every user interface is a work of
              art.”
            </blockquote>
          </LiquidGlass>
        </div>
      </section>

      {/* ---------- Work ---------- */}
      <section id="work" className="section work" data-nav="work">
        <div className="container">
          <header className="section__head">
            <p className="eyebrow">02 · Selected work</p>
            <h2 className="display display--xl">
              Things I've <em>built</em>
            </h2>
          </header>

          <div className="projects">
            {featured.map((p, i) => (
              <ProjectRow key={p.title} project={p} index={i} />
            ))}
          </div>

          <header className="section__head section__head--small">
            <p className="eyebrow">Earlier experiments</p>
            <h3 className="display display--md">
              Where it <em>started</em>
            </h3>
          </header>
          <div className="mini-grid">
            {earlier.map((p) => (
              <LiquidGlass as="article" key={p.title} className="mini" radius={26} frost={false}>
                <a href={p.link} target="_blank" rel="noreferrer" className="mini__shot">
                  <img decoding="async" src={p.image} alt={`${p.title} screenshot`} loading="lazy" />
                </a>
                <div className="mini__body">
                  <p className="eyebrow">{p.subtitle}</p>
                  <h4>{p.title}</h4>
                  <p>{p.description}</p>
                  <div className="mini__links">
                    <a href={p.link} target="_blank" rel="noreferrer">
                      Visit ↗
                    </a>
                    {p.code && (
                      <a href={p.code} target="_blank" rel="noreferrer">
                        {p.codeLabel || 'Code'} ↗
                      </a>
                    )}
                  </div>
                </div>
              </LiquidGlass>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Photography ---------- */}
      <section id="photography" className="band band--tall" data-nav="photography" data-parallax>
        <div className="band__media" data-speed="-0.3">
          <img decoding="async" src={sunset} alt="" loading="lazy" />
        </div>
        <div className="band__shade band__shade--soft" />
        <div className="container band__inner band__inner--start">
          <LiquidGlass className="photo-card" radius={40} rim={24} bezel={32}>
            <p className="eyebrow">03 · Photography</p>
            <h2 className="display">
              Through the <em>lens</em>
            </h2>
            <p>Some of my favourite photos I've taken over the years.</p>
            <div className="photo-card__strip">
              {PREVIEW.map((ph) => (
                <img decoding="async" key={ph.title} src={ph.src} alt={ph.title} loading="lazy" />
              ))}
            </div>
            <LiquidGlass as={Link} to="/photography" className="button" radius={999} rim={12} interactive>
              View the gallery <span aria-hidden="true">→</span>
            </LiquidGlass>
          </LiquidGlass>
        </div>
      </section>

      {/* ---------- Contact ---------- */}
      <section id="contact" className="section contact" data-nav="contact">
        <div className="container">
          <p className="eyebrow">04 · Contact</p>
          <h2 className="contact__title">
            Let's build <em>something</em> together.
          </h2>
          <div className="contact__links">
            <LiquidGlass
              as="a"
              href="https://github.com/cviofreitas"
              target="_blank"
              rel="noreferrer"
              className="button button--lg"
              radius={999}
              rim={14}
              interactive
            >
              GitHub <span aria-hidden="true">↗</span>
            </LiquidGlass>
          </div>
        </div>
        <footer className="footer container">
          <span>© {new Date().getFullYear()} Caio Freitas</span>
          <span>Designed and built by Caio</span>
        </footer>
      </section>
    </main>
  );
}
