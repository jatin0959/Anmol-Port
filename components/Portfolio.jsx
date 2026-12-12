'use client';

import { useEffect, useRef, useState } from 'react';
import { LINKS, PAGES, FILES, SKILLS, QUOTE, TAPE } from './content';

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

/* ---------- utility-belt icons (simple line drawings) ---------- */
const ICONS = {
  meme: (
    <>
      <circle cx="24" cy="24" r="19" />
      <path d="M13 19c2-3 5-3 7 0M28 19c2-3 5-3 7 0" />
      <path d="M13 27h22c-1 8-6 11-11 11s-10-3-11-11z" />
    </>
  ),
  community: (
    <>
      <circle cx="24" cy="15" r="6" />
      <circle cx="9" cy="21" r="4.5" />
      <circle cx="39" cy="21" r="4.5" />
      <path d="M12 41c0-8 5-13 12-13s12 5 12 13M2 37c0-5 3-8 7-8M46 37c0-5-3-8-7-8" />
    </>
  ),
  trend: (
    <>
      <path d="M4 36l12-12 8 8 18-20" />
      <path d="M30 12h12v12" />
      <path d="M4 44h40" />
    </>
  ),
  influencer: (
    <>
      <path d="M6 19v10h7l17 10V9L13 19z" />
      <path d="M13 29l3 12h6l-3-9" />
      <path d="M36 18c3 3 3 9 0 12M40 13c6 6 6 16 0 22" />
    </>
  ),
  content: (
    <>
      <rect x="4" y="8" width="40" height="32" rx="5" />
      <path d="M20 17v14l12-7z" />
    </>
  ),
  product: (
    <>
      <path d="M24 4l18 10v20L24 44 6 34V14z" />
      <path d="M6 14l18 10 18-10M24 24v20" />
    </>
  ),
  code: <path d="M17 14L6 24l11 10M31 14l11 10-11 10M27 8l-6 32" />,
  target: (
    <>
      <circle cx="24" cy="24" r="19" />
      <circle cx="24" cy="24" r="11" />
      <circle cx="24" cy="24" r="3" />
    </>
  ),
  bolt: <path d="M27 3L9 27h13l-3 18 20-27H26z" />,
  shield: (
    <>
      <path d="M24 4l16 6v12c0 11-7 18-16 22C15 40 8 33 8 22V10z" />
      <path d="M17 24l5 5 9-11" />
    </>
  ),
};

const Tape = ({ rev }) => (
  <div className={`tape${rev ? ' rev' : ''}`} aria-hidden="true">
    <div className="tape-run">
      {[0, 1, 2, 3].flatMap((r) =>
        TAPE.map((w) => (
          <span key={`${r}-${w}`}>{w}<Bat /></span>
        ))
      )}
    </div>
  </div>
);

/* ---------- deterministic generators (same output on server and client) ---------- */
function rng(seed) {
  return () => (
    (seed = Math.imul(seed ^ (seed >>> 15), 2246822507) ^ Math.imul(seed ^ (seed >>> 13), 3266489909)),
    ((seed ^= seed >>> 16) >>> 0) / 4294967296
  );
}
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
  const [copied, setCopied] = useState('');

  /* header button: scroll to the contact section ourselves, so it works in every mobile browser */
  const toContact = (e) => {
    e.preventDefault();
    const el = document.getElementById('contact');
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'smooth' });
  };

  /* email / phone rows also copy their value, for devices with no mail or dialler app */
  const copyValue = (k, v) => {
    const text = v.replace(/^(mailto:|tel:)/, '');
    try {
      navigator.clipboard?.writeText(text).then(() => {
        setCopied(k);
        setTimeout(() => setCopied(''), 1800);
      }, () => {});
    } catch {}
  };
  const swipeX = useRef(null);
  const n = PAGES.length;
  const paused = useRef(false);
  const go = (i) => { paused.current = true; setActive(((i % n) + n) % n); };

  /* carousel advances on its own until someone takes over */
  useEffect(() => {
    const t = setInterval(() => { if (!paused.current) setActive((a) => (a + 1) % n); }, 3200);
    return () => clearInterval(t);
  }, [n]);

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
      if (Math.abs(dx) > 50) paused.current = true;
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
    const portrait = $('#portrait'), heroName = $('#heroName'),
      heroFoot = $('#heroFoot'), heroCap = $('#heroCap'), wipe = $('#wipe'), yellowIn = $('#yellowIn'),
      scene = $('#scene'),
      stA = $('#stA'), stB = $('#stB'), stC = $('#stC'), bigBat = $('#bigBat'), blackOut = $('#blackOut'), quote = $('#quote');
    const files = $('#files'), filesTrack = $('#filesTrack'), filesBar = $('#filesBar'), filesNo = $('#filesNo'), ghost = $('.ghost'), territory = $('#territory');
    const batEls = $$('.bat.small');
    const qWords = $$('#quote span');

    const prog = (s) => { const r = s.getBoundingClientRect(); return clamp(-r.top / (r.height - window.innerHeight)); };
    const show = (s, p, a, b) => { const o = seg(p, a, a + 0.06) * (1 - seg(p, b - 0.06, b)); s.style.opacity = o; return o; };

    /* unmasking splats: paint blobs that follow the pointer and briefly reveal the real photo */
    const NS = 'http://www.w3.org/2000/svg';
    const batLayer = $('#batLayer'), splatG = $('#splats'), stick = hero.querySelector('.stick');
    let splats = [];
    let lastX = -999, lastY = -999;
    const addSplat = (x, y, size = 1) => {
      const g = document.createElementNS(NS, 'g');
      const R = (115 + Math.random() * 55) * size;
      let html = `<circle r="${R.toFixed(0)}"/>`;
      const drops = 6 + ((Math.random() * 4) | 0);
      for (let i = 0; i < drops; i++) {
        const a = Math.random() * 6.283, d = R * (0.85 + Math.random() * 0.95), r = 8 + Math.random() * 30;
        html += `<circle cx="${(Math.cos(a) * d).toFixed(0)}" cy="${(Math.sin(a) * d).toFixed(0)}" r="${r.toFixed(0)}"/>`;
        if (Math.random() < 0.5) html += `<circle cx="${(Math.cos(a) * d * 0.6).toFixed(0)}" cy="${(Math.sin(a) * d * 0.6).toFixed(0)}" r="${(r * 1.3).toFixed(0)}"/>`;
      }
      g.innerHTML = html;
      splatG.appendChild(g);
      splats.push({ g, x, y, t0: performance.now() });
    };
    const onMove = (e) => {
      const r = batLayer.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 1488, y = ((e.clientY - r.top) / r.height) * 2000;
      if (x < -150 || x > 1640 || y < -150 || y > 2150) return;
      if (Math.hypot(x - lastX, y - lastY) > 55) { lastX = x; lastY = y; addSplat(x, y); }
    };
    stick.addEventListener('pointermove', onMove);
    const onDown = (e) => {
      onMove(e);
      if (e.pointerType === 'mouse') return;
      const r = batLayer.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 1488, y = ((e.clientY - r.top) / r.height) * 2000;
      if (x < -150 || x > 1640 || y < -150 || y > 2150) return;
      for (let i = 0; i < 3; i++) addSplat(x + (Math.random() - 0.5) * 260, y + (Math.random() - 0.5) * 260, 1.15);
    };
    stick.addEventListener('pointerdown', onDown);

    let raf;
    const frame = () => {
      const W = window.innerWidth, H = window.innerHeight;

      /* hero: paint the cowl on, zoom, then signal wipe */
      const hp = prog(hero);
      const now = performance.now();
      splats = splats.filter((sp) => {
        const age = (now - sp.t0) / 1000;
        if (age > 2.6) { splatG.removeChild(sp.g); return false; }
        const k = age < 0.22 ? 1 - Math.pow(1 - age / 0.22, 3) : age > 1.9 ? 1 - (age - 1.9) / 0.7 : 1;
        sp.g.setAttribute('transform', `translate(${sp.x.toFixed(0)},${sp.y.toFixed(0)}) scale(${Math.max(0.001, k).toFixed(3)})`);
        return true;
      });
      portrait.style.transform = `translateX(-50%) scale(${1 + ease(seg(hp, 0.35, 0.9)) * 1.5})`;
      heroName.style.opacity = 1 - seg(hp, 0.3, 0.45);
      heroName.style.transform = `scale(${1 + hp * 0.25})`;
      heroFoot.style.opacity = 1 - seg(hp, 0.04, 0.12);
      heroCap.style.opacity = seg(hp, 0.45, 0.52) * (1 - seg(hp, 0.72, 0.78));
      wipe.style.clipPath = `circle(${ease(seg(hp, 0.76, 0.97)) * 130}% at 50% 36%)`;

      /* city: parallax push-in, text stages, bats */
      const cp = prog(city);
      yellowIn.style.opacity = 1 - seg(cp, 0, 0.09);
      const push = ease(cp);
      scene.style.transform = `scale(${1 + push * 0.2}) translate(${-push * 14}px,${push * 10}px)`;
      show(stA, cp, 0.1, 0.38);
      if (show(stB, cp, 0.42, 0.66) > 0.3) runCounters();
      show(stC, cp, 0.68, 0.9);
      const t = performance.now() / 1000;
      const batScale = clamp(W / 1000, 0.5, 1);
      BATS.forEach((b, i) => {
        const k = ((cp * b.speed * 1.6 + b.off) % 1.25) - 0.12;
        const x = (1 - k) * W * 1.15 - W * 0.1;
        const y = (b.y + Math.sin(t * 1.3 + b.ph + k * 9) * b.amp) * H;
        batEls[i].style.transform = `translate(${x}px,${y}px) scale(${(b.size * batScale).toFixed(3)}) rotate(${Math.sin(t * 2 + b.ph) * 8 - 6}deg)`;
        batEls[i].style.opacity = seg(cp, 0.05, 0.12) * (1 - seg(cp, 0.9, 0.96));
      });
      const bb = seg(cp, 0.84, 0.98);
      bigBat.style.opacity = bb > 0 ? 1 : 0;
      bigBat.style.transform = `translate(${W / 2 - 30}px,${H * 0.42}px) scale(${0.2 + Math.pow(bb, 2.4) * 90})`;
      blackOut.style.opacity = seg(cp, 0.93, 0.99);

      /* territory: ghost word drifts sideways as the section passes */
      const tr = territory.getBoundingClientRect();
      ghost.style.transform = `translate(calc(-50% + ${((tr.top + tr.height / 2 - H / 2) * 0.35).toFixed(0)}px),-42%)`;

      /* case files: vertical scroll drives the board sideways */
      const fp = prog(files);
      const maxX = Math.max(0, filesTrack.scrollWidth - W);
      filesTrack.style.transform = `translateX(${(-ease(fp) * maxX).toFixed(1)}px)`;
      filesBar.style.transform = `scaleX(${fp.toFixed(3)})`;
      const no = '0' + Math.min(FILES.length, Math.floor(fp * FILES.length) + 1);
      if (filesNo.textContent !== no) filesNo.textContent = no;

      /* mission: words light up as the quote scrolls in */
      const qr = quote.getBoundingClientRect();
      const qp = clamp((H * 0.85 - qr.top) / (qr.height + H * 0.35));
      qWords.forEach((w, i) => w.classList.toggle('lit', i / qWords.length < qp));

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      stick.removeEventListener('pointermove', onMove);
      stick.removeEventListener('pointerdown', onDown);
      splatG.replaceChildren();
    };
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
        <a className="cta" href="#contact" onClick={toContact}>Send the signal</a>
      </header>

      <main id="top">
        {/* ================= HERO ================= */}
        <section id="hero">
          <div className="stick">
            <div className="hero-name" id="heroName"><span className="a">Anmol</span><span className="b">Jaiswal</span></div>

            <div className="portrait" id="portrait">
              <img src="/assets/anmol.jpg" alt="Portrait of Anmol Jaiswal in a checked overshirt, cap and sunglasses" />
              <svg id="batLayer" viewBox="0 0 1488 2000" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <filter id="rough" x="-30%" y="-30%" width="160%" height="160%">
                    <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="4" />
                    <feDisplacementMap in="SourceGraphic" scale="60" />
                  </filter>
                  <mask id="reveal" maskUnits="userSpaceOnUse" x="0" y="0" width="1488" height="2000">
                    <rect width="1488" height="2000" fill="#fff" />
                    <g id="splats" fill="#000" filter="url(#rough)" />
                  </mask>
                </defs>
                {/* the masked "dark knight" version; splats punch holes in it to show the real photo underneath */}
                <g mask="url(#reveal)">
                  <image href="/assets/knight.jpg" width="1488" height="2000" preserveAspectRatio="none" />
                </g>
              </svg>
            </div>

            <div className="hero-caption" id="heroCap">Every feed needs<br /><span className="serif">a watchful</span> meme guy.</div>

            <div className="hero-foot" id="heroFoot">
              <p><b>Meme strategist.</b> Community builder. Content manager. Seven years of knowing what the internet laughs at — and why.</p>
              <div className="scrollhint mono"><span className="hint-mouse">Move over him to unmask</span><span className="hint-touch">Tap him to unmask</span><br />Scroll <i>↓</i></div>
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
              <g id="scene" className="layer">
                <image href="/assets/skyline.jpg" width="1600" height="900" preserveAspectRatio="xMidYMid slice" />
                <g id="signalG">
                  <polygon points="779,392 791,392 668,150 452,150" fill="url(#beamG)" filter="url(#blur3)" />
                  <ellipse cx="560" cy="150" rx="128" ry="92" fill="url(#discG)" />
                  <Bat x="465" y="104" width="190" height="95" fill="#07080a" />
                </g>
              </g>
            </svg>

            <div className="vignette" />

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
              <div className="stat"><b data-count="500" data-suffix="M+">0</b><span className="mono">Monthly dashboard</span></div>
              <div className="stat"><b data-count="200" data-suffix="M+">0</b><span className="mono">Followers base on Instagram</span></div>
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

        <Tape />

        {/* ================= CASE FILES ================= */}
        <section id="files">
          <div className="stick">
            <div className="files-head">
              <div>
                <div className="kicker mono">Case files</div>
                <h3 className="big">The story <span className="serif">so far</span></h3>
              </div>
              <div className="files-count"><b id="filesNo">01</b><span> / 0{FILES.length}</span></div>
            </div>
            <div className="track-wrap">
              <div className="track" id="filesTrack">
                {FILES.map((f, i) => (
                  <article className={`fcard${f.live ? ' live' : ''}`} key={f.title}>
                    <i className="pin" />
                    <div className="ftop">
                      <span className="mono">File 0{i + 1}</span>
                      {f.stamp && <span className="stamp">{f.stamp}</span>}
                    </div>
                    <svg viewBox="0 0 48 48" aria-hidden="true">{ICONS[f.icon]}</svg>
                    <div>
                      <h4>{f.title}<em>{f.org}</em></h4>
                      <p>{f.line}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
            <div className="files-bar"><i id="filesBar" /></div>
          </div>
        </section>

        {/* ================= RADAR ================= */}
        <section className="block" id="radar">
          <div className="scope" aria-hidden="true">
            <div className="sweep" />
          </div>
          <div className="kicker mono reveal">Utility belt</div>
          <h3 className="big reveal">What&apos;s <span className="serif" style={{ color: 'var(--yellow)' }}>on the</span> belt</h3>
          <div className="belt reveal">
            {SKILLS.map((sk) => (
              <div className="gadget" key={sk.label}>
                <svg viewBox="0 0 48 48" aria-hidden="true">{ICONS[sk.icon]}</svg>
                <span>{sk.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ================= MISSION ================= */}
        <section className="block" id="mission">
          <div className="beams" aria-hidden="true"><i /><i /></div>
          <div className="kicker mono">The mission · Community Manager</div>
          <p className="quote" id="quote">
            {QUOTE_WORDS.map((w, i) => (
              <span key={i} className={w.hl ? 'hl' : undefined}>{w.text}{i < QUOTE_WORDS.length - 1 ? ' ' : ''}</span>
            ))}
          </p>
        </section>

        <Tape rev />

        {/* ================= CONTACT ================= */}
        <section className="block" id="contact">
          <div>
            <div className="kicker mono reveal">Light the signal</div>
            <h3 className="big reveal">Need a<br /><span className="serif hlword">content</span><br />manager?</h3>
            <div className="links reveal">
              {CONTACT.length ? (
                CONTACT.map(([k, v]) =>
                  /^https?:/.test(v) ? (
                    <a key={k} href={v} target="_blank" rel="noopener noreferrer">{k}<small>↗</small></a>
                  ) : (
                    <a key={k} href={v} onClick={() => copyValue(k, v)}>
                      {k}<small className="val">{copied === k ? 'Copied ✓' : v.replace(/^(mailto:|tel:)/, '')}</small>
                    </a>
                  )
                )
              ) : (
                <div>Contact details<small>COMING SOON</small></div>
              )}
            </div>
          </div>
          <div className="idcard reveal">
            <Bat className="mk" />
            <h5>Anmol<span className="serif">Jaiswal</span></h5>
            <img src="/assets/anmol.jpg" alt="" />
            <img className="alt" src="/assets/knight.jpg" alt="" />
            <div className="tag mono">Meme Page Management<br />Content Strategist<br />Brand Campaign Execution</div>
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
