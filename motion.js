{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  if (!reduce && 'IntersectionObserver' in window) {
    root.classList.add('js-motion');

    // 1. Scroll reveal, staggered among siblings
    const revealSel = '.box, .card, .kpi, .step, .row, figure, section h2, .lab, header p, header .box';
    const items = [...document.querySelectorAll(revealSel)].filter(el => !el.closest('#top') && !el.closest('nav'));
    items.forEach(el => {
      el.classList.add('rv');
      const sib = [...el.parentElement.children].filter(c => c.matches(revealSel));
      const i = sib.indexOf(el);
      if (i > 0) el.style.setProperty('--d', Math.min(i, 6) * 0.08 + 's');
    });

    // 2. Bars grow from zero (horizontal tracks, stacked bars, vertical columns)
    const bars = [];
    document.querySelectorAll('.track > div, .col > div, div[style*="border-radius: 8px; overflow: hidden"] > div').forEach(b => {
      const w = b.style.width, h = b.style.height;
      if (b.closest('.col') && h && h.endsWith('%')) { bars.push([b, 'height', h]); b.style.height = '0%'; }
      else if (w && w.endsWith('%')) { bars.push([b, 'width', w]); b.style.width = '0%'; }
      b.classList.add('gw');
    });
    bars.forEach(([b], i) => b.style.setProperty('--d', (i % 6) * 0.07 + 's'));

    // 3. Counters on big display numbers
    const counters = [];
    document.querySelectorAll('.d').forEach(el => {
      if (el.children.length > 1 || el.closest('nav') || el.closest('#top h1')) return;
      const node = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.textContent));
      if (!node) return;
      const txt = node.textContent;
      if (txt.length > 22 || /[\/:]|HS|ISO|20\d\d/.test(txt)) return;
      const toks = [...txt.matchAll(/\d+(?:[.,]\d+)*/g)].map(m => ({ s: m[0], i: m.index }));
      if (!toks.length) return;
      counters.push({ el, node, txt, toks });
    });
    const fmt = (s, v) => {
      const digits = s.replace(/\D/g, '');
      let d = String(Math.round(v)).padStart(digits.length, '0');
      let out = '', k = 0;
      for (const ch of s) out += /\d/.test(ch) ? d[k++] : ch;
      while (out.length > 1 && out[0] === '0' && /\d/.test(out[1])) out = out.slice(1);
      return out;
    };
    const run = c => {
      const t0 = performance.now(), dur = 1300;
      const step = now => {
        const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        let out = '', last = 0;
        c.toks.forEach(t => {
          const target = +t.s.replace(/\D/g, '');
          out += c.txt.slice(last, t.i) + fmt(t.s, target * e);
          last = t.i + t.s.length;
        });
        c.node.textContent = out + c.txt.slice(last);
        if (p < 1) requestAnimationFrame(step); else c.node.textContent = c.txt;
      };
      requestAnimationFrame(step);
    };

    // Section headings: underline sweep on the accent line
    document.querySelectorAll('section h2 span[style*="color"]').forEach(s => s.classList.add('hl'));

    const reveal = el => {
      el.classList.add('in');
      bars.filter(b => el.contains(b[0]) || el === b[0]).forEach(([b, p, v]) => { b.style[p] = v; });
      counters.filter(c => c.el === el || el.contains(c.el)).forEach(c => { if (!c.done) { c.done = true; run(c); } });
    };
    window.__reveal = reveal;
    const io = new IntersectionObserver(es => {
      es.forEach(en => {
        if (!en.isIntersecting) return;
        reveal(en.target); io.unobserve(en.target);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -40px 0px' });
    items.forEach(el => io.observe(el));
    document.querySelectorAll('.hl').forEach(el => io.observe(el));
    // bars/counters outside any reveal item
    const loose = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      bars.filter(b => b[0] === el).forEach(([b, p, v]) => { b.style[p] = v; });
      counters.filter(c => c.el === el).forEach(c => { if (!c.done) { c.done = true; run(c); } });
      loose.unobserve(el);
    }), { threshold: 0.3 });
    bars.forEach(([b]) => { if (!b.closest('.rv')) loose.observe(b); });
    counters.forEach(c => { if (!c.el.closest('.rv')) loose.observe(c.el); });
    // safety net: show everything after 4s even if an observer never fires
    setTimeout(() => {
      document.querySelectorAll('.rv:not(.in)').forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight) el.classList.add('in'); });
    }, 4000);
  }

  // 4. Scroll progress bar + nav shadow + parallax
  const sp = document.createElement('div'); sp.id = 'sp'; sp.setAttribute('aria-hidden', 'true'); document.body.appendChild(sp);
  const nav = document.querySelector('nav');
  const word = document.querySelector('#top > div[aria-hidden="true"].d');
  const photo = document.querySelector('#top img');
  if (word) setTimeout(() => word.classList.remove('rise'), 1300);
  let ticking = false;
  const onScroll = () => {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    sp.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    if (nav) nav.classList.toggle('sc', y > 20);
    if (window.__reveal) document.querySelectorAll('.rv:not(.in)').forEach(el => { if (el.getBoundingClientRect().top < innerHeight * 0.92) window.__reveal(el); });
    if (!reduce && y < 1200) {
      if (word) word.style.transform = 'translateY(' + y * 0.35 + 'px)';
      if (photo) photo.style.transform = 'translateY(' + y * -0.06 + 'px)';
    }
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // 5. Ambient light + cursor spotlight on cards
  ['amb1','amb2'].forEach(id => { const a = document.createElement('div'); a.id = id; a.className = 'amb'; a.setAttribute('aria-hidden','true'); document.body.prepend(a); });
  if (matchMedia('(hover: hover)').matches) {
    document.addEventListener('pointermove', e => {
      const c = e.target.closest && e.target.closest('.card, .box');
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }
}
