import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import LiquidGlass from '../glass/LiquidGlass';
import './ProjectRow.css';

export default function ProjectRow({ project, index }) {
  const n = String(index + 1).padStart(2, '0');
  const navigate = useNavigate();
  return (
    <article className={`project ${index % 2 ? 'project--flip' : ''}`} data-parallax>
      <div className="project__media">
        {/* Parallax moves the plain wrappers, never the glass itself, so
            Chrome can run it on the compositor. */}
        <a
          href={project.page || project.link}
          {...(project.page ? {} : { target: '_blank', rel: 'noreferrer' })}
          onClick={(e) => {
            if (project.page) {
              e.preventDefault();
              navigate(project.page);
            }
          }}
          className="project__frame-link"
          data-speed="-0.04"
        >
          <LiquidGlass className="project__frame" radius={28} frost={false}>
            <img decoding="async" src={project.desktop} alt={`${project.title} on desktop`} loading="lazy" />
          </LiquidGlass>
        </a>
        {project.mobile && (
          <div className="project__phone-wrap" data-speed="0.14">
            <LiquidGlass className="project__phone" radius={34} rim={14} bezel={16}>
              <img decoding="async" src={project.mobile} alt={`${project.title} on a phone`} loading="lazy" />
            </LiquidGlass>
          </div>
        )}
      </div>

      <div className="project__info">
        <p className="project__num">{n}</p>
        <p className="eyebrow">{project.subtitle}</p>
        <h3 className="project__title">{project.title}</h3>
        <p className="project__desc">{project.description}</p>
        <p className="project__stack">{project.stack.join('  ·  ')}</p>
        <div className="project__links">
          {project.page ? (
            <LiquidGlass as={Link} to={project.page} className="button button--primary" radius={999} rim={12} interactive>
              View project <span aria-hidden="true">→</span>
            </LiquidGlass>
          ) : (
            <LiquidGlass
              as="a"
              href={project.link}
              target="_blank"
              rel="noreferrer"
              className="button"
              radius={999}
              rim={12}
              interactive
            >
              Visit site <span aria-hidden="true">↗</span>
            </LiquidGlass>
          )}
          {project.code && (
            <a className="text-link" href={project.code} target="_blank" rel="noreferrer">
              View code ↗
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
