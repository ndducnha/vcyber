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
import { qrPretty } from './qr.mjs';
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
// Hình hero vẽ như ảnh chụp vật thật (tem, bao bì, chứng từ) thay cho giao diện giả lập.
// Chữ trên tem để tiếng Việt vì đó là nhãn hàng Việt; mã dùng dải 950 GS1 dành cho minh họa.
// Mã vạch EAN-13 vẽ đúng bảng mã hóa GS1 (để hình minh họa quét được thật).
function ean13Svg(code) {
  const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
  const Rr = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
  const PAR = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
  const d = code.split('').map(Number);
  let bits = '101';
  for (let i = 1; i <= 6; i++) bits += (PAR[d[0]][i - 1] === 'L' ? L : G)[d[i]];
  bits += '01010';
  for (let i = 7; i <= 12; i++) bits += Rr[d[i]];
  bits += '101';
  const guard = (i) => i < 3 || (i >= 45 && i < 50) || i >= 92;
  let bars = '';
  for (let i = 0; i < bits.length; i++) if (bits[i] === '1') bars += `<rect x="${i + 11}" y="0" width="1" height="${guard(i) ? 62 : 56}"/>`;
  const t = (x, str) => `<text x="${x}" y="70" text-anchor="middle">${str}</text>`;
  return `<svg class="ean" viewBox="0 0 117 72" role="img" aria-label="EAN-13 ${code}"><g fill="currentColor">${bars}</g><g class="ean__t">${t(5, d[0])}${t(35, code.slice(1, 7))}${t(81, code.slice(7))}</g></svg>`;
}





function seal() {
  return `<svg class="seal" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="sealp" d="M60,60 m-41,0 a41,41 0 1,1 82,0 a41,41 0 1,1 -82,0"/></defs>
    <g fill="none" stroke="currentColor"><circle cx="60" cy="60" r="55" stroke-width="3.2"/><circle cx="60" cy="60" r="31" stroke-width="1.4"/></g>
    <text font-family="Arial, sans-serif" font-size="10.2" font-weight="700" letter-spacing="1.4" fill="currentColor"><textPath href="#sealp">CÔNG TY CỔ PHẦN THỰC PHẨM MẪU ★ BÌNH DƯƠNG ★</textPath></text>
    <text x="60" y="57" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="700" fill="currentColor">MST</text>
    <text x="60" y="70" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" fill="currentColor">0000000000</text></svg>`;
}

const GTIN = '9506000134352';
// Mã QR thật (quét được), trỏ tới bản demo nền tảng truy xuất và nhãn điện tử.
const QR_URL = 'https://demo.vcyber.vn';
const qrReal = (color = '#111') => qrPretty(QR_URL, { color, eye: color });
const photo = (surface, inner, lang) => `<figure class="hero-visual photo photo--${surface}">${inner}<figcaption>${esc(LANGS[lang].ui.illustrative)}</figcaption></figure>`;

// ---------- Sản phẩm thật có mã QR (SVG có đổ bóng, ánh sáng, chất liệu) ----------
const nest = (svg, x, y, w, h) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
const shadow = (id, cx, cy, rx) => `<filter id="${id}" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="7"/></filter></defs><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="9" fill="#000" opacity=".38" filter="url(#${id})"/>`;
const T = (x, y, txt, a = '') => `<text x="${x}" y="${y}" ${a}>${esc(txt)}</text>`;
const F = 'font-family="Montserrat, Arial, sans-serif"';
const SERIF = 'font-family="Georgia, \'Times New Roman\', serif"';
const MONO = 'font-family="ui-monospace, Menlo, Consolas, monospace"';

// Túi trà đứng (mặt trước hoặc mặt sau)
function pouch(side) {
  const body = 'M112,44 H288 L292,72 Q300,200 304,326 Q305,350 283,352 H117 Q95,350 96,326 Q100,200 108,72 Z';
  const front = `
    ${T(200, 116, 'TÂN CƯƠNG · THÁI NGUYÊN', `${F} font-size="7.4" font-weight="700" letter-spacing="1.6" fill="#e2cf93" text-anchor="middle"`)}
    ${T(200, 156, 'Trà Xanh', `${SERIF} font-size="36" font-style="italic" fill="#fff" text-anchor="middle"`)}
    ${T(200, 176, 'TÚI LỌC · 25 × 10 G', `${F} font-size="9" font-weight="600" letter-spacing="2" fill="#cfe3d6" text-anchor="middle"`)}
    <g transform="translate(200,232)"><path d="M0,0 C-30,-6 -46,-26 -42,-42 C-20,-40 -4,-24 0,0Z" fill="#8fc49f"/><path d="M0,0 C26,-10 36,-32 30,-46 C10,-40 -2,-22 0,0Z" fill="#b9dfc2"/><path d="M-21,-21 L0,0 M15,-23 L0,0" stroke="#2c6a4c" stroke-width="1"/><path d="M0,0 V12" stroke="#8fc49f" stroke-width="2"/></g>
    <rect x="126" y="256" width="148" height="76" rx="4" fill="#fbfaf4"/>
    <g style="color:#111">${nest(qrReal(), 132, 262, 62, 62)}</g>
    ${T(200, 280, 'Quét mã để xem', `${F} font-size="7.2" font-weight="700" fill="#111"`)}
    ${T(200, 291, 'nhãn điện tử', `${F} font-size="7.2" font-weight="700" fill="#111"`)}
    ${T(200, 310, 'Lô 261122A1', `${MONO} font-size="7.6" font-weight="700" fill="#222"`)}
    ${T(200, 321, 'HSD 22/11/2027', `${MONO} font-size="7.6" fill="#222"`)}`;
  const back = `
    <rect x="122" y="100" width="156" height="234" rx="3" fill="#fbfaf4"/>
    ${T(132, 118, 'TRÀ XANH TÚI LỌC', `${F} font-size="9" font-weight="800" letter-spacing="1" fill="#111"`)}
    <line x1="132" y1="124" x2="268" y2="124" stroke="#111"/>
    ${['Thành phần: 100% lá trà xanh.', 'Khối lượng tịnh: 250 g.', 'Chịu trách nhiệm: Công ty CP', 'Thực phẩm Mẫu, Bình Dương.', 'Xuất xứ: Việt Nam.'].map((t, i) => T(132, 138 + i * 11, t, 'font-family="Arial, sans-serif" font-size="7.4" fill="#222"')).join('')}
    <rect x="132" y="200" width="136" height="70" rx="3" fill="none" stroke="#111" stroke-width="1.4"/>
    <g style="color:#111">${nest(qrReal(), 137, 205, 60, 60)}</g>
    ${T(201, 222, 'Quét mã để xem', `${F} font-size="6.6" font-weight="700" fill="#111"`)}
    ${T(201, 232, 'nhãn điện tử', `${F} font-size="6.6" font-weight="700" fill="#111"`)}
    ${['Hướng dẫn sử dụng,', 'bảo quản, cảnh báo,', 'thông tin lô.'].map((t, i) => T(202, 246 + i * 9, t, 'font-family="Arial, sans-serif" font-size="6.6" fill="#444"')).join('')}
    <g style="color:#111">${nest(ean13Svg(GTIN), 130, 278, 80, 50)}</g>
    ${T(268, 304, 'Lô 261122A1', `${MONO} font-size="7" font-weight="700" fill="#222" text-anchor="end"`)}
    ${T(268, 315, 'HSD 22/11/2027', `${MONO} font-size="7" fill="#222" text-anchor="end"`)}`;
  return `<svg class="product" viewBox="0 0 400 400" role="img" aria-label="${side === 'back' ? 'Mặt sau túi trà có mã QR nhãn điện tử' : 'Túi trà xanh có mã QR nhãn điện tử'}"><defs>
    <linearGradient id="pg" x1="0" x2="1"><stop offset="0" stop-color="#0f3123"/><stop offset=".16" stop-color="#2a654a"/><stop offset=".4" stop-color="#3b7f5c"/><stop offset=".76" stop-color="#235840"/><stop offset="1" stop-color="#0d2a1e"/></linearGradient>
    <linearGradient id="ph" x1="0" x2="1"><stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".2"/><stop offset=".37" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="pv" x1="0" y1="0" x2="0" y2="1"><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
    <pattern id="pseal" width="4" height="22" patternUnits="userSpaceOnUse"><rect width="2" height="22" fill="#000" opacity=".2"/></pattern>
    ${shadow('psh', 200, 356, 120)}
    <path d="${body}" fill="url(#pg)"/>
    <rect x="112" y="44" width="176" height="22" fill="url(#pseal)"/>
    <path d="M108,76 l9,4 l-9,4z" fill="#0a2017"/>
    <line x1="110" y1="88" x2="290" y2="88" stroke="#000" stroke-opacity=".22"/>
    ${side === 'back' ? back : front}
    <path d="${body}" fill="url(#ph)"/><path d="${body}" fill="url(#pv)"/></svg>`;
}

// Hũ mật ong thủy tinh, nhãn quấn có QR truy xuất theo lô
function jar() {
  return `<svg class="product" viewBox="0 0 400 400" role="img" aria-label="Hũ mật ong có mã QR truy xuất theo lô"><defs>
    <linearGradient id="jg" x1="0" x2="1"><stop offset="0" stop-color="#6b3304"/><stop offset=".22" stop-color="#c8740f"/><stop offset=".45" stop-color="#eba536"/><stop offset=".7" stop-color="#c2700f"/><stop offset="1" stop-color="#5e2c03"/></linearGradient>
    <linearGradient id="jl" x1="0" x2="1"><stop offset="0" stop-color="#5a4a1c"/><stop offset=".35" stop-color="#c9a74a"/><stop offset=".5" stop-color="#f0d98a"/><stop offset=".7" stop-color="#b8953a"/><stop offset="1" stop-color="#4d3f17"/></linearGradient>
    <linearGradient id="jw" x1="0" x2="1"><stop offset="0" stop-color="#d8cfb8"/><stop offset=".3" stop-color="#fbf6e8"/><stop offset=".7" stop-color="#f4eedd"/><stop offset="1" stop-color="#c9bfa5"/></linearGradient>
    <pattern id="jr" width="4" height="34" patternUnits="userSpaceOnUse"><rect width="1.4" height="34" fill="#000" opacity=".22"/></pattern>
    ${shadow('jsh', 200, 350, 96)}
    <rect x="122" y="112" width="156" height="234" rx="30" fill="url(#jg)"/>
    <rect x="160" y="100" width="80" height="16" fill="#7a3a05"/>
    <rect x="150" y="68" width="100" height="36" rx="4" fill="url(#jl)"/><rect x="150" y="68" width="100" height="36" rx="4" fill="url(#jr)"/>
    <path d="M122,172 Q200,182 278,172 V292 Q200,302 122,292 Z" fill="url(#jw)"/>
    ${T(200, 196, 'MẬT ONG', `${F} font-size="15" font-weight="800" letter-spacing="3" fill="#5a2d05" text-anchor="middle"`)}
    ${T(200, 216, 'hoa nhãn Hưng Yên', `${SERIF} font-size="12" font-style="italic" fill="#7a4a10" text-anchor="middle"`)}
    <line x1="150" y1="224" x2="250" y2="224" stroke="#c49a4a"/>
    <g style="color:#1a1a1a">${nest(qrReal(), 140, 230, 54, 54)}</g>
    ${T(202, 246, 'Truy xuất lô', `${F} font-size="8" font-weight="700" fill="#3a2a10"`)}
    ${T(202, 258, '261122A1', `${MONO} font-size="9" font-weight="800" fill="#1a1a1a"`)}
    ${T(202, 271, 'Quét để xem', `${F} font-size="7" fill="#5a4a2a"`)}
    ${T(202, 280, 'nguồn gốc · 500 g', `${F} font-size="7" fill="#5a4a2a"`)}
    <rect x="138" y="122" width="10" height="210" rx="5" fill="#fff" opacity=".28"/><rect x="154" y="126" width="3" height="200" rx="1.5" fill="#fff" opacity=".22"/>
    <rect x="258" y="130" width="5" height="190" rx="2.5" fill="#fff" opacity=".12"/></svg>`;
}

// Hộp cà phê: mặt trước thương hiệu, mặt bên có mã vạch EAN-13 và QR
function box() {
  return `<svg class="product" viewBox="0 0 400 400" role="img" aria-label="Hộp cà phê có mã vạch và mã QR"><defs>
    <linearGradient id="bf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a2d16"/><stop offset="1" stop-color="#6e1d0c"/></linearGradient>
    ${shadow('bsh', 212, 352, 130)}
    <polygon points="90,130 180,94 330,124 240,160" fill="#c24a2a"/>
    <g transform="matrix(1,0.2,0,1,90,130)">
      <rect width="150" height="200" fill="url(#bf)"/>
      <rect y="14" width="150" height="26" fill="#f2e3c6"/>
      ${T(75, 31, 'CÀ PHÊ VIỆT', `${F} font-size="11" font-weight="800" letter-spacing="2.5" fill="#6e1d0c" text-anchor="middle"`)}
      ${T(75, 82, 'Cà Phê Sữa', `${SERIF} font-size="24" font-style="italic" fill="#fff" text-anchor="middle"`)}
      ${T(75, 100, 'HÒA TAN', `${F} font-size="9" font-weight="700" letter-spacing="3" fill="#f2c98a" text-anchor="middle"`)}
      <ellipse cx="75" cy="150" rx="34" ry="10" fill="#f2e3c6"/><path d="M41,150 Q44,176 75,178 Q106,176 109,150" fill="#f2e3c6"/><ellipse cx="75" cy="150" rx="28" ry="7" fill="#6b3a1e"/>
      <path d="M68,130 q-6,-8 0,-16 M82,130 q-6,-8 0,-16" stroke="#f2e3c6" stroke-width="2" fill="none" opacity=".7"/>
      ${T(75, 194, '20 gói × 18 g', `${F} font-size="8" fill="#f2e3c6" text-anchor="middle"`)}
    </g>
    <g transform="matrix(1,-0.4,0,1,240,160)">
      <rect width="90" height="200" fill="#efe4cc"/>
      ${T(45, 22, 'Quét mã để xem', `${F} font-size="6.8" font-weight="700" fill="#2a1a10" text-anchor="middle"`)}
      ${T(45, 31, 'nhãn điện tử', `${F} font-size="6.8" font-weight="700" fill="#2a1a10" text-anchor="middle"`)}
      <g style="color:#111">${nest(qrReal(), 19, 38, 52, 52)}</g>
      ${T(45, 104, 'Lô 261122A1', `${MONO} font-size="6.6" font-weight="700" fill="#222" text-anchor="middle"`)}
      ${T(45, 113, 'HSD 22/11/2027', `${MONO} font-size="6.6" fill="#222" text-anchor="middle"`)}
      <rect x="8" y="128" width="74" height="54" fill="#fff"/>
      <g style="color:#111">${nest(ean13Svg(GTIN), 10, 131, 70, 46)}</g>
      <rect width="90" height="200" fill="#000" opacity=".13"/>
    </g></svg>`;
}

// Túi cà phê xuất khẩu đáy bằng, giấy kraft, tem hộ chiếu số
function bag() {
  const body = 'M118,64 H282 L288,340 Q288,350 278,350 H122 Q112,350 112,340 Z';
  return `<svg class="product" viewBox="0 0 400 400" role="img" aria-label="Túi cà phê xuất khẩu có mã QR hộ chiếu số"><defs>
    <linearGradient id="kg" x1="0" x2="1"><stop offset="0" stop-color="#8a6237"/><stop offset=".2" stop-color="#c49a66"/><stop offset=".45" stop-color="#d6b07d"/><stop offset=".8" stop-color="#b48655"/><stop offset="1" stop-color="#7b552d"/></linearGradient>
    <filter id="kn"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .1  0 0 0 .6 0"/></filter>
    <clipPath id="kc"><path d="${body}"/></clipPath>
    ${shadow('ksh', 200, 354, 110)}
    <path d="${body}" fill="url(#kg)"/>
    <rect x="100" y="40" width="200" height="320" filter="url(#kn)" clip-path="url(#kc)" opacity=".35"/>
    <path d="M118,64 H282 L284,78 H116 Z" fill="#000" opacity=".12"/>
    <circle cx="200" cy="96" r="9" fill="#2b2b2b"/><circle cx="200" cy="96" r="4" fill="#555"/>
    <rect x="136" y="116" width="128" height="116" fill="#1c1c1c"/>
    ${T(200, 146, 'ROASTED', `${F} font-size="17" font-weight="800" letter-spacing="3" fill="#fff" text-anchor="middle"`)}
    ${T(200, 168, 'COFFEE', `${F} font-size="17" font-weight="800" letter-spacing="3" fill="#fff" text-anchor="middle"`)}
    <line x1="160" y1="180" x2="240" y2="180" stroke="#c9a24a"/>
    ${T(200, 196, 'ROBUSTA · ĐẮK LẮK', `${F} font-size="7.6" font-weight="700" letter-spacing="1.5" fill="#c9a24a" text-anchor="middle"`)}
    ${T(200, 216, '500 G · WHOLE BEAN', `${F} font-size="7.6" letter-spacing="1" fill="#ddd" text-anchor="middle"`)}
    <g transform="rotate(-3 200 290)"><rect x="140" y="250" width="120" height="80" fill="#fffdf7"/>
      <g style="color:#111">${nest(qrReal(), 146, 256, 54, 54)}</g>
      ${T(206, 270, 'DIGITAL', `${F} font-size="7.6" font-weight="800" letter-spacing="1" fill="#111"`)}
      ${T(206, 280, 'PRODUCT', `${F} font-size="7.6" font-weight="800" letter-spacing="1" fill="#111"`)}
      ${T(206, 290, 'PASSPORT', `${F} font-size="7.6" font-weight="800" letter-spacing="1" fill="#111"`)}
      ${T(206, 303, 'Origin · Certificates', 'font-family="Arial, sans-serif" font-size="5.6" fill="#444"')}
      ${T(146, 322, 'Batch 261122A1 · Made in VN', `${MONO} font-size="5.6" fill="#222"`)}</g>
    </svg>`;
}

// Hộp sữa nắp mái nhà, mã in phun và mã 2D trên mặt trước
function carton() {
  return `<svg class="product" viewBox="0 0 400 400" role="img" aria-label="Hộp sữa có mã in phun và mã QR"><defs>
    <pattern id="dm2" width="2" height="2" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".78" fill="#1d1f24"/></pattern>
    ${shadow('csh', 214, 352, 132)}
    <g transform="translate(-52,-78) scale(1.24)">
    <polygon points="150,96 270,116 270,106 150,86" fill="#e9eef5"/>
    <polygon points="120,140 240,160 270,116 150,96" fill="#f7f9fc"/>
    <polygon points="240,160 300,140 270,116" fill="#cfd8e3"/>
    <g transform="matrix(1,0.1667,0,1,120,140)">
      <rect width="120" height="190" fill="#fbfcfe"/>
      <path d="M0,120 Q30,104 60,118 T120,112 V190 H0 Z" fill="#1f5fae"/>
      ${T(60, 34, 'SỮA TƯƠI', `${F} font-size="16" font-weight="800" letter-spacing="1.5" fill="#1f5fae" text-anchor="middle"`)}
      ${T(60, 48, 'tiệt trùng · 1 lít', `${SERIF} font-size="9" font-style="italic" fill="#3a5a8a" text-anchor="middle"`)}
      <text x="7" y="70" ${MONO} font-weight="800" font-size="7.6" letter-spacing=".6" fill="url(#dm2)">LOT 261122A1</text>
      <text x="7" y="81" ${MONO} font-weight="800" font-size="7.6" letter-spacing=".6" fill="url(#dm2)">HSD 22.11.27</text>
      <g style="color:#1d1f24">${nest(qrReal(), 84, 58, 30, 30)}</g>
      ${T(60, 164, 'Quét mã để xem', `${F} font-size="7" font-weight="700" fill="#fff" text-anchor="middle"`)}
      ${T(60, 174, 'nhãn điện tử', `${F} font-size="7" font-weight="700" fill="#fff" text-anchor="middle"`)}
    </g>
    <g transform="matrix(1,-0.3333,0,1,240,160)"><rect width="60" height="190" fill="#e3e9f1"/><path d="M0,110 Q30,100 60,108 V190 H0 Z" fill="#174c8c"/><rect width="60" height="190" fill="#000" opacity=".08"/></g></g></svg>`;
}

// Biên bản có dấu đỏ và ô chữ ký số (an toàn dữ liệu)
const vSigned = () => `<div class="sheet sheet--doc">
  <div class="doc__top"><p><b>CÔNG TY CP THỰC PHẨM MẪU</b><span>Số: 27/2026/BB-QA</span></p><p><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><span><u>Độc lập - Tự do - Hạnh phúc</u></span></p></div>
  <p class="doc__title">BIÊN BẢN DIỄN TẬP TRUY XUẤT VÀ THU HỒI</p>
  <p class="doc__line">Lô 261122A1, trà xanh túi lọc 250 g, sản xuất 22/11/2026.</p>
  <p class="doc__line">Truy ngược: lô nguyên liệu 2611-07, ca A, dây chuyền 1.</p>
  <p class="doc__line">Truy xuôi: 1.200 đơn vị tại 2 điểm bán. Cân đối số lượng: khớp.</p>
  <div class="doc__sign"><div class="esign"><b>Signature Valid</b><span>Ký bởi: CÔNG TY CP THỰC PHẨM MẪU</span><span>Ký ngày: 22/11/2026 09:42</span></div><div class="doc__seal">${seal()}<p>GIÁM ĐỐC</p></div></div></div>`;

function visual(kind, lang) {
  switch (kind) {
    case 'home': return photo('night', pouch('front'), lang);
    case 'macqr': {
      // Ảnh quảng bá do khách hàng cung cấp: Mạc Triều Trà (ESG Valley) với tem nhãn điện tử. Hiện trọn khung, không cắt.
      const cap = lang === 'vi' ? 'Hình minh họa nhãn điện tử trên sản phẩm Mạc Triều Trà, ESG Valley' : 'Illustration: electronic label on Mac Trieu Tea, ESG Valley';
      const alt = lang === 'vi' ? 'Túi giấy Mạc Triều Trà của ESG Valley với tem mã QR nhãn điện tử và truy xuất nguồn gốc, quét mở bản demo VCyber' : 'Mac Trieu Tea paper bag by ESG Valley with a QR electronic label and traceability sticker that opens the VCyber demo';
      return `<figure class="hero-visual photo photo--img photo--banner photo--tall"><img src="/assets/img/hero-nhan-dien-tu-1372.jpg" srcset="/assets/img/hero-nhan-dien-tu-820.jpg 820w, /assets/img/hero-nhan-dien-tu-1372.jpg 1372w" sizes="(min-width: 981px) 52vw, 100vw" width="1372" height="1147" alt="${esc(alt)}" fetchpriority="high" decoding="async"><figcaption>${esc(cap)}</figcaption></figure>`;
    }
    case 'mac': {
      // Ảnh sản phẩm thật do khách hàng cung cấp (Mạc Triều Trà, ESG Valley).
      const cap = lang === 'vi' ? 'Hình minh họa mã QR trên ảnh sản phẩm Mạc Triều Trà, ESG Valley' : 'Illustrative QR code on a photo of Mac Trieu Tea, ESG Valley';
      const tag = lang === 'vi'
        ? { a: 'Quét mã để xem', b: 'nhãn điện tử', c: 'Nguồn gốc · Lô 261122A1' }
        : { a: 'Scan to view the', b: 'electronic label', c: 'Origin · Batch 261122A1' };
      const alt = lang === 'vi' ? 'Hộp quà trà Mạc Triều Trà và túi giấy của ESG Valley' : 'Mac Trieu Tea gift box and paper bag by ESG Valley';
      return `<figure class="hero-visual photo photo--img"><img src="/assets/img/hero-mac-trieu-tra-1800.jpg" srcset="/assets/img/hero-mac-trieu-tra-960.jpg 960w, /assets/img/hero-mac-trieu-tra-1800.jpg 1800w" sizes="(min-width: 981px) 60vw, 100vw" width="1800" height="1156" alt="${esc(alt)}" fetchpriority="high" decoding="async"><div class="qr-tag">${qrPretty(QR_URL, { logo: '/assets/brand/Vcyber_Logo_128.webp' })}<p><b>${esc(tag.a)}</b><b>${esc(tag.b)}</b><span>${esc(tag.c)}</span></p></div><figcaption>${esc(cap)}</figcaption></figure>`;
    }
    case 'barcode': return photo('studio', box(), lang);
    case 'trace': return photo('wood', jar(), lang);
    case 'label': return photo('studio', pouch('back'), lang);
    case 'dpp': return photo('wood', bag(), lang);
    case 'uid': return photo('studio-cool', carton(), lang);
    case 'sign': return photo('desk', vSigned(), lang);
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
        <div class="hero__copy">${eyebrow(s.eyebrow)}<${H} class="hero__title">${inline(s.h1 || s.h2, lang)}</${H}>${s.lead ? `<p class="hero__lead">${esc(s.lead)}</p>` : ''}<div class="hero__body">${paras(s.body, lang)}</div>${s.decrees ? `<ul class="decrees">${s.decrees.map((d) => `<li><a class="decree" href="${esc(resolve(d.href, lang))}"><span class="decree__no">${esc(d.no)}</span><span class="decree__date">${esc(d.date)}</span><span class="decree__d">${esc(d.d)}</span><span class="decree__go">${icon('arrow', 'ico')}</span></a></li>`).join('')}</ul>` : ''}${ctas(s.ctas, lang)}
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
      <ul class="cards cards--${cols}${s.numbered ? ' cards--num' : ''}${s.items.some((it) => it.href) ? ' cards--links' : ''}">${s.items.map((it, i) => `<li class="card">
        ${s.numbered ? `<span class="card__num">${String(i + 1).padStart(2, '0')}</span>` : ''}
        <h3 class="card__title">${esc(it.t)}</h3><p>${inline(it.d, lang)}</p>${it.href ? `<a class="card__more" href="${esc(resolve(it.href, lang))}">${esc(LANGS[lang].ui.seeMore)}<span class="sr-only">: ${esc(it.t)}</span>${icon('arrow', 'ico')}</a>` : ''}</li>`).join('')}</ul>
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
      <div class="table-wrap" role="region" aria-label="${esc(s.h2 || s.eyebrow || '')}" tabindex="0"><table class="dtable"><thead><tr>${s.head.map((h) => (h ? `<th scope="col">${esc(h)}</th>` : '<td></td>')).join('')}</tr></thead>
      <tbody>${s.rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${inline(c, lang)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>${note(s.note, lang)}</div></section>`;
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
      <div>${eyebrow(s.eyebrow)}<h2 class="sec-title">${inline(s.h2, lang)}</h2>${s.intro ? `<div class="sec-intro">${paras(s.intro, lang)}</div>` : ''}</div>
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
    return `${sectionOpen(s, s.compact ? ' sec--compact' : '')}<div class="wrap">${head(s, lang)}
      <ul class="related${s.compact ? ' related--compact' : ''}">${s.links.map((l) => `<li>${aTag(l.href, `<span class="related__t">${esc(l.label)}</span><span class="related__d">${esc(l.d || '')}</span>${icon(isExternal(resolve(l.href, lang)) ? 'external' : 'arrow', 'ico related__ico')}`, lang, 'related__a', true)}</li>`).join('')}</ul></div></section>`;
  },

  faq(s, lang) {
    return `${sectionOpen(s)}<div class="wrap${s.flat ? ' wrap--narrow' : ' split'}">
      ${s.flat ? '' : `<div>${eyebrow(s.eyebrow)}<h2 class="sec-title">${inline(s.h2, lang)}</h2>${s.more ? `<p class="sec-foot sec-foot--left">${btn({ ...s.more, kind: 'secondary' }, lang)}</p>` : ''}</div>`}
      <div class="faq">${s.items.map((it) => `<details class="faq__item"><summary><span>${esc(it.q)}</span>${icon('chevron', 'ico faq__chev')}</summary><div class="faq__a"><p>${inline(it.a, lang)}</p></div></details>`).join('')}</div>
    </div></section>`;
  },

  dates(s, lang) {
    return `${sectionOpen(s)}<div class="wrap">${head(s, lang)}
      <ol class="dates dates--${s.items.length}">${s.items.map((it) => `<li><span class="dates__d">${esc(it.d)}</span><p>${inline(it.t, lang)}</p></li>`).join('')}</ol>
      ${s.foot ? `<p class="dates__foot">${icon('info', 'ico')}<span>${inline(s.foot, lang)}</span></p>` : ''}
      ${s.cta ? `<div class="sec-foot">${btn({ ...s.cta, kind: 'secondary' }, lang)}</div>` : ''}</div></section>`;
  },

  datamap(s, lang) {
    return `<section class="sec sec--flow sec--datamap"${s.id ? ` id="${esc(s.id)}"` : ''}><div class="wrap">${head(s, lang, { center: true })}
      <div class="datamap">${s.cols.map((c, i) => `${i ? `<span class="datamap__arrow" aria-hidden="true">${icon('arrow', 'ico')}</span>` : ''}<div class="datamap__col${i === 1 ? ' datamap__col--core' : ''}">
        <h3>${esc(c.title)}</h3><ul>${c.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}</div>
      ${s.caption ? `<p class="caption">${inline(s.caption, lang)}</p>` : ''}</div></section>`;
  },

  plans(s, lang) {
    return `${sectionOpen(s)}<div class="wrap">${head(s, lang)}
      <ul class="plans">${s.items.map((p) => `<li class="plan${p.featured ? ' plan--featured' : ''}">
        <h2 class="plan__name">${esc(p.name)}</h2><p class="plan__for">${esc(p.for)}</p>
        <ul class="plan__inc">${p.includes.map((t) => `<li>${icon('tick', 'ico')}<span>${esc(t)}</span></li>`).join('')}</ul>
        <p class="plan__price">${esc(p.price)}</p>${btn({ ...p.cta, kind: p.featured ? 'primary' : 'secondary' }, lang, ' btn--block')}</li>`).join('')}</ul>
      ${note(s.note, lang)}</div></section>`;
  },

  tools(s, lang) {
    const L = s.labels;
    const C = LANGS[lang];
    const box = (t, inner) => `<article class="tool" id="${t.id}"><header class="tool__head"><h2>${esc(t.title)}</h2><p>${esc(t.lead)}</p></header>${inner}</article>`;
    const fld = (id, label, attrs = '', opt = '') => `<div class="field"><label for="${id}">${esc(label)}${opt ? ` <span class="field__req">(${esc(opt)})</span>` : ''}</label><input id="${id}" ${attrs}></div>`;
    const out = (name) => `<div class="tool__out" data-out="${name}" role="status" aria-live="polite" hidden></div>`;
    const hint = (h, cta) => `<p class="tool__hint">${icon('info', 'ico')}<span>${inline(h, lang)}${cta ? ` ${aTag(cta.href, cta.label, lang)}` : ''}</span></p>`;
    const g = s.gtin, c = s.count, d = s.dlink, q = s.qr, r = s.ready;
    const msgs = { gtin: g, count: c, dlink: d, qr: q, ready: r, labels: L };
    let qn = 0;
    return `${sectionOpen(s)}<div class="wrap"><div class="tools" data-tools="${esc(JSON.stringify(msgs))}" data-mail="${esc(C.footer.contact[0].value)}">
      ${box(g, `<form class="tool__form" data-tool="gtin" novalidate>${fld('t-gtin', g.label, `name="gtin" inputmode="numeric" autocomplete="off" placeholder="${esc(g.placeholder)}"`)}<button class="btn btn--primary" type="submit"><span>${esc(L.check)}</span></button></form>${out('gtin')}${hint(g.hint)}`)}
      ${box(c, `<form class="tool__form tool__form--grid" data-tool="count" novalidate>
        ${fld('t-p', c.products, 'name="products" type="number" min="1" value="5"')}${fld('t-s', c.sizes, 'name="sizes" type="number" min="1" value="2"')}
        ${fld('t-v', c.variants, 'name="variants" type="number" min="1" value="1"')}${fld('t-r', c.reserve, 'name="reserve" type="number" min="0" max="500" value="50"')}
        <button class="btn btn--primary" type="submit"><span>${esc(L.calc)}</span></button></form>${out('count')}${hint(c.hint, c.hintCta)}`)}
      ${box(d, `<form class="tool__form tool__form--grid" data-tool="dlink" novalidate>
        ${fld('t-dom', d.domain, 'name="domain" type="url" value="https://id.gs1.org"')}${fld('t-dg', d.gtin, 'name="gtin" inputmode="numeric" autocomplete="off"')}
        ${fld('t-dl', d.lot, 'name="lot" autocomplete="off"', d.optional)}${fld('t-ds', d.serial, 'name="serial" autocomplete="off"', d.optional)}
        <button class="btn btn--primary" type="submit"><span>${esc(L.build)}</span></button></form>${out('dlink')}${hint(d.hint)}`)}
      ${box(q, `<form class="tool__form" data-tool="qr" novalidate><div class="field"><label for="t-qr">${esc(q.label)}</label><textarea id="t-qr" name="qr" rows="3" placeholder="${esc(q.placeholder)}"></textarea></div><button class="btn btn--primary" type="submit"><span>${esc(L.check)}</span></button></form>${out('qr')}${hint(q.hint, q.hintCta)}`)}
      ${box(r, `<form class="tool__form" data-tool="ready" novalidate>${r.groups.map((gr, gi) => `<fieldset class="quiz__group"><legend>${gi + 1}. ${esc(gr.name)}</legend>${gr.q.map((t) => { qn++; return `<div class="quiz__q"><p id="q${qn}">${qn}. ${esc(t)}</p><div class="quiz__opts" role="radiogroup" aria-labelledby="q${qn}"><label><input type="radio" name="q${qn}" value="1" data-group="${gi}"><span>${esc(L.yes)}</span></label><label><input type="radio" name="q${qn}" value="0" data-group="${gi}"><span>${esc(L.no)}</span></label></div></div>`; }).join('')}</fieldset>`).join('')}
        <button class="btn btn--primary" type="submit"><span>${esc(r.submit)}</span></button></form>${out('ready')}${hint(r.hint)}`)}
    </div></div></section>`;
  },

  // Sơ đồ kiến trúc kết nối dữ liệu: các cột nối nhau bằng mũi tên, có chú thích nét liền / nét đứt.
  arch(s, lang) {
    const box = (b) => `<li class="arch__box${b.hl ? ' arch__box--hl' : ''}${b.ref ? ' arch__box--ref' : ''}"><b>${esc(b.t)}</b>${b.d ? `<span>${inline(b.d, lang)}</span>` : ''}</li>`;
    return `<section class="sec sec--arch${s.tone ? ` sec--${s.tone}` : ''}"${s.id ? ` id="${esc(s.id)}"` : ''}><div class="wrap">${head(s, lang, { center: true })}
      <div class="arch arch--${s.cols.length}">${s.cols.map((c, i) => `${i ? `<span class="arch__arrow" aria-hidden="true">${icon('arrow', 'ico')}</span>` : ''}<div class="arch__col">
        <h3 class="arch__h"><span>${i + 1}</span>${esc(c.title)}</h3><ul>${c.items.map(box).join('')}</ul></div>`).join('')}</div>
      ${s.legend ? `<ul class="arch__legend">${s.legend.map((l, i) => `<li class="arch__leg arch__leg--${i}">${esc(l)}</li>`).join('')}</ul>` : ''}
      ${note(s.note, lang)}</div></section>`;
  },

  // Cấu trúc mã GTIN-13: các phần của mã kèm chú thích.
  gtin(s, lang) {
    return `${sectionOpen(s)}<div class="wrap split split--center">
      <div>${eyebrow(s.eyebrow)}<h2 class="sec-title">${inline(s.h2, lang)}</h2><div class="lede">${paras(s.body, lang)}</div></div>
      <div><div class="gtin" role="img" aria-label="${esc(s.parts.map((p) => p.v).join(' '))}">${s.parts.map((p, i) => `<div class="gtin__p gtin__p--${i}"><span class="gtin__v">${esc(p.v)}</span><span class="gtin__l">${esc(p.l)}</span></div>`).join('')}</div>
      <ul class="checklist checklist--compact gtin__notes">${s.notes.map((t) => `<li>${icon('tick', 'ico')}<span>${inline(t, lang)}</span></li>`).join('')}</ul></div>
    </div></section>`;
  },

  tiles(s, lang) {
    return `<section class="sec sec--tiles"${s.id ? ` id="${esc(s.id)}"` : ''}><div class="wrap">${head(s, lang, { center: true })}
      <ul class="tiles tiles--${s.items.length}">${s.items.map((it, i) => `<li class="tile tile--${i % 6}"><a href="${esc(resolve(it.href, lang))}">
        <span class="tile__t">${esc(it.t)}</span><span class="tile__d">${inline(it.d, lang)}</span><span class="tile__go">${icon('arrow', 'ico')}</span></a></li>`).join('')}</ul>
      ${s.foot ? `<p class="tiles__foot">${inline(s.foot, lang)}</p>` : ''}</div></section>`;
  },

  help(s, lang) {
    const V = { box, jar, bag, carton, pouch: () => pouch('front'), back: () => pouch('back') };
    const card = (it) => `<a class="help__card${it.visual ? ' help__card--img' : ''}" href="${esc(resolve(it.href, lang))}">${it.visual ? `<span class="help__img">${V[it.visual]()}</span>` : ''}<span class="help__t">${esc(it.t)}</span><span class="help__go">${icon('arrow', 'ico')}</span></a>`;
    const [a, b, c, d] = s.items;
    return `<section class="sec sec--help"${s.id ? ` id="${esc(s.id)}"` : ''}><div class="wrap">
      <h2 class="help__title">${esc(s.h2)}</h2>${s.intro ? `<p class="help__intro">${inline(s.intro, lang)}</p>` : ''}
      <div class="help"><div class="help__col">${card(a)}${card(b)}</div><div class="help__col">${card(c)}${card(d)}</div></div></div></section>`;
  },

  cta(s, lang) {
    return `<section class="sec sec--cta"><div class="cta-band${s.variant ? ` cta-band--${s.variant}` : ''}"><div class="wrap">
      <h2>${inline(s.h2, lang)}</h2>${s.body ? `<p>${inline(s.body, lang)}</p>` : ''}${ctas(s.ctas, lang)}
      ${s.small ? `<p class="cta-band__small">${inline(s.small, lang)}</p>` : ''}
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
    const tag = (req) => `<span class="field__req">${req === 'either' ? `(${esc(f.either)})` : req ? '*' : `(${esc(f.optional)})`}</span>`;
    const field = (name, label, req, input) => `<div class="field" data-field="${name}"><label for="f-${name}">${esc(label)} ${tag(req)}</label>${input}<p class="field__err" id="e-${name}" hidden></p></div>`;
    const group = (name, label, req, opts, extra = '') => `<fieldset class="field field--group" data-field="${name}"${req ? ` aria-describedby="e-${name}"` : ''}><legend>${esc(label)} ${req ? tag(true) : ''}${extra}${req ? '' : tag(false)}</legend>
      <div class="opts">${opts.map((o) => `<label class="opt"><input type="checkbox" name="${name}" value="${esc(o.value)}"><span>${esc(o.label)}</span></label>`).join('')}</div><p class="field__err" id="e-${name}" hidden></p></fieldset>`;
    return `<section class="hero hero--contact"><div class="wrap contact">
      <div class="contact__intro">${eyebrow(s.eyebrow)}<h1 class="hero__title">${esc(s.h1)}</h1><p class="lede">${inline(s.body, lang)}</p>
        <h2 class="contact__h">${esc(s.interestsTitle)}</h2><ul class="checklist checklist--compact">${s.interests.map((i) => `<li>${icon('tick', 'ico')}<span>${esc(i.label)}</span></li>`).join('')}</ul>
        <h2 class="contact__h">${esc(s.infoTitle)}</h2>
        <ul class="contact__info">${C.footer.contact.map((c) => `<li>${icon(c.href?.startsWith('mailto') ? 'mail' : c.href?.startsWith('tel') ? 'phoneCall' : 'pin', 'ico')}<span><small>${esc(c.label)}</small>${c.href ? `<a href="${esc(c.href)}">${esc(c.value)}</a>` : esc(c.value)}</span></li>`).join('')}</ul>
      </div>
      <div class="contact__panel">
        <form class="form" id="contact-form" novalidate action="mailto:${esc(C.footer.contact[0].value)}" method="post" enctype="text/plain"
          data-to="${esc(C.footer.contact[0].value)}" data-subject="${esc(f.mailSubject)}" data-alias="${esc(JSON.stringify(s.topicAlias || {}))}"
          data-labels="${esc(JSON.stringify({ name: f.name, org: f.org, phone: f.phone, email: f.email, product: f.product, market: f.market, interest: f.interest, message: f.message }))}"
          data-errors="${esc(JSON.stringify(f.errors))}">
          <div class="form__summary" role="alert" tabindex="-1" hidden>${esc(f.errorSummary)}</div>
          <div class="form__row">
            ${field('name', f.name, true, `<input id="f-name" name="name" type="text" autocomplete="name" required aria-describedby="e-name">`)}
            ${field('org', f.org, false, `<input id="f-org" name="org" type="text" autocomplete="organization">`)}
          </div>
          <div class="form__row">
            ${field('phone', f.phone, 'either', `<input id="f-phone" name="phone" type="tel" autocomplete="tel" aria-describedby="e-phone">`)}
            ${field('email', f.email, 'either', `<input id="f-email" name="email" type="email" autocomplete="email" aria-describedby="e-email">`)}
          </div>
          ${field('product', f.product, false, `<input id="f-product" name="product" type="text" placeholder="${esc(f.productPlaceholder)}">`)}
          ${group('market', f.market, false, s.markets)}
          ${group('interest', f.interest, true, s.interests, ` <span class="field__req">(${esc(f.interestHint)})</span>`)}
          ${field('message', f.message, false, `<textarea id="f-message" name="message" rows="4"></textarea>`)}
          <div class="hp" aria-hidden="true"><label for="f-website">Website</label><input id="f-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
          <div class="field field--check" data-field="consent"><input id="f-consent" name="consent" type="checkbox" required aria-describedby="e-consent"><label for="f-consent">${inline(f.consent, lang)}</label><p class="field__err" id="e-consent" hidden></p></div>
          <p class="form__warn">${icon('alert', 'ico')}<span>${esc(f.security)}</span></p>
          <button class="btn btn--primary btn--block" type="submit"><span>${esc(f.submit)}</span>${icon('mail', 'ico ico--btn')}</button>
          <p class="form__how">${esc(f.how)}</p>
          <div class="form__status" role="status" aria-live="polite" hidden>${inline(f.opened, lang)}</div>
        </form>
      </div>
    </div></section>`;
  },
};

// ------------------------------------------------------------------ article page
function articlePage(id, lang) {
  const C = LANGS[lang];
  const a = C.pages[id].article;
  const others = C.pages.insights.sections.find((s) => s.type === 'articles').items.filter((x) => x !== id).slice(0, 2);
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
    ${F.disclaimer ? `<p class="site-footer__disclaimer">${icon('info', 'ico')}<span>${esc(F.disclaimer)}</span></p>` : ''}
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
    const items = P.sections.filter((s) => s.type === 'faq').flatMap((s) => s.items);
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
// BASE: tiền tố đường dẫn khi site chạy trong thư mục con (ví dụ GitHub Pages /vcyber).
//   BASE=/vcyber node _src/build.mjs
// Mặc định rỗng: site chạy ở gốc tên miền như bản commit trong repo.
const BASE = (process.env.BASE || '').replace(/\/$/, '');
function withBase(html) {
  if (!BASE) return html;
  return html
    .replace(/(\s(?:href|src|action))="\/(?!\/)/g, `$1="${BASE}/`)
    .replace(/(\ssrcset)="([^"]+)"/g, (_, a, v) => `${a}="${v.split(',').map((x) => x.trim().replace(/^\/(?!\/)/, `${BASE}/`)).join(', ')}"`)
    .replace(/url=\/(?!\/)/g, `url=${BASE}/`)
    .replace(/'\/en\//g, `'${BASE}/en/`);
}

function out(path, html) {
  if (path.endsWith('.html') || path.endsWith('/')) html = withBase(html);
  const file = join(ROOT, path.endsWith('/') ? path + 'index.html' : path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

// Xoá thư mục sinh ra ở lần build trước (chỉ các thư mục cấp 1 của route).
const generatedDirs = new Set();
for (const r of Object.values(ROUTES)) for (const p of [r.vi, r.en]) { const seg = p.split('/')[1]; if (seg) generatedDirs.add(seg); }

// Đường dẫn cũ (trước bản nội dung 12/2026) → trang mới. Sinh trang chuyển hướng noindex.
const REDIRECTS = {
  '/san-pham/nen-tang-truy-xuat-nhan-dien-tu/': 'traceability', '/en/products/traceability-e-label-platform/': 'traceability',
  '/giai-phap/ho-chieu-so-san-pham/': 'dpp',
  '/giai-phap/tich-hop-du-lieu-iot/': 'traceability', '/en/solutions/data-integration-iot/': 'traceability',
  '/nganh-ung-dung/': 'home', '/en/industries/': 'home',
  '/dich-vu/phat-trien-phan-mem/': 'home', '/en/services/software-engineering/': 'home',
  '/dich-vu/an-ninh-mang/': 'datasec', '/en/services/cybersecurity/': 'datasec',
  '/dich-vu/ai-va-cong-nghe-moi/': 'home', '/en/services/ai-emerging-technologies/': 'home',
  '/chuyen-gia-ho-tro/': 'about', '/en/expert-support/': 'about',
  '/cau-hoi-thuong-gap/': 'faq',
  '/chinh-sach-quyen-rieng-tu/': 'terms', '/en/privacy-policy/': 'terms',
  '/kien-thuc/qr-khong-phai-he-thong-truy-xuat/': 'art-qr', '/en/insights/qr-code-is-not-a-traceability-system/': 'art-qr',
  '/kien-thuc/du-lieu-hien-truong-qr-iot-camera/': 'traceability', '/en/insights/field-data-capture-qr-rfid-sensors-ai-camera/': 'traceability',
};
for (const from of Object.keys(REDIRECTS)) { const seg = from.split('/')[1]; if (seg) generatedDirs.add(seg); }
for (const d of generatedDirs) { if (existsSync(join(ROOT, d))) rmSync(join(ROOT, d), { recursive: true, force: true }); }

// Trang landing viết tay (HTML hoàn chỉnh) thay cho trang sinh từ content/*.mjs.
const STANDALONE = { 'oka.vi': 'oka.vi.html' };

let count = 0;
for (const lang of Object.keys(LANGS)) {
  for (const id of Object.keys(ROUTES)) {
    if (!LANGS[lang].pages[id]) throw new Error(`Missing page "${id}" in ${lang} content`);
    const standalone = STANDALONE[`${id}.${lang}`];
    out(ROUTES[id][lang], standalone ? readFileSync(join(ROOT, '_src/standalone', standalone), 'utf8') : page(id, lang));
    count++;
  }
}
for (const [from, id] of Object.entries(REDIRECTS)) {
  const lang = from.startsWith('/en/') ? 'en' : 'vi';
  const to = ROUTES[id][lang];
  out(from, `<!doctype html>\n<html lang="${lang}"><head><meta charset="utf-8"><title>${esc(LANGS[lang].ui.redirect)}</title><meta name="robots" content="noindex"><link rel="canonical" href="${SITE_URL + to}"><meta http-equiv="refresh" content="0; url=${to}"></head><body><p><a href="${to}">${esc(LANGS[lang].ui.redirect)}</a></p></body></html>\n`);
}

// GitHub Pages dùng /404.html cho mọi đường dẫn không tồn tại; bản EN được chọn bằng JS khi path bắt đầu bằng /en/.
out('404.html', page('home', 'vi', { notFound: true }).replace('</head>', `<script>if(location.pathname.indexOf('/en/')===0)location.replace('/en/404.html');</script>\n</head>`));
out('en/404.html', page('home', 'en', { notFound: true }));

// sitemap + robots
const urls = Object.entries(ROUTES).filter(([, r]) => !r.noindex).flatMap(([, r]) => ['vi', 'en'].map((l) => `  <url><loc>${SITE_URL + r[l]}</loc><lastmod>${BUILD_DATE}</lastmod><xhtml:link rel="alternate" hreflang="vi" href="${SITE_URL + r.vi}"/><xhtml:link rel="alternate" hreflang="en" href="${SITE_URL + r.en}"/></url>`));
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
out('robots.txt', `User-agent: *\nAllow: /\nDisallow: /_src/\nDisallow: /_legacy/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

console.log(`Built ${count} pages + 404 (vi/en), sitemap.xml, robots.txt`);
