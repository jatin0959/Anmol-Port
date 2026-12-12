'use client';

import { useEffect, useRef, useState } from 'react';
import { LINKS, PAGES, FILES, SKILLS, EXTRA_CHIPS, QUOTE } from './content';

/* ---------- shared bat emblem (original silhouette) ---------- */
const BAT_D =
  'M100 32 L107 12 L112 28 C126 30 139 23 146 10 C166 15 186 26 199 46 C187 41 175 43 167 54 C159 47 147 49 141 61 C133 55 121 57 115 67 C110 75 104 83 100 94 C96 83 90 75 85 67 C79 57 67 55 59 61 C53 49 41 47 33 54 C25 43 13 41 1 46 C14 26 34 15 54 10 C61 23 74 30 88 28 L93 12 Z';
const Bat = (props) => (
  <svg viewBox="0 0 200 100" {...props}>
    <path d={BAT_D} />
  </svg>
);
const BAT_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><path d="${BAT_D}"/></svg>`
)}")`;

/* ---------- deterministic generators (same output on server and client) ---------- */
function rng(seed) {
  return () => (
    (seed = Math.imul(seed ^ (seed >>> 15), 2246822507) ^ Math.imul(seed ^ (seed >>> 13), 3266489909)),
    ((seed ^= seed >>> 16) >>> 0) / 4294967296
  );
}
function skyline({ seed, base, minH, maxH, minW, maxW, fill, winOp, lit }) {
  const r = rng(seed);
  let x = -260;
  let out = '';
  while (x < 1860) {
    const w = minW + r() * (maxW - minW);
    const h = minH + r() * (maxH - minH);
    const y = base - h;
    out += `<rect x="${x | 0}" y="${y | 0}" width="${w | 0}" height="${(900 - y + 300) | 0}" fill="${fill}"/>`;
    const t = r();
    if (t < 0.22) out += `<rect x="${(x + w / 2 - 1.5) | 0}" y="${(y - 40 - r() * 50) | 0}" width="3" height="100" fill="${fill}"/>`;
    else if (t < 0.38) out += `<polygon points="${x | 0},${y | 0} ${(x + w / 2) | 0},${(y - 30 - r() * 40) | 0} ${(x + w) | 0},${y | 0}" fill="${fill}"/>`;
    else if (t < 0.5 && w > 60) {
      const tx = x + w * 0.3;
      out += `<rect x="${tx | 0}" y="${(y - 34) | 0}" width="30" height="24" fill="${fill}"/><polygon points="${(tx - 3) | 0},${(y - 34) | 0} ${(tx + 15) | 0},${(y - 48) | 0} ${(tx + 33) | 0},${(y - 34) | 0}" fill="${fill}"/><rect x="${(tx + 3) | 0}" y="${(y - 12) | 0}" width="2" height="12" fill="${fill}"/><rect x="${(tx + 25) | 0}" y="${(y - 12) | 0}" width="2" height="12" fill="${fill}"/>`;
    }
    if (winOp) {
      for (let wy = y + 14; wy < 900; wy += 20)
        for (let wx = x + 8; wx < x + w - 10; wx += 14)
          if (r() < lit) out += `<rect x="${wx | 0}" y="${wy | 0}" width="5" height="9" fill="#ffd60a" opacity="${(winOp * (0.35 + r() * 0.65)).toFixed(2)}"/>`;
    }
    x += w + (r() < 0.25 ? r() * 18 : 0);
  }
  return out;
}
const FAR = skyline({ seed: 11, base: 650, minH: 60, maxH: 260, minW: 40, maxW: 110, fill: '#141820', winOp: 0.35, lit: 0.1 });
const MID = skyline({ seed: 29, base: 760, minH: 90, maxH: 330, minW: 60, maxW: 150, fill: '#0b0d12', winOp: 0.7, lit: 0.13 });
const NEAR = skyline({ seed: 53, base: 900, minH: 60, maxH: 250, minW: 120, maxW: 260, fill: '#020203', winOp: 0, lit: 0 });
const STARS = (() => {
  const r = rng(7);
  let s = '';
  for (let i = 0; i < 110; i++)
    s += `<circle cx="${(r() * 1600) | 0}" cy="${(r() * 520) | 0}" r="${(0.4 + r() * 1.1).toFixed(1)}" opacity="${(0.2 + r() * 0.6).toFixed(2)}"/>`;
  return s;
})();
const BATS = (() => {
  const r = rng(99);
  return Array.from({ length: 16 }, () => ({
    delay: -(r() * 0.3).toFixed(3),
    off: r(),
    y: 0.08 + r() * 0.5,
    size: 0.35 + r() * 1.5,
    amp: 0.03 + r() * 0.06,
    ph: r() * 6.28,
    speed: 0.8 + r() * 0.9,
  }));
})();

const QUOTE_WORDS = QUOTE.split(' ').map((w) => ({ text: w.replace(/\*/g, ''), hl: w.startsWith('*') }));
const CONTACT = Object.entries(LINKS).filter(([, v]) => v);

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export default function Portfolio() {
  const root = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState(0);
  const swipeX = useRef(null);
  const n = PAGES.length;
  const go = (i) => setActive(((i % n) + n) % n);

  /* splash screen */
  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 1100);
    return () => clearTimeout(t);
  }, []);

  /* carousel swipe */
  useEffect(() => {
    const up = (e) => {
      if (swipeX.current === null) return;
      const dx = e.clientX - swipeX.current;
      swipeX.current = null;
      if (Math.abs(dx) > 50) setActive((a) => (a + (dx < 0 ? 1 : -1) + n) % n);
    };
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  }, [n]);

  /* scroll-driven scenes, reveals and counters */
  useEffect(() => {
    const el = root.current;
    const $ = (s) => el.querySelector(s);
    const $$ = (s) => [...el.querySelectorAll(s)];

    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }),
      { threshold: 0.15 }
    );
    $$('.reveal').forEach((e) => io.observe(e));

    let counted = false;
    const runCounters = () => {
      if (counted) return;
      counted = true;
      $$('[data-count]').forEach((c) => {
        const to = +c.dataset.count, dec = +(c.dataset.dec || 0), suf = c.dataset.suffix || '', t0 = performance.now();
        (function tick(t) {
          const k = clamp((t - t0) / 1300);
          c.textContent = (to * (1 - Math.pow(1 - k, 3))).toFixed(dec) + suf;
          if (k < 1) requestAnimationFrame(tick);
        })(t0);
      });
    };

    const hero = $('#hero'), city = $('#city');
    const strokes = $$('.stroke');
    strokes.forEach((s) => { s.style.strokeDasharray = 1; s.style.strokeDashoffset = 1; });
    const order = [[0.1, 0.24], [0.2, 0.34], [0.3, 0.44], [0.4, 0.5], [0.44, 0.54]];
    const paintAll = $('#paintAll'), eyes = $('#eyes'), portrait = $('#portrait'), heroName = $('#heroName'),
      heroFoot = $('#heroFoot'), heroCap = $('#heroCap'), wipe = $('#wipe'), yellowIn = $('#yellowIn'),
      far = $('#far'), mid = $('#mid'), near = $('#near'), signal = $('#signal'),
      stA = $('#stA'), stB = $('#stB'), stC = $('#stC'), bigBat = $('#bigBat'), blackOut = $('#blackOut'), quote = $('#quote');
    const batEls = $$('.bat.small');
    const qWords = $$('#quote span');

    const prog = (s) => { const r = s.getBoundingClientRect(); return clamp(-r.top / (r.height - window.innerHeight)); };
    const show = (s, p, a, b) => { const o = seg(p, a, a + 0.06) * (1 - seg(p, b - 0.06, b)); s.style.opacity = o; return o; };

    let raf;
    const frame = () => {
      const W = window.innerWidth, H = window.innerHeight;

      /* hero: paint the cowl on, zoom, then signal wipe */
      const hp = prog(hero);
      strokes.forEach((s, i) => { s.style.strokeDashoffset = 1 - ease(seg(hp, order[i][0], order[i][1])); });
      paintAll.setAttribute('opacity', seg(hp, 0.52, 0.58));
      eyes.setAttribute('opacity', seg(hp, 0.55, 0.62));
      eyes.style.filter = `drop-shadow(0 0 ${18 * seg(hp, 0.55, 0.7)}px #fff)`;
      portrait.style.transform = `translateX(-50%) scale(${1 + ease(seg(hp, 0.56, 0.92)) * 1.5})`;
      heroName.style.opacity = 1 - seg(hp, 0.5, 0.62);
      heroName.style.transform = `scale(${1 + hp * 0.25})`;
      heroFoot.style.opacity = 1 - seg(hp, 0.04, 0.12);
      heroCap.style.opacity = seg(hp, 0.62, 0.68) * (1 - seg(hp, 0.78, 0.84));
      wipe.style.clipPath = `circle(${ease(seg(hp, 0.8, 0.97)) * 130}% at 50% 36%)`;

      /* city: parallax push-in, text stages, bats */
      const cp = prog(city);
      yellowIn.style.opacity = 1 - seg(cp, 0, 0.09);
      const push = ease(cp);
      far.style.transform = `translate(${-push * 40}px,${push * 10}px) scale(${1 + push * 0.1})`;
      mid.style.transform = `translate(${-push * 110}px,${push * 30}px) scale(${1 + push * 0.22})`;
      near.style.transform = `translate(${-push * 240}px,${push * 90}px) scale(${1 + push * 0.45})`;
      signal.style.transform = `translate(${push * 30}px,${-push * 20}px)`;
      show(stA, cp, 0.1, 0.38);
      if (show(stB, cp, 0.42, 0.66) > 0.3) runCounters();
      show(stC, cp, 0.68, 0.9);
      const t = performance.now() / 1000;
      BATS.forEach((b, i) => {
        const k = ((cp * b.speed * 1.6 + b.off) % 1.25) - 0.12;
        const x = (1 - k) * W * 1.15 - W * 0.1;
        const y = (b.y + Math.sin(t * 1.3 + b.ph + k * 9) * b.amp) * H;
        batEls[i].style.transform = `translate(${x}px,${y}px) scale(${b.size}) rotate(${Math.sin(t * 2 + b.ph) * 8 - 6}deg)`;
        batEls[i].style.opacity = seg(cp, 0.05, 0.12) * (1 - seg(cp, 0.9, 0.96));
      });
      const bb = seg(cp, 0.84, 0.98);
      bigBat.style.opacity = bb > 0 ? 1 : 0;
      bigBat.style.transform = `translate(${W / 2 - 30}px,${H * 0.42}px) scale(${0.2 + Math.pow(bb, 2.4) * 90})`;
      blackOut.style.opacity = seg(cp, 0.93, 0.99);

      /* mission: words light up as the quote scrolls in */
      const qr = quote.getBoundingClientRect();
      const qp = clamp((H * 0.85 - qr.top) / (qr.height + H * 0.35));
      qWords.forEach((w, i) => w.classList.toggle('lit', i / qWords.length < qp));

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  const cardStyle = (k) => {
    let o = k - active;
    if (o > n / 2) o -= n;
    if (o < -n / 2) o += n;
    if (n % 2 === 0 && Math.abs(o) === n / 2) o = n / 2;
    const a = Math.abs(o);
    return {
      o,
      style: {
        transform: `translateX(${o * 68}%) translateZ(${-a * 160}px) rotateY(${o * -18}deg) scale(${1 - a * 0.12})`,
        opacity: a > 1 ? 0 : 1,
        filter: a ? 'brightness(.6)' : 'none',
        zIndex: 10 - a,
        pointerEvents: a > 1 ? 'none' : 'auto',
      },
    };
  };

  return (
    <div ref={root} style={{ '--batmask': BAT_MASK }}>
      <div className="grain" />
      <div id="loader" className={loaded ? 'done' : ''}><Bat /></div>

      <header>
        <a className="brand" href="#top"><span>Anmol</span><span>Jaiswal</span></a>
        <Bat className="hmark" />
        <a className="cta" href="#contact">Send the signal</a>
      </header>

      <main id="top">
        {/* ================= HERO ================= */}
        <section id="hero">
          <div className="stick">
            <div className="hero-name" id="heroName"><span className="a">Anmol</span><span className="b">Jaiswal</span></div>

            <div className="portrait" id="portrait">
              <img src="/assets/anmol.jpg" alt="Portrait of Anmol Jaiswal in a checked overshirt, cap and sunglasses" />
              <svg viewBox="0 0 1488 2000" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
                    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" />
                    <feDisplacementMap in="SourceGraphic" scale="46" />
                  </filter>
                  <mask id="paint" maskUnits="userSpaceOnUse" x="0" y="0" width="1488" height="2000">
                    <g filter="url(#rough)" fill="none" stroke="#fff" strokeLinecap="round">
                      <path className="stroke" pathLength="1" d="M400 210 L1060 330" strokeWidth="250" />
                      <path className="stroke" pathLength="1" d="M1080 440 L400 530" strokeWidth="250" />
                      <path className="stroke" pathLength="1" d="M400 660 L1060 610" strokeWidth="250" />
                      <path className="stroke" pathLength="1" d="M600 350 L570 40" strokeWidth="170" />
                      <path className="stroke" pathLength="1" d="M860 350 L880 40" strokeWidth="170" />
                    </g>
                    <rect id="paintAll" width="1488" height="2000" fill="#fff" opacity="0" />
                  </mask>
                  <linearGradient id="cowlG" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#23262d" /><stop offset=".45" stopColor="#0b0c0f" /><stop offset="1" stopColor="#000" />
                  </linearGradient>
                </defs>
                <g mask="url(#paint)">
                  <path fill="url(#cowlG)" d="M486 600 C474 470 492 372 552 318 L566 96 L652 262 C700 246 764 246 812 262 L884 96 L902 318 C962 372 980 470 968 600 C966 668 944 712 908 734 C866 700 808 672 764 672 L727 716 L690 672 C646 672 588 700 546 734 C510 712 488 668 486 600 Z" />
                  <path d="M566 96 L592 300 L652 262 Z M884 96 L862 300 L812 262 Z" fill="#000" opacity=".55" />
                  <path d="M727 716 L712 560 C718 470 722 380 727 300 C732 380 736 470 742 560 Z" fill="#fff" opacity=".05" />
                </g>
                <g id="eyes" opacity="0">
                  <path d="M548 566 L700 556 L706 606 C670 628 610 634 572 622 Z" fill="#fff" />
                  <path d="M906 562 L754 554 L748 604 C784 626 844 632 882 620 Z" fill="#fff" />
                </g>
              </svg>
            </div>

            <div className="hero-caption" id="heroCap">Every feed needs<br /><span className="serif">a watchful</span> meme guy.</div>

            <div className="hero-foot" id="heroFoot">
              <p><b>Meme strategist.</b> Community builder. Product manager. Seven years of knowing what the internet laughs at — and why.</p>
              <div className="scrollhint mono">Scroll to suit up <i>↓</i></div>
            </div>

            <div className="signal-wipe" id="wipe"><Bat /></div>
          </div>
        </section>

        {/* ================= CITY ================= */}
        <section id="city">
          <div className="stick">
            <svg id="sky" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
              <defs>
                <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#030406" /><stop offset=".55" stopColor="#0a0f16" /><stop offset=".82" stopColor="#2b2408" /><stop offset="1" stopColor="#6b5606" />
                </linearGradient>
                <linearGradient id="beamG" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor="#ffe66b" stopOpacity=".55" /><stop offset="1" stopColor="#ffe66b" stopOpacity=".1" />
                </linearGradient>
                <radialGradient id="discG">
                  <stop offset="0" stopColor="#fff3a6" /><stop offset=".7" stopColor="#ffd60a" /><stop offset="1" stopColor="#ffd60a" stopOpacity="0" />
                </radialGradient>
                <filter id="blur8"><feGaussianBlur stdDeviation="14" /></filter>
                <filter id="blur3"><feGaussianBlur stdDeviation="3" /></filter>
              </defs>
              <rect width="1600" height="900" fill="url(#skyG)" />
              <g fill="#fff" dangerouslySetInnerHTML={{ __html: STARS }} />
              <g id="signal" className="layer">
                <g fill="#3a3f47" opacity=".5" filter="url(#blur8)">
                  <ellipse cx="1010" cy="210" rx="330" ry="70" /><ellipse cx="760" cy="150" rx="220" ry="44" /><ellipse cx="1300" cy="270" rx="240" ry="50" /><ellipse cx="300" cy="230" rx="260" ry="40" />
                </g>
                <polygon points="1168,640 1188,640 1130,196 890,196" fill="url(#beamG)" filter="url(#blur3)" />
                <ellipse cx="1010" cy="196" rx="128" ry="92" fill="url(#discG)" />
                <Bat x="915" y="150" width="190" height="95" fill="#07080a" />
              </g>
              <g id="far" className="layer" dangerouslySetInnerHTML={{ __html: FAR }} />
              <g id="mid" className="layer" dangerouslySetInnerHTML={{ __html: MID }} />
              <g id="near" className="layer" dangerouslySetInnerHTML={{ __html: NEAR }} />
            </svg>

            <div id="bats">
              {BATS.map((b, i) => (
                <div className="bat small" key={i}><Bat style={{ animationDelay: `${b.delay}s` }} /></div>
              ))}
              <div className="bat" id="bigBat" style={{ zIndex: 6, opacity: 0 }}><Bat /></div>
            </div>

            <div className="stage" id="stA">
              <div className="kicker mono">Night shift · est. seven years ago</div>
              <h2>On patrol<br /><span className="serif">across the</span> feed</h2>
              <p>What started as an interest in making memes turned into a career in internet culture — understanding online communities and what actually makes people connect with content.</p>
            </div>

            <div className="stage" id="stB">
              <div className="stat"><b data-count="7">0</b><span className="mono">Years in the meme industry</span></div>
              <div className="stat"><b data-count="18.8" data-suffix="M+" data-dec="1">0</b><span className="mono">Followers across pages worked with</span></div>
              <div className="stat"><b data-count="4">0</b><span className="mono">Years in social &amp; content</span></div>
            </div>

            <div className="stage" id="stC">
              <h2>No cape.<br /><span className="serif">Just</span> timing.</h2>
              <p>Trends move fast. The job is knowing which ones are worth chasing, which audience they belong to, and what makes a meme relatable enough to share.</p>
            </div>

            <div className="yellow-in" id="yellowIn" />
            <div className="black-out" id="blackOut" />
          </div>
        </section>

        {/* ================= TERRITORY ================= */}
        <section className="block" id="territory">
          <div className="ghost">TERRITORY</div>
          <div className="car-head">
            <div>
              <div className="kicker mono reveal">Territory</div>
              <h3 className="big reveal">Pages<br /><span className="serif" style={{ color: 'var(--yellow)' }}>I&apos;ve worked</span> with</h3>
            </div>
            <p className="reveal">Meme and entertainment content with NeelShah and Taggify, across some of Instagram&apos;s largest pages — each with its own audience and its own sense of humour.</p>
          </div>
          <div className="carousel" onPointerDown={(e) => { swipeX.current = e.clientX; }}>
            {PAGES.map((p, k) => {
              const { o, style } = cardStyle(k);
              return (
                <div className={`card${o === 0 ? ' active' : ''}`} style={style} key={p.handle} onClick={() => go(k)}>
                  <div className="top mono"><span>Instagram</span><span>0{k + 1} / 0{n}</span></div>
                  <div className="num">{p.num}<small>FOLLOWERS</small></div>
                  <div><div className="handle">{p.handle}</div><div className="note">{p.note}</div></div>
                </div>
              );
            })}
          </div>
          <div className="car-nav">
            <button className="arrow" aria-label="Previous page" onClick={() => go(active - 1)}>←</button>
            <div className="dots">
              {PAGES.map((p, k) => (
                <button key={p.handle} className={k === active ? 'on' : ''} aria-label={`Show ${p.handle}`} onClick={() => go(k)} />
              ))}
            </div>
            <button className="arrow" aria-label="Next page" onClick={() => go(active + 1)}>→</button>
          </div>
        </section>

        {/* ================= CASE FILES ================= */}
        <section className="block" id="files">
          <div className="kicker mono reveal">Case files</div>
          <h3 className="big reveal">The story <span className="serif">so far</span></h3>
          <div className="files-list">
            {FILES.map((f, i) => (
              <article className="file reveal" key={f.title}>
                <div className="no">FILE 0{i + 1}</div>
                <h4>{f.title}<em>{f.org}</em></h4>
                <div>
                  <p>{f.text}</p>
                  {f.stamp && <span className={`stamp${f.live ? ' live' : ''}`}>{f.stamp}</span>}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ================= RADAR ================= */}
        <section className="block" id="radar">
          <div>
            <div className="kicker mono reveal">Utility belt</div>
            <h3 className="big reveal">What&apos;s <span className="serif" style={{ color: 'var(--yellow)' }}>on the</span><br />radar</h3>
            <p className="lead reveal">Seven years of memes, four of social and content management, an agency, and a product role. This is the kit that came out of it.</p>
            <div className="chips reveal">
              {[...SKILLS.map((s) => s[0]), ...EXTRA_CHIPS].map((c) => <span key={c}>{c}</span>)}
            </div>
          </div>
          <div className="scope reveal">
            <div className="sweep" />
            <Bat className="core" />
            {SKILLS.map(([name, rad, ang], i) => {
              const a = (ang * Math.PI) / 180;
              return (
                <div className="blip" key={name} style={{ left: `${(50 + Math.cos(a) * rad).toFixed(2)}%`, top: `${(50 + Math.sin(a) * rad).toFixed(2)}%` }}>
                  <i style={{ animationDelay: `${(-i * 0.3).toFixed(1)}s` }} />{name}
                </div>
              );
            })}
          </div>
        </section>

        {/* ================= MISSION ================= */}
        <section className="block" id="mission">
          <div className="kicker mono">The mission · Community Manager</div>
          <p className="quote" id="quote">
            {QUOTE_WORDS.map((w, i) => (
              <span key={i} className={w.hl ? 'hl' : undefined}>{w.text}{i < QUOTE_WORDS.length - 1 ? ' ' : ''}</span>
            ))}
          </p>
          <p className="sub reveal">It&apos;s about communicating in a way people relate to, and creating a space where they genuinely want to participate. I&apos;d love to bring that experience and creativity to a team building something meaningful in the meme industry.</p>
        </section>

        {/* ================= CONTACT ================= */}
        <section className="block" id="contact">
          <div>
            <div className="kicker mono reveal">Light the signal</div>
            <h3 className="big reveal">Need a<br /><span className="serif" style={{ background: 'var(--yellow)', padding: '0 .1em' }}>community</span><br />manager?</h3>
            <div className="links reveal">
              {CONTACT.length ? (
                CONTACT.map(([k, v]) => (
                  <a key={k} href={v} target="_blank" rel="noopener noreferrer">{k}<small>↗</small></a>
                ))
              ) : (
                <div>Contact details<small>COMING SOON</small></div>
              )}
            </div>
          </div>
          <div className="idcard reveal">
            <Bat className="mk" />
            <h5>Anmol<span className="serif">Jaiswal</span></h5>
            <img src="/assets/anmol.jpg" alt="" />
            <div className="tag mono">7 years in memes<br />Open to community roles</div>
          </div>
        </section>
      </main>

      <footer className="mono">
        <span>© {new Date().getFullYear()} Anmol Jaiswal</span>
        <span>Fan-styled portfolio · not affiliated with any comic or film brand</span>
      </footer>
    </div>
  );
}
