import React, { useCallback, useEffect, useRef, useState } from 'react';
import LiquidGlass from '../glass/LiquidGlass';
import photos from '../data/photos';
import foggy from '../assets/photos/Foggy.jpg';
import './Photography.css';

export default function Photography() {
  const [open, setOpen] = useState(null);
  const opener = useRef(null);

  const show = (i, e) => {
    opener.current = e.currentTarget;
    setOpen(i);
  };

  const close = useCallback(() => {
    setOpen(null);
    opener.current?.focus();
  }, []);

  return (
    <main className="gallery-page">
      <header className="gallery-hero" data-parallax data-progress>
        <div className="gallery-hero__media" data-speed="-0.4">
          <img decoding="async" src={foggy} alt="" />
        </div>
        <div className="gallery-hero__shade" />
        <div className="container gallery-hero__inner">
          <p className="eyebrow">{photos.length} frames</p>
          <h1 className="gallery-hero__title">Photography</h1>
          <p className="gallery-hero__sub">
            These are some of my favourite photos I've taken over the years. Enjoy!
          </p>
        </div>
      </header>

      <section className="container gallery" aria-label="Photos">
        {photos.map((p, i) => (
          <button key={p.title} type="button" className="gallery__item" onClick={(e) => show(i, e)}>
            <img decoding="async" src={p.src} width={p.width} height={p.height} alt={p.title} loading="lazy" />
            <LiquidGlass as="span" className="gallery__caption" radius={999} frost={false}>
              {p.title}
            </LiquidGlass>
          </button>
        ))}
      </section>

      {open !== null && <Lightbox index={open} setIndex={setOpen} onClose={close} />}
    </main>
  );
}

function Lightbox({ index, setIndex, onClose }) {
  const closeRef = useRef(null);
  const swipe = useRef(null);
  const n = photos.length;
  const photo = photos[index];
  const go = useCallback((step) => setIndex((i) => (i + step + n) % n), [n, setIndex]);

  useEffect(() => {
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [go, onClose]);

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={photo.title}
      onClick={onClose}
      onPointerDown={(e) => {
        swipe.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (swipe.current === null) return;
        const dx = e.clientX - swipe.current;
        swipe.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      <img
        key={photo.full}
        className="lightbox__img"
        src={photo.full}
        decoding="async"
        alt={photo.title}
        onClick={(e) => e.stopPropagation()}
        draggable="false"
      />

      <LiquidGlass
        as="button"
        type="button"
        ref={closeRef}
        className="lightbox__btn lightbox__close"
        radius={999}
        rim={12}
        interactive
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Close"
      >
        <span aria-hidden="true">✕</span>
      </LiquidGlass>

      <LiquidGlass
        as="button"
        type="button"
        className="lightbox__btn lightbox__prev"
        radius={999}
        rim={12}
        interactive
        onClick={(e) => {
          e.stopPropagation();
          go(-1);
        }}
        aria-label="Previous photo"
      >
        <span aria-hidden="true">←</span>
      </LiquidGlass>

      <LiquidGlass
        as="button"
        type="button"
        className="lightbox__btn lightbox__next"
        radius={999}
        rim={12}
        interactive
        onClick={(e) => {
          e.stopPropagation();
          go(1);
        }}
        aria-label="Next photo"
      >
        <span aria-hidden="true">→</span>
      </LiquidGlass>

      <LiquidGlass className="lightbox__meta" radius={999} rim={12} onClick={(e) => e.stopPropagation()}>
        <span className="lightbox__title">{photo.title}</span>
        <span className="lightbox__count">
          {index + 1} / {n}
        </span>
      </LiquidGlass>
    </div>
  );
}
