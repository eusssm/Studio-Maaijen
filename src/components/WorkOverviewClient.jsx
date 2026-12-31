'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sized, SplitChars, SiteOverlays, SiteNav, SiteFooter } from './studio-chrome';
import '../app/drukklaar.css';
import '../app/mobius-scandi.css';

gsap.registerPlugin(ScrollTrigger);

/* ─────────────────────────────────────────────────────────────
   Werk — 2-koloms 1800px editorial overzicht (1 kolom op mobiel)
   Met zachte on-scroll reveal via GSAP ScrollTrigger.
   ───────────────────────────────────────────────────────────── */

const CASE_SUBTITLE_OVERRIDES = {
  'de-kindertelefoon': 'Een platform dat luistert: redesign voor 45 jaar vertrouwen',
  enova: 'Internationaal energieplatform: van kijken naar realtime sturen',
  spotta: 'Eén schaalbaar platform voor 14,7 miljoen huishoudens, bezorgers en adverteerders',
  bluebricks: 'Nieuw digitaal platform voor een team van hands-on veranderpartners',
};

function caseDescription(proj) {
  const slug = (proj.slug || '').toLowerCase();
  const raw = (proj.introText || '').replace(/\s*\n\s*/g, ' ').trim();
  if (
    CASE_SUBTITLE_OVERRIDES[slug] &&
    (!raw || raw.toLowerCase() === 'van strategie naar werkelijkheid' || raw.toLowerCase().includes('nieuw digitale platform'))
  ) {
    return CASE_SUBTITLE_OVERRIDES[slug];
  }
  return raw || CASE_SUBTITLE_OVERRIDES[slug] || '';
}

function initList(list) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const ctx = gsap.context(() => {
    gsap.from('[data-wk-list-char]', { yPercent: 100, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.05 });

    gsap.utils.toArray('.wk-item').forEach(item => {
      const media = item.querySelector('.wk-item-media');
      const img = item.querySelector('.wk-item-media img');
      const body = item.querySelectorAll('.wk-item-title, .wk-item-desc, .wk-item-cat');

      gsap
        .timeline({ scrollTrigger: { trigger: item, start: 'top 92%', once: true } })
        .fromTo(
          media,
          { clipPath: 'inset(10% 0% 0% 0%)', y: 36 },
          { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 1.1, ease: 'expo.out' }
        )
        .fromTo(img, { scale: 1.06 }, { scale: 1, duration: 1.3, ease: 'expo.out' }, 0)
        .fromTo(body, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.06 }, 0.25);

      if (img) {
        gsap.fromTo(
          img,
          { yPercent: -2.5 },
          {
            yPercent: 2.5,
            ease: 'none',
            scrollTrigger: { trigger: media, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
          }
        );
      }
    });
  }, list);
  return () => ctx.revert();
}

export default function WorkOverviewClient({ projects = [], homepage }) {
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const list = useMemo(() => projects.filter(p => p?.slug), [projects]);

  /* Globale site-motion (nav, cursor, footer) */
  useEffect(() => {
    let cleanup = null;
    let cancelled = false;
    import('./home-animations').then(mod => {
      if (cancelled || !rootRef.current) return;
      cleanup = mod.initHomeMotion(rootRef.current);
    });
    return () => {
      cancelled = true;
      if (cleanup) cleanup();
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen);
    return () => document.body.classList.remove('menu-open');
  }, [menuOpen]);

  useEffect(() => {
    if (!list.length || !listRef.current) return;
    const teardown = initList(listRef.current);
    requestAnimationFrame(() => ScrollTrigger.refresh());
    return teardown;
  }, [list]);

  return (
    <div className="h-root h-subpage wk-page is-list-view" ref={rootRef} id="top">
      <SiteOverlays />
      <SiteNav menuOpen={menuOpen} setMenuOpen={setMenuOpen} />

      <section className="wk-list" ref={listRef} aria-label="Alle cases">
        <h1 className="wk-list-title">
          <SplitChars text="Werk" attr="data-wk-list-char" />
        </h1>
        <ul className="wk-items">
          {list.map((proj, idx) => {
            const name = proj.client || proj.title;
            const cats = proj.categories?.map(c => c.name).filter(Boolean) || [];
            const desc = caseDescription(proj);
            return (
              <li key={proj.slug} className="wk-item">
                <Link href={`/work/${proj.slug}`} className="wk-item-link" data-h-cursor="BEKIJK">
                  <span className="wk-item-media">
                    {proj.coverImage?.url ? (
                      <img
                        src={sized(proj.coverImage.url, 1400)}
                        alt={proj.title || name}
                        loading={idx < 4 ? 'eager' : 'lazy'}
                        decoding="async"
                      />
                    ) : null}
                  </span>
                  <span className="wk-item-body">
                    <span className="wk-item-title">{name}</span>
                    {desc ? <span className="wk-item-desc">{desc}</span> : null}
                    <span className="wk-item-cat">{cats.join(' · ') || proj.projectType || 'Case'}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="wk-list-footer">
        <SiteFooter tagline={homepage?.footerTagline} location={homepage?.footerLocation} copyright={homepage?.footerCopyright} />
      </div>
    </div>
  );
}
