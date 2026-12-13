// Bộ sinh mã QR tối giản (chuẩn ISO/IEC 18004), chế độ byte, phiên bản 1 đến 6.
// Dùng để vẽ mã QR quét được thật trên hình minh họa. Không cần thư viện ngoài.
const ECC = { // [mã sửa lỗi mỗi khối, số khối] theo phiên bản 1..6
  M: [null, [10, 1], [16, 1], [26, 1], [18, 2], [24, 2], [16, 4]],
  H: [null, [17, 1], [28, 1], [22, 2], [16, 4], [22, 4], [28, 4]],
};
const FMT = { L: 1, M: 0, Q: 3, H: 2 };

const gmul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 0xff; };
function rsDivisor(deg) {
  const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1;
  for (let i = 0; i < deg; i++) { for (let j = 0; j < r.length; j++) { r[j] = gmul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = gmul(root, 2); }
  return r;
}
function rsRemainder(data, div) {
  const r = div.map(() => 0);
  for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gmul(c, f); }); }
  return r;
}
const rawModules = (v) => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; } return r; };
function alignPos(v) {
  if (v === 1) return [];
  const n = Math.floor(v / 7) + 2, size = v * 4 + 17;
  const step = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2;
  const res = [6]; for (let p = size - 7; res.length < n; p -= step) res.splice(1, 0, p);
  return res;
}

export function qrMatrix(text, level = 'H', mask = 2) {
  const bytes = [...Buffer.from(text, 'utf8')];
  let ver = 1;
  for (; ver <= 6; ver++) {
    const [ec, nb] = ECC[level][ver];
    const cap = Math.floor(rawModules(ver) / 8) - ec * nb;
    if (4 + 8 + bytes.length * 8 <= cap * 8) break;
  }
  if (ver > 6) throw new Error('QR: nội dung quá dài');
  const size = ver * 4 + 17, [ec, nb] = ECC[level][ver];
  const raw = Math.floor(rawModules(ver) / 8), cap = raw - ec * nb;
  // dữ liệu
  const bits = [];
  const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(4, 4); put(bytes.length, 8); bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, cap * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0xec; data.length < cap; p ^= 0xec ^ 0x11) data.push(p);
  // chia khối, thêm mã sửa lỗi, xen kẽ
  const short = nb - (raw % nb), shortLen = Math.floor(raw / nb), div = rsDivisor(ec);
  const blocks = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const dat = data.slice(k, k + shortLen - ec + (i < short ? 0 : 1)); k += dat.length;
    const e = rsRemainder(dat, div); if (i < short) dat.push(0);
    blocks.push(dat.concat(e));
  }
  const cw = [];
  for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - ec || j >= short) cw.push(b[i]); });
  // ma trận
  const m = Array.from({ length: size }, () => new Array(size).fill(false));
  const fn = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, d) => { m[y][x] = d; fn[y][x] = true; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
      if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
    }
  }
  const ap = alignPos(ver);
  ap.forEach((ax, i) => ap.forEach((ay, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === ap.length - 1) || (i === ap.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  // định dạng
  const fmtData = (FMT[level] << 3) | mask;
  let rem = fmtData; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const fb = ((fmtData << 10) | rem) ^ 0x5412, bit = (i) => ((fb >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
  set(8, size - 8, true);
  // đặt dữ liệu theo đường zigzag
  let n = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
      if (!fn[y][x] && n < cw.length * 8) { m[y][x] = ((cw[n >>> 3] >>> (7 - (n & 7))) & 1) === 1; n++; }
    }
  }
  // mặt nạ
  const MASK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0][mask];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASK(x, y)) m[y][x] = !m[y][x];
  return m;
}

// SVG mã QR "đẹp": chấm bo tròn, ô định vị bo góc, logo ở tâm (mức H chịu được).
export function qrPretty(text, { color = '#051f4d', eye = '#051f4d', logo = '' } = {}) {
  const m = qrMatrix(text, 'H'), N = m.length, q = 2;
  const inEye = (x, y) => (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
  const c = (N - 1) / 2, hole = Math.ceil(N * 0.24 / 2);
  const inLogo = (x, y) => logo && Math.abs(x - c) <= hole && Math.abs(y - c) <= hole;
  let dots = '';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (m[y][x] && !inEye(x, y) && !inLogo(x, y)) dots += `<rect x="${x + 0.08}" y="${y + 0.08}" width=".84" height=".84" rx=".32"/>`;
  const eyeAt = (x, y) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.6" fill="none" stroke="${eye}" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".8" fill="${eye}"/>`;
  const L = hole * 2 + 1, lx = c - hole;
  const logoEl = logo ? `<rect x="${lx - 0.2}" y="${lx - 0.2}" width="${L + 0.4}" height="${L + 0.4}" rx="1.4" fill="#fff"/><image href="${logo}" x="${lx + 0.5}" y="${lx + 0.5}" width="${L - 1}" height="${L - 1}"/>` : '';
  return `<svg class="qr qr--pretty" viewBox="${-q} ${-q} ${N + 2 * q} ${N + 2 * q}" role="img" aria-label="QR: ${text}"><rect x="${-q}" y="${-q}" width="${N + 2 * q}" height="${N + 2 * q}" fill="#fff"/><g fill="${color}">${dots}</g>${eyeAt(0, 0)}${eyeAt(N - 7, 0)}${eyeAt(0, N - 7)}${logoEl}</svg>`;
}
