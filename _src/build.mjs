// =====================================================================
// VCyber static site builder. Node ≥18, không cần cài package.
//   node _src/build.mjs
// Sinh HTML tĩnh (VI tại "/", EN tại "/en/") + sitemap.xml + robots.txt + 404.html
// vào thư mục gốc repo để deploy thẳng lên GitHub Pages.
// =====================================================================
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROUTES, VIRTUAL_PARENTS, SITE_URL } from './routes.mjs';
import { PRODUCTS } from './products.mjs';
import { icon } from './icons.mjs';
import vi from './content/vi.mjs';
import en from './content/en.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = { vi, en };
const OTHER = { vi: 'en', en: 'vi' };
const BUILD_DATE = new Date().toISOString().slice(0, 10);

const assetVersion = (p) => createHash('sha1').update(readFileSync(join(ROOT, p))).digest('hex').slice(0, 8);
const CSS = `/assets/css/site.css?v=${assetVersion('assets/css/site.css')}`;
const JS = `/assets/js/site.js?v=${assetVersion('assets/js/site.js')}`;

// ------------------------------------------------------------------ helpers
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isExternal = (h) => /^https?:\/\//.test(h);

function resolve(h, lang) {
  if (!h) return '#';
  if (h.startsWith('@')) {
    const m = h.slice(1).match(/^([\w-]+)(.*)$/);
    const r = ROUTES[m[1]];
    if (!r) throw new Error(`Unknown route id in href: ${h}`);
    return r[lang] + m[2];
  }
  return h;
}

// Văn bản inline: escape + **đậm** + [chữ](href)
function inline(s, lang) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[(.+?)\]\((.+?)\)/g, (_, t, h) => aTag(h, t, lang, '', true));
}

function aTag(h, html, lang, cls = '', raw = false) {
  const url = resolve(h, lang);
  const ext = isExternal(url);
  const inner = raw ? html : esc(html);
  return `<a href="${esc(url)}"${cls ? ` class="${cls}"` : ''}${ext ? ' target="_blank" rel="noopener"' : ''}>${inner}${ext ? `<span class="sr-only"> ${esc(LANGS[lang].ui.external)}</span>` : ''}</a>`;
}

function btn(c, lang, extra = '') {
  const url = resolve(c.href, lang);
  const ext = isExternal(url);
  const kind = c.kind || 'primary';
  return `<a class="btn btn--${kind}${extra}" href="${esc(url)}"${ext ? ' target="_blank" rel="noopener"' : ''}><span>${esc(c.label)}</span>${ext ? icon('external', 'ico ico--btn') : ''}${ext ? `<span class="sr-only"> ${esc(LANGS[lang].ui.external)}</span>` : ''}</a>`;
}

const ctas = (list, lang) => (list && list.length ? `<div class="ctas">${list.map((c) => btn(c, lang)).join('')}</div>` : '');
const paras = (body, lang, cls = '') => (body ? [].concat(body).map((p) => `<p${cls ? ` class="${cls}"` : ''}>${inline(p, lang)}</p>`).join('') : '');
const eyebrow = (s) => (s ? `<p class="eyebrow">${esc(s)}</p>` : '');
const note = (n, lang) => {
  if (!n) return '';
  const o = typeof n === 'string' ? { text: n } : n;
  return `<aside class="note">${icon('info', 'ico note__ico')}<div>${o.title ? `<strong class="note__title">${esc(o.title)}</strong>` : ''}<p>${inline(o.text, lang)}</p></div></aside>`;
};

// Các loại section luôn có nền màu riêng (định nghĩa trong CSS), không tính là nền trắng.
const TINTED_TYPES = new Set(['solutions', 'flow']);

function sectionOpen(s, extraCls = '') {
  const tone = s.tone ? ` sec--${s.tone}` : TINTED_TYPES.has(s.type) ? '' : ' sec--plain';
  return `<section class="sec sec--${s.type}${tone}${extraCls}"${s.id ? ` id="${esc(s.id)}"` : ''}>`;
}

function head(s, lang, { center = false, h = 'h2' } = {}) {
  if (!s.eyebrow && !s.h2 && !s.intro) return '';
  return `<header class="sec-head${center ? ' sec-head--center' : ''}">${eyebrow(s.eyebrow)}${s.h2 ? `<${h} class="sec-title">${inline(s.h2, lang)}</${h}>` : ''}${s.intro ? `<div class="sec-intro">${paras(s.intro, lang)}</div>` : ''}</header>`;
}

const pname = (key, lang) => { const n = PRODUCTS[key].name; return typeof n === 'string' ? n : n[lang]; };

function productLogo(key, size = '', lang = 'vi') {
  const p = PRODUCTS[key];
  if (p.logo) return `<img class="plogo${size}" src="${p.logo.startsWith('/') ? p.logo : `/assets/products/${p.logo}`}" alt="${esc(pname(key, lang))}" loading="lazy" decoding="async">`;
  return `<span class="plogo plogo--text${size}"><span class="plogo__mark" aria-hidden="true">${esc(p.mark)}</span><span>${esc(pname(key, lang))}</span></span>`;
}

// ------------------------------------------------------------------ hero visuals
function illus(lang) {
  return `<span class="illus-tag">${icon('info', 'ico')}${esc(LANGS[lang].ui.illustrative)}</span>`;
}

function mockLot(m) {
  return `<div class="mock mock--lot"><div class="mock__bar"><span class="mock__dots"><i></i><i></i><i></i></span><span>${esc(m.lot.title)} · <b>${esc(m.lot.code)}</b></span><span class="pill pill--live">${esc(m.lot.status)}</span></div>
  <ol class="mock-tl">${m.lot.events.map(([t, d], i) => `<li class="${i === m.lot.events.length - 1 ? 'is-now' : ''}"><span class="mock-tl__dot"></span><span class="mock-tl__t">${esc(t)}</span><span class="mock-tl__d">${esc(d)}</span></li>`).join('')}</ol></div>`;
}
function mockLabels(m) {
  return `<div class="mock mock--labels"><div class="mock__bar"><span class="mock__dots"><i></i><i></i><i></i></span><span>${esc(m.labels.title)}</span></div>
  <table class="mock-table"><thead><tr>${m.labels.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${m.labels.rows.map(([a, b, c, k]) => `<tr><td>${esc(a)}</td><td><code>${esc(b)}</code></td><td><span class="pill pill--${k}">${esc(c)}</span></td></tr>`).join('')}</tbody></table></div>`;
}
function mockPhone(m) {
  const qr = Array.from({ length: 49 }, (_, i) => `<i${[0,1,2,7,9,14,15,16,4,5,6,11,13,18,19,20,28,29,30,35,37,42,43,44,24,10,22,26,32,38,46,40].includes(i) ? ' class="on"' : ''}></i>`).join('');
  return `<div class="mock mock--phone"><div class="phone__notch"></div><div class="phone__head"><span class="phone__qr">${qr}</span><div><small>${esc(m.phone.scan)}</small><b>${esc(m.phone.product)}</b></div></div>
  <ul class="phone__rows">${m.phone.rows.map((r, i) => `<li><span class="phone__n">${i + 1}</span>${esc(r)}${icon('chevron', 'ico phone__chev')}</li>`).join('')}</ul></div>`;
}

function visual(kind, lang) {
  const m = LANGS[lang].mock;
  switch (kind) {
    case 'home':
      return `<div class="hero-visual hero-visual--home">${illus(lang)}<div class="stack" aria-label="${esc(LANGS[lang].ui.illustrative)}">
        ${mockLot(m)}${mockPhone(m)}</div></div>`;
    case 'trace':
      return `<div class="hero-visual hero-visual--single">${illus(lang)}${mockLot(m)}</div>`;
    case 'label':
      return `<div class="hero-visual hero-visual--pair">${illus(lang)}${mockLabels(m)}${mockPhone(m)}</div>`;
    case 'dpp': {
      const blocks = LANGS[lang].pages.dpp.sections.find((s) => s.type === 'grid').items.map((i) => i.t);
      return `<div class="hero-visual hero-visual--orbit" aria-hidden="true"><div class="orbit"><span class="orbit__core">${icon('file', 'ico')}<b>DPP</b></span>${blocks.map((b, i) => `<span class="orbit__node" style="--i:${i}">${esc(b)}</span>`).join('')}</div></div>`;
    }
    case 'iot': {
      const items = LANGS[lang].pages.iot.sections.find((s) => s.type === 'grid').items;
      return `<div class="hero-visual hero-visual--hub" aria-hidden="true"><div class="hub">${items.map((it, i) => `<span class="hub__node" style="--i:${i}">${icon(it.icon, 'ico')}<span>${esc(it.t)}</span></span>`).join('')}<span class="hub__core"><img src="/assets/brand/Vcyber_Logo_128.webp" alt="" width="56" height="56"></span></div></div>`;
    }
    default:
      return `<div class="hero-visual hero-visual--brand" aria-hidden="true"><div class="brandmark"><img src="/assets/brand/Vcyber_Logo_512.webp" alt="" width="320" height="320"><span class="brandmark__ring"></span><span class="brandmark__ring brandmark__ring--2"></span></div></div>`;
  }
}

// ------------------------------------------------------------------ sections
const R = {
  hero(s, lang) {
    const compact = s.variant === 'compact' && !s.visual;
    const side = s.product
      ? `<div class="hero-visual hero-visual--product"><div class="product-badge-card">${productLogo(s.product, ' plogo--xl', lang)}<span class="badge">${esc(PRODUCTS[s.product].badge)}</span></div></div>`
      : s.visual ? visual(s.visual, lang) : '';
    const H = s.h1 ? 'h1' : 'h2';
    return `<section class="hero${s.variant === 'home' ? ' hero--home' : ''}${compact ? ' hero--compact' : ''}${side ? '' : ' hero--solo'}"${s.id ? ` id="${s.id}"` : ''}>
      <div class="wrap"><div class="hero__grid">
        <div class="hero__copy">${eyebrow(s.eyebrow)}<${H} class="hero__title">${inline(s.h1 || s.h2, lang)}</${H}>${s.lead ? `<p class="hero__lead">${esc(s.lead)}</p>` : ''}<div class="hero__body">${paras(s.body, lang)}</div>${ctas(s.ctas, lang)}
        ${s.tags ? `<ul class="tagrow" aria-label="${esc(s.eyebrow || '')}">${s.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</div>
        ${side}
      </div></div></section>`;
  },

  intro(s, lang) {
    return `${sectionOpen(s)}<div class="wrap split">
      <div>${eyebrow(s.eyebrow)}<h2 class="sec-title">${inline(s.h2, lang)}</h2></div>
      <div><div class="lede">${paras(s.body, lang)}</div>
      <ul class="points">${s.points.map((p) => `<li>${icon(p.icon, 'ico points__ico')}<div><h3>${esc(p.t)}</h3><p>${inline(p.d, lang)}</p></div></li>`).join('')}</ul></div>
    </div></section>`;
  },

  solutions(s, lang) {
    return `${sectionOpen(s)}<div class="wrap">${head(s, lang)}
      <div class="sol-grid">${s.cards.map((c, i) => `<article class="sol-card sol-card--${i ? 'label' : 'trace'}">
        <div class="sol-card__top"><span class="sol-card__num">${esc(c.num)}</span>${icon(c.icon, 'ico sol-card__ico')}</div>
        <p class="eyebrow">${esc(c.eyebrow)}</p><p class="sol-card__name">${esc(c.name)}</p>
        <h3 class="sol-card__title">${esc(c.title)}</h3><p class="sol-card__desc">${inline(c.desc, lang)}</p>
        <ul class="chips">${c.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        ${btn({ label: c.cta, href: c.href, kind: i ? 'secondary' : 'primary' }, lang)}
      </article>`).join('')}</div>
      <blockquote class="bridge">${icon('link', 'ico bridge__ico')}<p>${inline(s.bridge, lang)}</p></blockquote>
    </div></section>`;
  },

  flow(s, lang) {
    return `${sectionOpen(s)}<div class="wrap">${head(s, lang, { center: true })}
      <ol class="flow">${s.steps.map((st, i) => `<li class="flow__step"><span class="flow__ico">${icon(st.icon, 'ico')}</span><span class="flow__n">0${i + 1}</span><h3>${esc(st.t)}</h3><p>${inline(st.d, lang)}</p></li>`).join('')}</ol>
      <p class="caption">${inline(s.caption, lang)}</p></div></section>`;
  },

  grid(s, lang) {
    const cols = s.cols || 3;
    return `${sectionOpen(s)}<div class="wrap">${head(s, lang)}
      <ul class="cards cards--${cols}${s.numbered ? ' cards--num' : ''}">${s.items.map((it, i) => `<li class="card">
        ${s.numbered ? `<span class="card__num">${String(i + 1).padStart(2, '0')}</span>` : it.icon ? `<span class="card__ico">${icon(it.icon, 'ico')}</span>` : ''}
        <h3 class="card__title">${esc(it.t)}</h3><p>${inline(it.d, lang)}</p></li>`).join('')}</ul>
      ${note(s.note, lang)}${s.cta ? `<div class="sec-foot">${btn({ ...s.cta, kind: 'secondary' }, lang)}</div>` : ''}</div></section>`;
  },

  products(s, lang) {
    const list = s.layout === 'list';
    return `${sectionOpen(s)}<div class="wrap">${head(s, lang)}
      <ul class="prod-grid${list ? ' prod-grid--list' : ''}">${s.items.map((it, i) => {
        const p = PRODUCTS[it.product];
        return `<li class="prod-card prod-card--${p.accent}${i === 0 ? ' prod-card--featured' : ''}">
          <a class="prod-card__link" href="${resolve('@' + p.page, lang)}">
            <span class="prod-card__logo">${productLogo(it.product, '', lang)}</span>
            <span class="badge">${esc(p.badge)}</span>
            <span class="prod-card__name">${esc(pname(it.product, lang))}</span>
            <span class="prod-card__desc">${esc(it.desc)}</span>
            <span class="prod-card__cta">${esc(it.cta)}${icon('arrow', 'ico')}</span>
          </a></li>`;
      }).join('')}</ul>
      ${s.footnote ? `<p class="footnote">${inline(s.footnote, lang)}</p>` : ''}</div></section>`;
  },

  chips(s, lang) {
    return `${sectionOpen(s)}<div class="wrap split split--center">
      <div>${eyebrow(s.eyebrow)}<h2 class="sec-title">${inline(s.h2, lang)}</h2><div class="lede">${paras(s.body, lang)}</div></div>
      <div><ul class="research">${s.chips.map((c) => `<li>${icon(c.icon, 'ico')}<span>${esc(c.t)}</span></li>`).join('')}</ul>${s.note ? `<p class="footnote">${inline(s.note, lang)}</p>` : ''}</div>
    </div></section>`;
  },

  founder(s, lang) {
    const isHero = s.variant === 'hero';
    const H = isHero ? 'h1' : 'h2';
    const name = s.h1 || s.h2;
    return `${isHero ? `<section class="hero hero--founder">` : sectionOpen(s)}<div class="wrap founder${s.compact ? ' founder--compact' : ''}">
      <figure class="founder__photo"><img src="/assets/img/founder.jpg" alt="${esc(lang === 'vi' ? 'Chân dung TS. Nguyễn Đình Đức Nhã' : 'Portrait of Dr. Nguyen Dinh Duc Nha')}" width="480" height="720" loading="${isHero ? 'eager' : 'lazy'}" decoding="async"></figure>
      <div class="founder__copy">${eyebrow(s.eyebrow)}<${H} class="${isHero ? 'hero__title' : 'sec-title'}">${esc(name)}</${H}>
        <p class="founder__role">${esc(s.subtitle)}</p><div class="lede">${paras(s.body, lang)}</div>${ctas(s.ctas, lang)}
        ${s.disclosure ? `<p class="footnote">${inline(s.disclosure, lang)}</p>` : ''}</div>
    </div></section>`;
  },

  steps(s, lang) {
    return `${sectionOpen(s)}<div class="wrap">${head(s, lang)}
      <ol class="steps steps--${s.items.length}">${s.items.map((it, i) => `<li><span class="steps__n">${i + 1}</span>${it.t ? `<h3>${esc(it.t)}</h3>` : ''}<p>${inline(it.d, lang)}</p></li>`).join('')}</ol>
      ${s.cta ? `<div class="sec-foot">${btn({ ...s.cta, kind: 'primary' }, lang)}</div>` : ''}</div></section>`;
  },

  journey(s, lang) {
    return `${sectionOpen(s)}<div class="wrap">${head(s, lang)}
      <ol class="journey">${s.items.map((it, i) => `<li><span class="journey__n"><small>${esc(s.stepLabel)}</small>${i + 1}</span><div><h3>${esc(it.t)}</h3><p>${inline(it.d, lang)}</p></div></li>`).join('')}</ol>
      ${note(s.note, lang)}</div></section>`;
  },

  timeline(s, lang) {
    return `${sectionOpen(s)}<div class="wrap wrap--narrow"><ol class="timeline">${s.items.map((it, i) => `<li>
      <span class="timeline__n">${i + 1}</span><div class="timeline__body"><p class="eyebrow">${esc(s.stepLabel)} ${i + 1}</p><h2 class="timeline__t">${esc(it.t)}</h2><p>${inline(it.d, lang)}</p>
      ${it.out ? `<p class="timeline__out"><strong>${esc(s.outLabel)}:</strong> ${inline(it.out, lang)}</p>` : ''}</div></li>`).join('')}</ol></div></section>`;
  },

  modules(s, lang) {
    return `${sectionOpen(s)}<div class="wrap">${head(s, lang)}
      <div class="modules">${s.items.map((it, i) => `<article class="module"><span class="module__n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(it.t)}</h3><p>${inline(it.d, lang)}</p></article>`).join('')}</div></div></section>`;
  },

  layers(s, lang) {
    return `${sectionOpen(s)}<div class="wrap split split--center">
      <div>${head(s, lang)}${note(s.note, lang)}</div>
      <ol class="layers">${s.items.map((it, i) => `<li style="--i:${i}"><span class="layers__n">${esc(s.layerLabel)} ${i + 1}</span><h3>${esc(it.t)}</h3><p>${inline(it.d, lang)}</p></li>`).join('')}</ol>
    </div></section>`;
  },

  table(s, lang) {
    return `${sectionOpen(s)}<div class="wrap">${head(s, lang)}
      <div class="table-wrap" role="region" aria-label="${esc(s.h2)}" tabindex="0"><table class="dtable"><thead><tr>${s.head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${s.rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${inline(c, lang)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div></div></section>`;
  },

  showcase(s, lang) {
    return `${sectionOpen(s)}<div class="wrap split split--center">
      <div class="showcase__logo">${productLogo(s.product, ' plogo--xl', lang)}<span class="badge">${esc(PRODUCTS[s.product].badge)}</span></div>
      <div>${eyebrow(s.eyebrow)}<h2 class="sec-title">${inline(s.h2, lang)}</h2><div class="lede">${paras(s.body, lang)}</div>${ctas(s.ctas, lang)}</div>
    </div></section>`;
  },

  prose(s, lang) {
    return `${sectionOpen(s)}<div class="wrap split">
      <div>${eyebrow(s.eyebrow)}${s.h2 ? `<h2 class="sec-title">${inline(s.h2, lang)}</h2>` : ''}</div>
      <div class="prose">${paras(s.body, lang)}
        ${s.chips ? `<p class="chips-title">${esc(s.chipsTitle)}</p><ul class="chips chips--soft">${s.chips.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
        ${s.links ? `<ul class="textlinks">${s.links.map((l) => `<li>${aTag(l.href, esc(l.label) + icon('arrow', 'ico'), lang, '', true)}</li>`).join('')}</ul>` : ''}
        ${note(s.note, lang)}</div>
    </div></section>`;
  },

  values(s, lang) {
    return `${sectionOpen(s)}<div class="wrap">${head(s, lang)}
      <dl class="values">${s.items.map((it) => `<div><dt>${icon('tick', 'ico')}${esc(it.t)}</dt><dd>${inline(it.d, lang)}</dd></div>`).join('')}</dl></div></section>`;
  },

  checklist(s, lang) {
    return `${sectionOpen(s)}<div class="wrap split">
      <div>${eyebrow(s.eyebrow)}<h2 class="sec-title">${inline(s.h2, lang)}</h2></div>
      <div><ul class="checklist">${s.items.map((t) => `<li>${icon('tick', 'ico')}<span>${inline(t, lang)}</span></li>`).join('')}</ul>${note(s.note, lang)}</div>
    </div></section>`;
  },

  statement(s, lang) {
    return `${sectionOpen(s)}<div class="wrap statements">${s.items.map((it) => `<div class="statement"><h2 class="eyebrow">${esc(it.label)}</h2><p>${inline(it.text, lang)}</p></div>`).join('')}</div></section>`;
  },

  numbered(s, lang) {
    return `${sectionOpen(s)}<div class="wrap">${head(s, lang)}
      <ol class="numlist">${s.items.map((it, i) => `<li><span class="numlist__n">${String(i + 1).padStart(2, '0')}</span>${it.href ? aTag(it.href, esc(it.t) + icon('arrow', 'ico'), lang, '', true) : `<span>${esc(it.t)}</span>`}</li>`).join('')}</ol></div></section>`;
  },

  milestones(s, lang) {
    return `${sectionOpen(s)}<div class="wrap split">
      <div>${eyebrow(s.eyebrow)}<h2 class="sec-title">${inline(s.h2, lang)}</h2>
        <ol class="milestones">${s.items.map((m) => `<li><span class="milestones__org">${esc(m.org)}</span><span class="milestones__role">${esc(m.role)}</span></li>`).join('')}</ol></div>
      <div class="prose">${paras(s.body, lang)}</div>
    </div></section>`;
  },

  manifesto(s, lang) {
    return `${sectionOpen(s)}<div class="wrap wrap--narrow manifesto"><p class="eyebrow">${esc(s.label)}</p><p class="manifesto__text">${inline(s.text, lang)}</p></div></section>`;
  },

  quote(s, lang) {
    return `${sectionOpen(s)}<div class="wrap wrap--narrow"><p class="pullquote">${inline(s.text, lang)}</p></div></section>`;
  },

  related(s, lang) {
    return `${sectionOpen(s)}<div class="wrap">${head(s, lang)}
      <ul class="related">${s.links.map((l) => `<li>${aTag(l.href, `<span class="related__t">${esc(l.label)}</span><span class="related__d">${esc(l.d || '')}</span>${icon(isExternal(resolve(l.href, lang)) ? 'external' : 'arrow', 'ico related__ico')}`, lang, 'related__a', true)}</li>`).join('')}</ul></div></section>`;
  },

  faq(s, lang) {
    return `${sectionOpen(s)}<div class="wrap${s.flat ? ' wrap--narrow' : ' split'}">
      ${s.flat ? '' : `<div>${eyebrow(s.eyebrow)}<h2 class="sec-title">${inline(s.h2, lang)}</h2>${s.more ? `<p class="sec-foot sec-foot--left">${btn({ ...s.more, kind: 'secondary' }, lang)}</p>` : ''}</div>`}
      <div class="faq">${s.items.map((it) => `<details class="faq__item"><summary><span>${esc(it.q)}</span>${icon('chevron', 'ico faq__chev')}</summary><div class="faq__a"><p>${inline(it.a, lang)}</p></div></details>`).join('')}</div>
    </div></section>`;
  },

  cta(s, lang) {
    return `<section class="sec sec--cta"><div class="cta-band"><div class="wrap">
      <h2>${inline(s.h2, lang)}</h2>${s.body ? `<p>${inline(s.body, lang)}</p>` : ''}${ctas(s.ctas, lang)}
    </div></div></section>`;
  },

  articles(s, lang) {
    const C = LANGS[lang];
    const items = s.items.map((id) => ({ id, ...C.pages[id].article }));
    return `${sectionOpen(s)}<div class="wrap">
      <div class="filters" role="group" aria-label="${esc(C.ui.allCategories)}" data-filter>
        <button type="button" class="filter is-on" aria-pressed="true" data-cat="*">${esc(C.ui.allCategories)}</button>
        ${s.categories.map((c) => `<button type="button" class="filter" aria-pressed="false" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>
      <ul class="articles" data-filter-list>${items.map((a) => `<li class="article-card" data-cat="${esc(a.cat)}">
        <a href="${resolve('@' + a.id, lang)}"><span class="badge">${esc(a.cat)}</span><h2 class="article-card__t">${esc(a.title)}</h2><p>${esc(a.excerpt)}</p><span class="article-card__cta">${esc(C.ui.readMore)}${icon('arrow', 'ico')}</span></a></li>`).join('')}</ul>
      <p class="filters__empty" hidden data-filter-empty>${lang === 'vi' ? 'Chưa có bài viết trong chuyên mục này.' : 'No articles in this category yet.'}</p>
      <div class="upcoming"><h2 class="upcoming__t">${esc(C.ui.upcoming)}</h2><p class="footnote">${esc(C.ui.upcomingNote)}</p>
        <ul>${s.upcoming.map((t) => `<li>${icon('file', 'ico')}<span>${esc(t)}</span></li>`).join('')}</ul></div>
    </div></section>`;
  },

  contact(s, lang) {
    const C = LANGS[lang];
    const f = s.form;
    const field = (name, label, req, input) => `<div class="field" data-field="${name}"><label for="f-${name}">${esc(label)} <span class="field__req">${req ? '*' : `(${esc(f.optional)})`}</span></label>${input}<p class="field__err" id="e-${name}" hidden></p></div>`;
    return `<section class="hero hero--contact"><div class="wrap contact">
      <div class="contact__intro">${eyebrow(s.eyebrow)}<h1 class="hero__title">${esc(s.h1)}</h1><p class="lede">${inline(s.body, lang)}</p>
        <h2 class="contact__h">${esc(s.interestsTitle)}</h2><ul class="checklist checklist--compact">${s.interests.map((i) => `<li>${icon('tick', 'ico')}<span>${esc(i.label)}</span></li>`).join('')}</ul>
        <h2 class="contact__h">${esc(s.infoTitle)}</h2>
        <ul class="contact__info">${C.footer.contact.map((c) => `<li>${icon(c.href?.startsWith('mailto') ? 'mail' : c.href?.startsWith('tel') ? 'phoneCall' : 'pin', 'ico')}<span><small>${esc(c.label)}</small>${c.href ? `<a href="${esc(c.href)}">${esc(c.value)}</a>` : esc(c.value)}</span></li>`).join('')}</ul>
      </div>
      <div class="contact__panel">
        <form class="form" id="contact-form" novalidate action="mailto:${esc(C.footer.contact[0].value)}" method="post" enctype="text/plain"
          data-to="${esc(C.footer.contact[0].value)}" data-subject="${esc(f.mailSubject)}" data-alias='${JSON.stringify(s.topicAlias || {})}'
          data-labels='${esc(JSON.stringify({ name: f.name, org: f.org, email: f.email, phone: f.phone, interest: f.interest, message: f.message }))}'
          data-errors='${esc(JSON.stringify(f.errors))}'>
          <div class="form__summary" role="alert" tabindex="-1" hidden>${esc(f.errorSummary)}</div>
          <div class="form__row">
            ${field('name', f.name, true, `<input id="f-name" name="name" type="text" autocomplete="name" required aria-describedby="e-name">`)}
            ${field('org', f.org, false, `<input id="f-org" name="org" type="text" autocomplete="organization">`)}
          </div>
          <div class="form__row">
            ${field('email', f.email, true, `<input id="f-email" name="email" type="email" autocomplete="email" required aria-describedby="e-email">`)}
            ${field('phone', f.phone, false, `<input id="f-phone" name="phone" type="tel" autocomplete="tel" aria-describedby="e-phone">`)}
          </div>
          ${field('interest', f.interest, true, `<div class="select"><select id="f-interest" name="interest" required aria-describedby="e-interest"><option value="">${esc(f.interestPlaceholder)}</option>${s.interests.map((i) => `<option value="${esc(i.value)}">${esc(i.label)}</option>`).join('')}</select>${icon('chevron', 'ico')}</div>`)}
          ${field('message', f.message, true, `<textarea id="f-message" name="message" rows="6" required aria-describedby="e-message"></textarea>`)}
          <div class="hp" aria-hidden="true"><label for="f-website">Website</label><input id="f-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
          <div class="field field--check" data-field="consent"><input id="f-consent" name="consent" type="checkbox" required aria-describedby="e-consent"><label for="f-consent">${inline(f.consent, lang)}</label><p class="field__err" id="e-consent" hidden></p></div>
          <p class="form__warn">${icon('alert', 'ico')}<span>${esc(f.security)}</span></p>
          <button class="btn btn--primary btn--block" type="submit"><span>${esc(f.submit)}</span>${icon('mail', 'ico ico--btn')}</button>
          <p class="form__how">${esc(f.how)}</p>
          <div class="form__status" role="status" aria-live="polite" hidden>${esc(f.opened)}</div>
        </form>
      </div>
    </div></section>`;
  },
};

// ------------------------------------------------------------------ article page
function articlePage(id, lang) {
  const C = LANGS[lang];
  const a = C.pages[id].article;
  const others = ['art-qr', 'art-label', 'art-field'].filter((x) => x !== id);
  return `<article class="article">
    <header class="hero hero--compact hero--solo hero--article"><div class="wrap"><div class="panel panel--solo"><div class="panel__copy">
      <span class="badge">${esc(a.cat)}</span><h1 class="hero__title">${esc(a.title)}</h1><p class="lede">${esc(a.excerpt)}</p></div></div></div></header>
    <div class="sec"><div class="wrap wrap--narrow prose prose--article">${paras(a.body, lang)}
      <aside class="article__cta">${btn({ ...a.cta, kind: 'primary' }, lang)}</aside>
      <p><a class="backlink" href="${resolve('@insights', lang)}">${esc(C.ui.backToInsights)}</a></p></div></div>
  </article>
  <section class="sec sec--alt"><div class="wrap"><ul class="articles articles--2">${others.map((o) => {
    const x = C.pages[o].article;
    return `<li class="article-card"><a href="${resolve('@' + o, lang)}"><span class="badge">${esc(x.cat)}</span><h2 class="article-card__t">${esc(x.title)}</h2><p>${esc(x.excerpt)}</p><span class="article-card__cta">${esc(C.ui.readMore)}${icon('arrow', 'ico')}</span></a></li>`;
  }).join('')}</ul></div></section>`;
}

// ------------------------------------------------------------------ chrome
function labelFor(id, lang) {
  const C = LANGS[lang];
  for (const it of C.nav.items) {
    if (it.href === '@' + id) return it.label;
    for (const ch of it.children || []) if (ch.href === '@' + id) return ch.label;
  }
  for (const col of C.footer.columns) for (const l of col.links) if (l.href === '@' + id) return l.label;
  for (const l of C.footer.legal) if (l.href === '@' + id) return l.label;
  const p = C.pages[id];
  return p.article?.title || p.title.split('|')[0].trim();
}

function crumbs(id, lang) {
  const C = LANGS[lang];
  if (id === 'home') return [];
  const chain = [{ label: C.ui.home, url: ROUTES.home[lang] }];
  const parent = ROUTES[id].parent;
  if (parent) {
    if (VIRTUAL_PARENTS[parent]) chain.push({ label: C.ui.solutions, url: VIRTUAL_PARENTS[parent][lang] });
    else chain.push({ label: labelFor(parent, lang), url: ROUTES[parent][lang] });
  }
  chain.push({ label: labelFor(id, lang), url: ROUTES[id][lang] });
  return chain;
}

function header(id, lang) {
  const C = LANGS[lang];
  const other = OTHER[lang];
  const isCur = (h) => h === '@' + id;
  const items = C.nav.items.map((it, n) => {
    if (!it.children) return `<li class="nav__item"><a class="nav__link${isCur(it.href) || ROUTES[id].parent === it.href.slice(1) ? ' is-active' : ''}" href="${resolve(it.href, lang)}"${isCur(it.href) ? ' aria-current="page"' : ''}>${esc(it.label)}</a></li>`;
    const active = it.children.some((c) => isCur(c.href));
    return `<li class="nav__item nav__item--sub">
      <button class="nav__link nav__trigger${active ? ' is-active' : ''}" type="button" aria-expanded="false" aria-controls="sub-${n}">${esc(it.label)}${icon('chevron', 'ico nav__chev')}</button>
      <div class="nav__sub" id="sub-${n}"><div class="wrap nav__sub-inner"><p class="nav__sub-h" aria-hidden="true">${esc(it.label)}</p>
        <ul>${it.children.map((c) => `<li><a href="${resolve(c.href, lang)}"${isCur(c.href) ? ' aria-current="page"' : ''}><span class="nav__sub-t">${esc(c.label)}</span>${c.desc ? `<span class="nav__sub-d">${esc(c.desc)}</span>` : ''}</a></li>`).join('')}</ul></div></div></li>`;
  }).join('');
  // Tầng tiện ích phía trên menu, như header GS1: khẩu hiệu, liên kết nhỏ, ngôn ngữ, hai nút.
  const util = (C.nav.utility || ['@insights', '@faq', '@contact'].map((href) => ({ href, label: labelFor(href.slice(1), lang) })));
  const cta2 = C.nav.secondary || { label: labelFor('products', lang), href: '@products' };
  return `<header class="site-header" data-header>
    <div class="wrap site-header__top">
      <a class="brand" href="${ROUTES.home[lang]}" aria-label="${esc(C.ui.homeLabel)}"><img src="/assets/brand/Vcyber_Logo_128.webp" srcset="/assets/brand/Vcyber_Logo_128.webp 1x, /assets/brand/Vcyber_Logo_256.webp 2x" alt="" width="52" height="52"><span class="brand__name">VCyber<span>Technology</span></span></a>
      <div class="site-header__right">
        <div class="util">
          <p class="util__tag">${esc(C.footer.tagline)}</p>
          <ul class="util__links">${util.map((l) => `<li><a href="${resolve(l.href, lang)}">${esc(l.label)}</a></li>`).join('')}</ul>
          <div class="lang" role="group" aria-label="${esc(C.ui.langLabel)}">
            <span class="lang__opt is-on" aria-current="true">${lang.toUpperCase()}</span>
            <a class="lang__opt" href="${ROUTES[id][other]}" hreflang="${other}" lang="${other}" title="${esc(C.ui.langSwitchTo)}">${other.toUpperCase()}<span class="sr-only"> ${esc(C.ui.langSwitchTo)}</span></a>
          </div>
        </div>
        <div class="site-header__actions">
          ${btn({ ...cta2, kind: 'ghost' }, lang, ' btn--sm site-header__cta2')}
          ${btn({ ...C.nav.cta, kind: 'primary' }, lang, ' btn--sm site-header__cta')}
          <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" data-menu-btn data-open="${esc(C.ui.menuOpen)}" data-close="${esc(C.ui.menuClose)}"><span class="sr-only">${esc(C.ui.menuOpen)}</span>${icon('menu', 'ico menu-btn__open')}${icon('close', 'ico menu-btn__close')}</button>
        </div>
      </div>
    </div>
    <div class="site-header__nav"><div class="wrap">
      <nav class="nav" id="site-nav" aria-label="${esc(C.ui.navLabel)}" data-nav><ul class="nav__list">${items}</ul>
        <div class="nav__mobile-cta">${btn({ ...C.nav.cta, kind: 'primary' }, lang, ' btn--block')}${btn({ ...cta2, kind: 'ghost' }, lang, ' btn--block')}</div></nav>
    </div></div></header>`;
}

function footer(lang) {
  const C = LANGS[lang];
  const F = C.footer;
  return `<footer class="site-footer"><div class="wrap">
    <div class="site-footer__top">
      <div class="site-footer__brand"><a class="brand" href="${ROUTES.home[lang]}" aria-label="${esc(C.ui.homeLabel)}"><img src="/assets/brand/Vcyber_Logo_128.webp" alt="" width="44" height="44" loading="lazy"><span class="brand__name">VCyber<span>Technology</span></span></a>
        <p class="site-footer__tagline">${esc(F.tagline)}</p><p>${esc(F.statement)}</p></div>
      ${F.columns.map((col) => `<nav class="site-footer__col" aria-label="${esc(col.title)}"><h2>${esc(col.title)}</h2><ul>${col.links.map((l) => `<li><a href="${resolve(l.href, lang)}">${esc(l.label)}</a></li>`).join('')}</ul></nav>`).join('')}
      <div class="site-footer__col"><h2>${esc(F.contactTitle)}</h2><ul class="site-footer__contact">${F.contact.map((c) => `<li><small>${esc(c.label)}</small>${c.href ? `<a href="${esc(c.href)}">${esc(c.value)}</a>` : `<span>${esc(c.value)}</span>`}</li>`).join('')}</ul></div>
    </div>
  </div>
  <div class="site-footer__bottom"><div class="wrap"><p>${esc(F.copyright)}</p><ul>${F.legal.map((l) => `<li><a href="${resolve(l.href, lang)}">${esc(l.label)}</a></li>`).join('')}<li><a href="${ROUTES.home[OTHER[lang]]}" hreflang="${OTHER[lang]}" lang="${OTHER[lang]}">${lang === 'vi' ? 'English' : 'Tiếng Việt'}</a></li></ul></div></div>
  </footer>`;
}

function jsonld(id, lang, chain) {
  const C = LANGS[lang];
  const P = C.pages[id];
  const org = {
    '@type': 'Organization', '@id': `${SITE_URL}/#organization`, name: 'VCyber Technology', url: `${SITE_URL}/`,
    logo: `${SITE_URL}/assets/brand/icon-512.png`, email: C.footer.contact[0].value,
  };
  const graph = [];
  if (id === 'home') {
    graph.push(org, { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: `${SITE_URL}/`, name: 'VCyber Technology', inLanguage: ['vi-VN', 'en-US'], publisher: { '@id': `${SITE_URL}/#organization` } });
  }
  if (P.person) {
    graph.push({ '@type': 'Person', '@id': `${SITE_URL}${ROUTES.founder.vi}#person`, name: P.person.name, jobTitle: P.person.jobTitle, affiliation: { '@id': `${SITE_URL}/#organization` }, sameAs: P.person.sameAs, url: SITE_URL + ROUTES[id][lang], image: `${SITE_URL}/assets/img/founder.jpg` });
  }
  if (P.app) {
    graph.push({ '@type': 'SoftwareApplication', name: P.app.name, operatingSystem: P.app.os, applicationCategory: P.app.category, url: P.app.url, description: P.description });
  }
  if (P.article) {
    graph.push({ '@type': 'Article', headline: P.article.title, description: P.article.excerpt, inLanguage: lang === 'vi' ? 'vi-VN' : 'en-US', publisher: { '@id': `${SITE_URL}/#organization` }, mainEntityOfPage: SITE_URL + ROUTES[id][lang] });
  }
  if (id === 'faq') {
    const items = P.sections.find((s) => s.type === 'faq').items;
    graph.push({ '@type': 'FAQPage', mainEntity: items.map((q) => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.a } })) });
  }
  if (chain.length) {
    graph.push({ '@type': 'BreadcrumbList', itemListElement: chain.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, item: SITE_URL + c.url })) });
  }
  if (!graph.length) return '';
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
}

function page(id, lang, { notFound = false } = {}) {
  const C = LANGS[lang];
  const P = notFound ? { title: `404 | VCyber Technology`, description: C.notFound.body } : C.pages[id];
  const r = ROUTES[id];
  const url = SITE_URL + r[lang];
  const chain = notFound ? [] : crumbs(id, lang);
  const noindex = notFound || r.noindex;
  let main;
  if (notFound) {
    const nf = C.notFound;
    main = `<section class="hero hero--solo hero--404"><div class="wrap"><div class="panel panel--solo"><div class="panel__copy"><p class="eyebrow">404</p><h1 class="hero__title">${esc(nf.title)}</h1><p class="lede">${esc(nf.body)}</p>${ctas(nf.ctas, lang)}</div></div></div></section>`;
  } else if (P.article) {
    main = articlePage(id, lang);
  } else {
    main = P.sections.map((s) => {
      if (!R[s.type]) throw new Error(`No renderer for section type "${s.type}" (${id})`);
      return R[s.type](s, lang);
    }).join('\n');
  }
  const bc = chain.length ? `<nav class="crumbs" aria-label="${esc(C.ui.breadcrumb)}"><div class="wrap"><ol>${chain.map((c, i) => `<li>${i === chain.length - 1 ? `<span aria-current="page">${esc(c.label)}</span>` : `<a href="${c.url}">${esc(c.label)}</a>`}</li>`).join('')}</ol></div></nav>` : '';
  const alt = notFound ? '' : `<link rel="alternate" hreflang="vi" href="${SITE_URL + r.vi}"><link rel="alternate" hreflang="en" href="${SITE_URL + r.en}"><link rel="alternate" hreflang="x-default" href="${SITE_URL + r.vi}">`;

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(P.title)}</title>
<meta name="description" content="${esc(P.description)}">
${noindex ? '<meta name="robots" content="noindex, follow">' : `<link rel="canonical" href="${url}">`}
${alt}
<meta property="og:type" content="${P.article ? 'article' : 'website'}">
<meta property="og:site_name" content="VCyber Technology">
<meta property="og:locale" content="${C.locale}">
<meta property="og:title" content="${esc(P.title)}">
<meta property="og:description" content="${esc(P.description)}">
${notFound ? '' : `<meta property="og:url" content="${url}">`}
<meta property="og:image" content="${SITE_URL}/assets/img/og-vcyber.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#051F4D">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/brand/favicon-32.png">
<link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap">
<link rel="stylesheet" href="${CSS}">
${notFound ? '' : jsonld(id, lang, chain)}
<script defer src="${JS}"></script>
</head>
<body class="page-${esc(id)}">
<a class="skip" href="#main">${esc(C.ui.skip)}</a>
${header(id, lang)}
<main id="main" tabindex="-1">
${bc}
${main}
</main>
${footer(lang)}
</body>
</html>
`;
}

// ------------------------------------------------------------------ lint
// Quy ước câu chữ: không dùng gạch dài, gạch ngắn hay "--" trong nội dung hiển thị.
function lintDashes(node, path) {
  if (typeof node === 'string') {
    if (/[—–]|--/.test(node)) throw new Error(`Dấu gạch không được phép trong nội dung tại ${path}: "${node}"`);
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) lintDashes(v, `${path}.${k}`);
  }
}
for (const [lang, C] of Object.entries(LANGS)) lintDashes(C, lang);

// ------------------------------------------------------------------ write
function out(path, html) {
  const file = join(ROOT, path.endsWith('/') ? path + 'index.html' : path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

// Xoá thư mục sinh ra ở lần build trước (chỉ các thư mục cấp 1 của route).
const generatedDirs = new Set();
for (const r of Object.values(ROUTES)) for (const p of [r.vi, r.en]) { const seg = p.split('/')[1]; if (seg) generatedDirs.add(seg); }
for (const d of generatedDirs) { if (existsSync(join(ROOT, d))) rmSync(join(ROOT, d), { recursive: true, force: true }); }

let count = 0;
for (const lang of Object.keys(LANGS)) {
  for (const id of Object.keys(ROUTES)) {
    if (!LANGS[lang].pages[id]) throw new Error(`Missing page "${id}" in ${lang} content`);
    out(ROUTES[id][lang], page(id, lang));
    count++;
  }
}
// GitHub Pages dùng /404.html cho mọi đường dẫn không tồn tại; bản EN được chọn bằng JS khi path bắt đầu bằng /en/.
out('404.html', page('home', 'vi', { notFound: true }).replace('</head>', `<script>if(location.pathname.indexOf('/en/')===0)location.replace('/en/404.html');</script>\n</head>`));
out('en/404.html', page('home', 'en', { notFound: true }));

// sitemap + robots
const urls = Object.entries(ROUTES).filter(([, r]) => !r.noindex).flatMap(([, r]) => ['vi', 'en'].map((l) => `  <url><loc>${SITE_URL + r[l]}</loc><lastmod>${BUILD_DATE}</lastmod><xhtml:link rel="alternate" hreflang="vi" href="${SITE_URL + r.vi}"/><xhtml:link rel="alternate" hreflang="en" href="${SITE_URL + r.en}"/></url>`));
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
out('robots.txt', `User-agent: *\nAllow: /\nDisallow: /_src/\nDisallow: /_legacy/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

console.log(`Built ${count} pages + 404 (vi/en), sitemap.xml, robots.txt`);
