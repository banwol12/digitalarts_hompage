/* 천 한 장 (01 ④ 창작 스튜디오): 흰 화면이 사실은 한 장의 천이다.
   뒤에서 무언가 밀고 나온다 → 둥근 것, 모난 것으로 형태를 바꿔 본다 → 픽셀 로고가 되고, 공기가 빠지며 천이 바짝 달라붙어 윤곽이 또렷해진다 → 천이 떨어지고 완성된 로고가 선다 → 한동안 뒤에 천이 다시 올라와 덮고, 다음 작업이 시작된다.

   움직임은 그려 둔 것이 아니라 그때그때 계산한다 (XPBD — 한 프레임을 1/480초로 잘게 쪼개, 이웃한 점 사이의 길이를 지키게 한다). 그래서 주름과 당겨진 결이 뒤에서 미는 모양대로 저절로 생긴다.
   좌표는 칸: x 오른쪽 · y 위 · z 종이에서 관객 쪽으로 솟은 높이. 뒤에서 미는 것은 높이 지도 한 장(form)이고, 천은 그보다 낮아질 수 없다. 그리는 것(빛 · 그림자)은 homeScene.js */

export const VEIL = { DROP: 3.9, GONE: 5.3, COVER: 11.4, SINK: 13.5, LOOP: 14.6, TH: 6 };   /* 천이 떨어지는 때 · 다 사라진 때 · 다시 덮는 때 · 덮인 로고가 가라앉는 때 · 처음으로 (초) / 로고가 종이에서 솟은 높이(칸) */

const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const SUB = 1 / 480, HALF = 22, RES = 2, M = HALF * 2 * RES + 1;                          /* 높이 지도: ±22칸을 반 칸마다 */

/* 눈금: 로고가 있는 가운데는 촘촘하게, 바깥은 점점 성기게 */
function ruler(a, b, core, d0, dmax){
  const r = []; for (let v = -core; v <= core + 1e-6; v += d0) r.push(v);
  let d = d0, v = r[r.length - 1]; while (v < b) { d = Math.min(dmax, d * 1.14); v += d; r.push(v); }
  d = d0; v = r[0]; while (v > a) { d = Math.min(dmax, d * 1.14); v -= d; r.unshift(v); }
  return Float32Array.from(r);
}

export function createCloth({ cells, fine }){
  const D0 = fine ? 0.66 : 1, DMAX = fine ? 2 : 3;
  let ext = null, X, Y, nx = 0, ny = 0, n = 0, P, O, V, G, W, NO, OUT, lx, ly, up, dy, now = -1, phase = -1, flip = 0;
  const K = {}, form = new Float32Array(M * M), logo = new Float32Array(M * M), bump = { x: 0, y: 0, k: 0 };
  /* 로고 자리: 칸 안쪽 1, 바깥으로 반 칸 사이에 0 (천이 모서리를 타고 넘게) */
  for (let j = 0, o = 0; j < M; j++) for (let i = 0; i < M; i++, o++) {
    const x = i / RES - HALF, y = HALF - j / RES; let d = 9;                               /* 칸 좌표의 y 는 아래로 */
    for (const c of cells) { const ex = Math.abs(x - c.gx) - 0.5, ey = Math.abs(y - c.gy) - 0.5; if (ex < d && ey < d) d = Math.min(d, Math.hypot(Math.max(ex, 0), Math.max(ey, 0))); }
    logo[o] = 1 - ss(0.02, 0.5, d);
  }

  function fit(e, fresh){                                                                  /* e: 화면에 보이는 종이의 범위 [왼쪽, 오른쪽, 아래, 위] (칸). 모자랄 때만 새로 짠다 (fresh: 장면에 막 들어섰을 때는 너무 넓어도 새로). 새로 짰으면 true */
    if (ext && e[0] > ext[0] - 4 && e[1] < ext[1] + 4 && e[2] > ext[2] - 4 && e[3] < ext[3] + 4 && !(fresh && (e[1] - e[0]) * (e[3] - e[2]) < 0.7 * (ext[1] - ext[0]) * (ext[3] - ext[2]))) return false;
    ext = e.slice(); X = ruler(e[0] - 5, e[1] + 5, 18.6, D0, DMAX); Y = ruler(e[2] - 10, e[3] + 5, 18.6, D0, DMAX);
    nx = X.length; ny = Y.length; n = nx * ny; P = new Float32Array(n * 3); O = new Float32Array(n * 3); V = new Float32Array(n * 3); G = new Float32Array(n * 3); W = new Float32Array(n); NO = new Float32Array(n * 3); OUT = new Float32Array(n * 4);
    lx = new Float32Array(nx); ly = new Float32Array(ny); up = new Float32Array(nx); dy = new Float32Array(nx); for (let i = 0; i + 1 < nx; i++) lx[i] = X[i + 1] - X[i]; for (let j = 0; j + 1 < ny; j++) ly[j] = Y[j + 1] - Y[j];
    now = phase = -1; lay(0, 0); shade(); return true;
  }
  function lay(dy, z){ for (let j = 0, o = 0; j < ny; j++) for (let i = 0; i < nx; i++, o += 3) { P[o] = X[i]; P[o + 1] = Y[j] + dy; P[o + 2] = z; } O.set(P); G.set(P); V.fill(0); }
  function hold(edge){ for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) W[q] = edge > 0 && (j === ny - 1 || (edge > 1 && (j === 0 || i === 0 || i === nx - 1))) ? 0 : 1; }   /* 붙잡는 곳: 0 없음 · 1 위 가장자리 · 2 네 가장자리 */

  /* 뒤에서 미는 것: 공 · 돌아가는 상자 · 로고. 상자 모서리는 조금 둥글린다 (RND) — 천의 올보다 날카로우면 올이 번갈아 걸려 모서리가 톱니처럼 보인다 */
  function press(T){
    const ball = ss(0.2, 0.85, T) * (1 - ss(1.1, 1.55, T)), cube = ss(1.05, 1.75, T) * (1 - ss(2.15, 2.6, T)), lg = VEIL.TH * (T < VEIL.SINK ? ss(2.2, 3, T) : 1 - ss(VEIL.SINK, VEIL.SINK + 0.6, T));
    const a = 0.3 + T * 1.25, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(0.62), sb = Math.sin(0.62), cz = -13 + 11.5 * cube, R = 7.6, RND = 3, Rb = 12, zb = -Rb + 8.5 * ball;
    const A = [[ca, -sa * sb, -sa * cb], [0, cb, -sb], [sa, ca * sb, ca * cb]];               /* 상자의 세 축 */
    for (let j = 0, o = 0; j < M; j++) for (let i = 0; i < M; i++, o++) {
      const x = i / RES - HALF, y = j / RES - HALF; let h = lg > 0 ? logo[o] * lg : 0;
      if (ball > 0) { const r = Rb * Rb - x * x - y * y; if (r > 0) h = Math.max(h, zb + Math.sqrt(r)); }
      if (cube > 0) {
        let hi = 1e3, lo = -1e3; for (const v of A) { const d = v[0] * x + v[1] * y, z = Math.abs(v[2]) < 1e-4 ? 1e-4 : v[2], p = (R - d) / z, q = (-R - d) / z, t = Math.max(p, q), k = Math.max(0, 1 - Math.abs(hi - t) / RND); hi = Math.min(hi, t) - RND * k * k / 4; lo = Math.max(lo, Math.min(p, q)); }
        if (hi > lo) h = Math.max(h, hi + cz);
      }
      form[o] = h;
    }
  }

  function solve(ns, dt, lead){                                                            /* lead: 천이 끌려 올라가는 빠르기(up)에 맞춰 둘레의 공기도 함께 움직인다 (끄트머리가 멈춰도 몸통이 위로 솟구치지 않게) */
    const h = dt / ns, st = K.st / (h * h), sh = K.sh / (h * h), bd = K.bd / (h * h), dr = Math.exp(-K.drag * h), air = K.air * h, gy = K.g * h, gz = K.pz * h, puff = K.puff * h, mu = K.mu, n3 = n * 3, bk = bump.k * 4.2, bR = 20;
    for (let s = 0; s < ns; s++) {
      for (let q = 0, o = 0; o < n3; q++, o += 3) {
        if (W[q] === 0) { const e = 1 / (ns - s); P[o] += (G[o] - P[o]) * e; P[o + 1] += (G[o + 1] - P[o + 1]) * e; P[o + 2] += (G[o + 2] - P[o + 2]) * e; continue; }   /* 붙잡힌 점은 정해진 자리(G)로 */
        O[o] = P[o]; O[o + 1] = P[o + 1]; O[o + 2] = P[o + 2];
        const a = NO[o], b = NO[o + 1], c = NO[o + 2], w = lead ? up[q % nx] : 0, vx = V[o], vy = V[o + 1] - w, vz = V[o + 2], f = (vx * a + vy * b + vz * c) * air - puff;   /* 공기: 넓은 면으로 밀고 나갈 때만 무겁다 → 부풀고 펄럭인다 */
        P[o] += (V[o] = (vx - f * a) * dr) * h; P[o + 1] += (V[o + 1] = w + (vy - f * b + gy) * dr) * h; P[o + 2] += (V[o + 2] = (vz - f * c + gz) * dr) * h;
      }
      flip ^= 1;
      for (let jj = 0; jj < ny; jj++) {
        const j = flip ? jj : ny - 1 - jj, r = j * nx;
        let o = r * 3, ax = P[o], ay = P[o + 1], az = P[o + 2], wa = W[r];
        for (let i = 1; i < nx; i++) {                                                     /* 가로 올 */
          const b = o + 3, wb = W[r + i], w = wa + wb; let bx = P[b], by = P[b + 1], bz = P[b + 2];
          if (w > 0) { const x = bx - ax, y = by - ay, z = bz - az, l = Math.sqrt(x * x + y * y + z * z) + 1e-9, k = (l - lx[i - 1]) / (l * (w + st)), ka = k * wa, kb = k * wb; ax += x * ka; ay += y * ka; az += z * ka; bx -= x * kb; by -= y * kb; bz -= z * kb; }
          P[o] = ax; P[o + 1] = ay; P[o + 2] = az; o = b; ax = bx; ay = by; az = bz; wa = wb;
        }
        P[o] = ax; P[o + 1] = ay; P[o + 2] = az;
        if (j + 1 < ny) {
          const L = ly[j]; for (let i = 0; i < nx; i++) pair(r + i, r + i + nx, L, st);        /* 세로 올 */
          for (let i = 0; i + 1 < nx; i++) { const D = Math.sqrt(lx[i] * lx[i] + L * L); if ((i + j + s) & 1) pair(r + i, r + i + nx + 1, D, sh); else pair(r + i + 1, r + i + nx, D, sh); }   /* 빗금: 번갈아 한 방향씩 */
        }
        if (s & 1) { for (let i = 0; i + 2 < nx; i++) stiff(r + i, r + i + 2, lx[i] + lx[i + 1], bd); if (j + 2 < ny) for (let i = 0; i < nx; i++) stiff(r + i, r + i + nx * 2, ly[j] + ly[j + 1], bd); }   /* 꺾이지 않으려는 힘 */
      }
      for (let q = 0, o = 0; o < n3; q++, o += 3) {
        if (W[q] === 0) continue;
        const x = P[o], y = P[o + 1]; let m = 0;
        const u = (x + HALF) * RES, v = (y + HALF) * RES;
        if (u > 0 && v > 0 && u < M - 1 && v < M - 1) { const i = u | 0, j = v | 0, f = u - i, g = v - j, c = j * M + i; m = (form[c] * (1 - f) + form[c + 1] * f) * (1 - g) + (form[c + M] * (1 - f) + form[c + M + 1] * f) * g; }
        if (bk > 0.01) { const d = 1 - ((x - bump.x) * (x - bump.x) + (y - bump.y) * (y - bump.y)) / bR; if (d > 0) m = Math.max(m, bk * Math.sqrt(d)); }
        if (P[o + 2] < m) { O[o + 2] = P[o + 2] = m; P[o] -= (x - O[o]) * mu; P[o + 1] -= (y - O[o + 1]) * mu; }   /* 닿은 곳은 튕기지 않고 얹힌다 */
        V[o] = (P[o] - O[o]) / h; V[o + 1] = (P[o + 1] - O[o + 1]) / h; V[o + 2] = (P[o + 2] - O[o + 2]) / h;
      }
    }
  }
  function pair(a, b, L, al){
    const wa = W[a], wb = W[b], w = wa + wb; if (w === 0) return; a *= 3; b *= 3;
    const x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], l = Math.sqrt(x * x + y * y + z * z) + 1e-9, k = (l - L) / (l * (w + al)), ka = k * wa, kb = k * wb;
    P[a] += x * ka; P[a + 1] += y * ka; P[a + 2] += z * ka; P[b] -= x * kb; P[b + 1] -= y * kb; P[b + 2] -= z * kb;
  }
  function stiff(a, b, L, al){
    const wa = W[a], wb = W[b], w = wa + wb; if (w === 0) return; a *= 3; b *= 3;
    const x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], d = x * x + y * y + z * z; if (d >= L * L) return;
    const l = Math.sqrt(d) + 1e-9, k = (l - L) / (l * (w + al)), ka = k * wa, kb = k * wb;
    P[a] += x * ka; P[a + 1] += y * ka; P[a + 2] += z * ka; P[b] -= x * kb; P[b + 1] -= y * kb; P[b + 2] -= z * kb;
  }
  function normals(){
    for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) {
      const a = (i > 0 ? q - 1 : q) * 3, b = (i + 1 < nx ? q + 1 : q) * 3, c = (j > 0 ? q - nx : q) * 3, d = (j + 1 < ny ? q + nx : q) * 3, o = q * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[c], vy = P[d + 1] - P[c + 1], vz = P[d + 2] - P[c + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
      NO[o] = x * l; NO[o + 1] = y * l; NO[o + 2] = z * l;
    }
  }
  /* 우묵한 곳의 그늘: 가까운 이웃과 몇 칸 떨어진 이웃이 이 자리보다 얼마나 앞에 나와 있는지 */
  function shade(){
    normals();
    for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) {
      const o = q * 3, px = P[o], py = P[o + 1], pz = P[o + 2], a = NO[o], b = NO[o + 1], c = NO[o + 2]; let s = 0;
      for (let r = 1; r < 5; r += 3) for (let e = 0; e < 4; e++) {
        const m = (e === 0 ? (i >= r ? q - r : q) : e === 1 ? (i + r < nx ? q + r : q) : e === 2 ? (j >= r ? q - nx * r : q) : j + r < ny ? q + nx * r : q) * 3, x = P[m] - px, y = P[m + 1] - py, z = P[m + 2] - pz;
        s += (x * a + y * b + z * c) / (Math.sqrt(x * x + y * y + z * z) + 1e-6);
      }
      const w = q * 4; OUT[w] = px; OUT[w + 1] = py; OUT[w + 2] = pz; OUT[w + 3] = Math.max(0, Math.min(1, s * 0.22));
    }
  }

  /* T 초의 천: 무엇을 붙잡고, 무엇이 미는지 */
  function drive(T, dt){
    let lead = false; const D = VEIL.DROP, C = VEIL.COVER, p = T < D ? 0 : T < VEIL.GONE ? 1 : T < C ? 2 : 3;
    if (p !== phase) { if (p === 0) { lay(0, 0); hold(2); } if (p === 1) hold(0); if (p === 3) { lay(Y[0] - Y[ny - 1] - 2, VEIL.TH + 3); hold(1); } phase = p; normals(); }
    if (p === 2) return;
    Object.assign(K, { st: 1e-5, sh: 1e-5, bd: 2e-5, drag: 0.6, air: 6, mu: 0.25, g: 0, puff: 0, pz: 0 });
    press(T);
    if (p === 0) K.pz = -(20 + 380 * (ss(0.3, 0.7, T) * (1 - ss(1.02, 1.2, T)) + ss(1.4, 1.75, T) * (1 - ss(2.12, 2.35, T))) + 2600 * ss(2.62, 3.25, T)) * (1 - ss(D - 0.1, D, T));   /* 모양을 알아볼 만큼 천이 감싸고, 다음 모양으로 바뀌는 사이에는 느슨해진다. 마지막에는 공기가 다 빠지며 바짝 달라붙는다 */
    else if (p === 1) Object.assign(K, { mu: 0.02, air: 3, drag: 0.3, g: -170, puff: 260 * (1 - ss(0.1, 0.5, T - D)) });   /* 훅 부풀었다가 떨어진다 */
    else {                                                                                   /* 아래에서 위로 끌어 올려 덮는다 → 네 가장자리를 제자리에 → 로고가 가라앉고 다시 빈 종이 */
      const u = T - C, H = Y[ny - 1] - Y[0] + 2, r = (ny - 1) * nx, e = ss(1.55, 1.95, u);
      if (u > 1.55 && W[0] > 0) { hold(2); G.set(P); }
      for (let i = 0; i < nx; i++) {
        const o = (r + i) * 3, k = ss(0, 1.3, u - 0.3 * (1 - (X[i] - X[0]) / (X[nx - 1] - X[0]))), y = Y[ny - 1] - H * (1 - k);
        dy[i] = y - Y[ny - 1]; up[i] = (y - G[o + 1]) / dt; G[o] = X[i]; G[o + 1] = y; G[o + 2] = (VEIL.TH + 3 + 1.6 * Math.sin(X[i] * 0.3 + u * 6)) * (1 - ss(1.1, 1.65, u));
      }
      if (e > 0) for (let q = 0; q < n; q++) if (W[q] === 0) { const o = q * 3, i = q % nx, j = (q - i) / nx; G[o] += (X[i] - G[o]) * e; G[o + 1] += (Y[j] - G[o + 1]) * e; G[o + 2] *= 1 - e; }
      lead = u < 1.7; K.g = -110 * (1 - ss(1.35, 1.75, u)); K.air = 3; K.mu = 0.1; K.pz = -(700 * ss(1.25, 1.85, u)); K.drag = 7;
      const f = 1 - Math.exp(-dt * 16 * ss(0.8, 1.3, u) * (1 - ss(1.6, 1.9, u))); if (f > 1e-4) for (let q = 0; q < n; q++) if (W[q] > 0) { const o = q * 3, i = q % nx; P[o] += (X[i] - P[o]) * f; P[o + 1] += (Y[(q - i) / nx] + dy[i] - P[o + 1]) * f; V[o] *= 1 - f; V[o + 1] += (up[i] - V[o + 1]) * f; }   /* 벽에 붙기 직전에 주름을 펴서 당긴다 — 접힌 채 눌리면 잔주름이 자글자글하게 남는다 */
      if (T > VEIL.SINK + 0.6) { const c = 1 - Math.exp(-dt * 8); for (let q = 0; q < n; q++) { const o = q * 3, i = q % nx; P[o] += (X[i] - P[o]) * c; P[o + 1] += (Y[(q - i) / nx] - P[o + 1]) * c; P[o + 2] *= 1 - c; } }   /* 남은 주름을 다린다 */
    }
    solve(Math.max(2, Math.min(10, Math.round(dt / SUB))), dt, lead); normals();
  }

  return {
    get grid(){ return { nx, ny, n, data: OUT }; }, fit,
    hug(T){ return T < VEIL.DROP + 0.1 ? ss(2.75, 3.35, T) * (1 - ss(VEIL.DROP - 0.02, VEIL.DROP + 0.1, T)) : T > VEIL.COVER ? ss(VEIL.COVER + 1.5, VEIL.COVER + 2, T) * (1 - ss(VEIL.SINK - 0.1, VEIL.SINK + 0.2, T)) : 0; },
    /* 로고의 모양을 고운 그림 한 장으로 (칸마다 r × r 점, 둘레 네 칸 여유) */
    mark(r){
      const w = 40 * r, h = 42 * r, a = new Uint8Array(w * h), b = new Uint8Array(w * h);
      for (const c of cells) { const x0 = Math.round((c.gx + 19.5) * r), y0 = Math.round((20.5 - c.gy) * r); for (let y = 0; y < r; y++) a.fill(255, (y0 + y) * w + x0, (y0 + y) * w + x0 + r); }
      for (let y = 1; y + 1 < h; y++) for (let x = 1; x + 1 < w; x++) { const o = y * w + x; b[o] = (a[o] * 4 + (a[o - 1] + a[o + 1] + a[o - w] + a[o + w]) * 2 + a[o - w - 1] + a[o - w + 1] + a[o + w - 1] + a[o + w + 1]) / 16; }
      return { data: b, w, h };
    },
    tone(T){ return 1 - 0.045 * (T < VEIL.COVER ? ss(0.1, 0.8, T) : 1 - ss(VEIL.SINK + 0.5, VEIL.LOOP - 0.1, T)); },
    /* T: 이야기의 시각. 뒤로 가거나 크게 건너뛰면 그 대목의 처음부터 따라잡는다 (검수 화면은 그 시각까지 미리 돌린다). 그릴 것이 있으면 true */
    run(T, dt, cur, catchUp){
      if (T < now - 1e-6 || now < 0) { phase = -1; now = T >= VEIL.COVER ? VEIL.COVER : 0; } if (!catchUp && T - now > 0.5) now = T;
      /* 커서: 천 밑에 넣은 손처럼 따라다니며 천을 들어 올린다. 멈추면 빠진다 */
      if (cur) { const e = bump.k < 0.02 ? 1 : 1 - Math.exp(-dt * 14); bump.x += (cur.x - bump.x) * e; bump.y += (cur.y - bump.y) * e; }
      bump.k += ((cur && (T < VEIL.DROP - 0.3 || T > VEIL.SINK) ? cur.k : 0) - bump.k) * (catchUp ? 1 : 1 - Math.exp(-dt * 7));
      const on = T < VEIL.GONE || T >= VEIL.COVER; if (!on) { now = T; phase = 2; return false; }
      while (T - now > 1e-5) { const d = catchUp ? Math.min(1 / 60, T - now) : T - now; now += d; drive(now, d); }
      if (phase < 0) drive(now = Math.max(now, 1e-4), 1e-4);
      shade(); return true;
    }
  };
}
