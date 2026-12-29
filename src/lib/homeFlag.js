/* 01 ④ 창작 스튜디오 — 디지털아트페스티벌의 깃발 (2026-12-29).
   해마다 주제는 바뀌어도 축제에 걸리는 깃발은 하나다: 연도도 목록도 없어 해가 바뀌어도 고칠 것이 없다. 언제 어떻게 나타나고 로고가 찍히는지는 home.js 의 flagRun 이 정하고, 여기서는
     천 — 오른쪽을 깃대에 묶은 천 한 장이 실제로 바람을 받는다 (XPBD: 실의 길이 · 엇갈림 · 뻣뻣함을 1/480초마다 푼다. 바람은 천이 마주 보는 만큼만 민다).
     인쇄 — 로고는 32 × 34 칸 표에서, 글자는 크게 그려 둔 판에서 읽는다. 어느 해상도에서나 가장자리가 또렷하다.
     빛 — 점 사이를 3차 곡면으로 이어 주름이 각지지 않고, 새틴처럼 결을 따라 윤기가 번진다. 접힌 자락의 그늘은 점마다 빛 쪽으로 걸어가 재므로 그림자 지도의 자글거림이 없다.
     그림자 — 종이에 지는 그림자는 조명 자리를 조금씩 옮겨 여러 번 겹친 뒤 흐린다 (붙은 데는 또렷하고 뜬 데는 퍼진다).
   눈금: 깃발의 칸. 천의 좌표는 가운데가 0, x 오른쪽 · y 위 · z 객석 쪽 */
import {
  BufferAttribute, BufferGeometry, CanvasTexture, CustomBlending, DataTexture, DoubleSide, FloatType, HalfFloatType, LessDepth, LinearFilter, LinearMipmapLinearFilter,
  Mesh, NearestFilter, NoBlending, OneFactor, PlaneGeometry, RGBAFormat, RedFormat, Scene, ShaderMaterial, UnsignedByteType, Vector2, Vector3, WebGLRenderTarget
} from 'three';

/* 깃발의 너비 · 높이, 로고의 왼쪽 위 자리와 칸 크기, 화면 오른쪽 밖으로 나가는 폭, 글자의 [왼쪽, 첫 줄의 밑선, 크기, 줄 간격] */
export const FLAG = { w: 74, h: 46, x: 4, y: 2.6, k: 1.2, off: 3, text: [47, 7.2, 4.9, 5.2] };
const LINES = ['Digital', 'Arts', 'Festival'], LIGHT = [-0.463, 0.552, 0.694], TAU = Math.PI * 2;

/* 점 사이를 잇는 3차 B-스플라인 (끝에서는 그대로 뻗어 나간 것으로 친다): 자리와 두 방향의 기울기 */
const BIC = /* glsl */`
uniform sampler2D tP, tH; uniform vec2 uN; uniform float uS; uniform vec3 uO;
vec4 bic(vec2 q, out vec3 u, out vec3 v){
  vec2 i = min(floor(q), uN - 2.0), f = q - i, g = 1.0 - f, f2 = f * f, g2 = g * g;
  vec4 wx = vec4(g2.x * g.x, 3.0 * f2.x * f.x - 6.0 * f2.x + 4.0, 3.0 * g2.x * g.x - 6.0 * g2.x + 4.0, f2.x * f.x) / 6.0, wy = vec4(g2.y * g.y, 3.0 * f2.y * f.y - 6.0 * f2.y + 4.0, 3.0 * g2.y * g.y - 6.0 * g2.y + 4.0, f2.y * f.y) / 6.0;
  vec4 dx = vec4(-g2.x, 3.0 * f2.x - 4.0 * f.x, 4.0 * g.x - 3.0 * g2.x, f2.x) * 0.5, dy = vec4(-g2.y, 3.0 * f2.y - 4.0 * f.y, 4.0 * g.y - 3.0 * g2.y, f2.y) * 0.5, p = vec4(0.0), a4 = vec4(0.0), b4 = vec4(0.0);
  for (int b = 0; b < 4; b++) {
    vec4 r = vec4(0.0), d = vec4(0.0);
    for (int a = 0; a < 4; a++) {
      vec2 k = i + vec2(float(a), float(b)) - 1.0, kc = clamp(k, vec2(0.0), uN - 1.0), e = k - kc; vec4 c = texelFetch(tP, ivec2(kc), 0);
      if (e.x != 0.0) c += c - texelFetch(tP, ivec2(kc - vec2(e.x, 0.0)), 0); if (e.y != 0.0) c += c - texelFetch(tP, ivec2(kc - vec2(0.0, e.y)), 0);
      r += wx[a] * c; d += dx[a] * c;
    }
    p += wy[b] * r; a4 += wy[b] * d; b4 += dy[b] * r;
  }
  u = a4.xyz; v = b4.xyz; return p;
}`;
const CLOTH_VS = /* glsl */`
varying vec3 vW, vN, vT; varying vec2 vUv; varying float vA, vH;
${BIC}
void main(){
  vec3 u, v; vec4 p = bic(position.xy, u, v); vec3 w = p.xyz * uS + uO;
  vec2 i = min(floor(position.xy), uN - 2.0), f = position.xy - i; f = f * f * (3.0 - 2.0 * f); ivec2 a = ivec2(i);
  vH = mix(mix(texelFetch(tH, a, 0).r, texelFetch(tH, a + ivec2(1, 0), 0).r, f.x), mix(texelFetch(tH, a + ivec2(0, 1), 0).r, texelFetch(tH, a + ivec2(1, 1), 0).r, f.x), f.y);
  vW = w; vN = cross(u, v); vT = u; vA = p.w; vUv = position.xy / (uN - 1.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const CLOTH_FS = /* glsl */`
uniform sampler2D tLogo, tText; uniform vec3 uL, uBox; uniform vec2 uSize; uniform float uLit, uSay;
varying vec3 vW, vN, vT; varying vec2 vUv; varying float vA, vH;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float room(vec3 d){   /* 천에 비치는 방: 왼쪽 위의 넓은 소프트박스 · 오른쪽의 가는 띠 조명 · 옅은 둘레 */
  return 0.10 + 0.16 * smoothstep(-0.4, 0.9, d.y) + 1.9 * smoothstep(0.62, 0.97, dot(d, vec3(-0.502, 0.602, 0.622))) + 0.9 * smoothstep(0.80, 0.98, dot(d, vec3(0.930, 0.180, 0.320)));
}
void main(){
  vec3 V = normalize(cameraPosition - vW), n = normalize(vN); float bk = 0.0; if (dot(n, V) < 0.0) { n = -n; bk = 1.0; }
  vec2 at = vec2(vUv.x, 1.0 - vUv.y) * uSize;                                               /* 깃발의 칸 (왼쪽 위에서) */
  /* 로고: 칸 표를 읽되, 칸의 변에서만 화면의 한 점 너비로 이어 준다 — 아무리 키워도 번지지 않고 계단도 지지 않는다 */
  vec2 p = (at - uBox.xy) / uBox.z - 0.5, i = floor(p), f = clamp((p - i - 0.5) / max(fwidth(p), vec2(1e-4)) + 0.5, 0.0, 1.0); float ink = texture2D(tLogo, (i + f + 0.5) / vec2(34.0, 36.0)).r;
  /* 글자: 로고가 다 찍히면 왼쪽부터 드러난다 (줄마다 조금 늦게). 판의 둘레는 검정이라 밖에서도 그대로 읽는다 — if 안에서 읽으면 판의 변을 따라 실금이 생긴다 (맥) */
  vec2 t = vec2((at.x - ${(FLAG.text[0] - 1).toFixed(1)}) / 20.0, (at.y - ${(FLAG.text[1] - 5.4).toFixed(1)}) / 18.0);
  ink = max(ink, texture2D(tText, vec2(t.x, 1.0 - t.y)).r * smoothstep(0.0, 0.3, uSay - t.x * 0.7 - floor(max(t.y - 0.08, 0.0) * 3.33) * 0.14));
  ink *= 1.0 - 0.8 * bk;
  vec2 m = min(vUv, 1.0 - vUv) * uSize; float ed = min(m.x, m.y), aa = max(0.10, fwidth(ed)), hem = smoothstep(1.18, 1.18 - aa, ed) * smoothstep(1.02 - aa, 1.02, ed);   /* 가장자리 박음질 */
  vec3 tg = normalize(vT - n * dot(vT, n)), b = cross(n, tg);
  float sh = 1.0 - 0.8 * smoothstep(0.45, 1.35, vH), key = smoothstep(-0.12, 1.0, dot(n, uL)) * sh, ao = 1.0 - 0.85 * clamp(vA, 0.0, 0.8), light = key * 1.02 + (0.16 + 0.16 * (0.5 + 0.5 * n.y)) * ao;
  float sp = 0.0, ws = 0.0; for (int k = 0; k < NS; k++) { float x = float(k) / float(NS - 1) * 2.0 - 1.0, w = 1.0 - 0.6 * abs(x); sp += w * room(reflect(-V, normalize(n + b * x * 0.34 + tg * x * 0.10))); ws += w; } sp /= ws;   /* 새틴의 윤기: 한 결로 길게 번진 거울 */
  float fr = 0.05 + 0.95 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
  vec3 col = mix(vec3(0.0072, 0.0072, 0.0078), vec3(0.93, 0.93, 0.92), ink) * light + mix(0.62, 0.25, ink) * pow(sp, 1.6) * (0.052 + 0.5 * fr) * ao * (0.45 + 0.55 * sh);
  col *= (1.0 - 0.35 * hem) * uLit; col = min(col, 0.7) + 0.32 * (1.0 - exp(-max(col - 0.7, 0.0) / 0.32));   /* 밝은 데를 눌러 흰 로고에도 주름의 음영이 남게 */
  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)) + (ign(gl_FragCoord.xy) - 0.5) / 255.0 * uLit, 1.0);
}`;
/* 그림자: 천의 점을 빛을 따라 종이(uWall)로 내려놓는다. 겹친 자락은 한 번만 세도록, 겹마다 깊이를 한 단계씩 앞으로 */
const CAST_VS = /* glsl */`
uniform sampler2D tP; uniform float uS, uWall; uniform vec3 uO, uL, uJ;
void main(){ vec3 w = texelFetch(tP, ivec2(position.xy), 0).xyz * uS + uO, L = normalize(uL + vec3(uJ.xy, 0.0)); w -= L * (max(w.z - uWall, 0.0) / L.z); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); gl_Position.z = uJ.z * gl_Position.w; }`;
const QUAD_VS = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export function createFlag({ renderer, cells, tier }){
  const { w: FW, h: FH } = FLAG, d = tier > 1 ? 1.4 : 1.85, nx = Math.round(FW / d) + 1, ny = Math.round(FH / d) + 1, n = nx * ny, dx = FW / (nx - 1), dy = FH / (ny - 1), DG = Math.sqrt(dx * dx + dy * dy);
  const P = new Float32Array(n * 3), O = new Float32Array(n * 3), V = new Float32Array(n * 3), NO = new Float32Array(n * 3), A = new Float32Array(n * 3), OUT = new Float32Array(n * 4), SH = new Float32Array(n), SM = new Float32Array(n), G = new Float32Array(n);
  for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q += 3) { P[q] = i * dx - FW / 2; P[q + 1] = j * dy - FH / 2; P[q + 2] = i + 1 < nx ? 0.3 * Math.sin(i * 0.2 + j * 0.07) : 0; }

  /* ── 천 ── 오른쪽 끝 줄은 깃대에 묶여 있다 (무게 0) */
  let now = 0, flip = 0;
  function pair(a, b, wa, wb, L, al, push){
    a *= 3; b *= 3; const x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], l2 = x * x + y * y + z * z; if (push && l2 >= L * L) return;   /* push: 벌리기만 한다 (너무 접히지 않게) */
    const l = Math.sqrt(l2) + 1e-9, k = (l - L) / (l * (wa + wb + al)), ka = k * wa, kb = k * wb;
    P[a] += x * ka; P[a + 1] += y * ka; P[a + 2] += z * ka; P[b] -= x * kb; P[b + 1] -= y * kb; P[b + 2] -= z * kb;
  }
  function normals(){
    for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) {
      const a = (i > 0 ? q - 1 : q) * 3, b = (i + 1 < nx ? q + 1 : q) * 3, c = (j > 0 ? q - nx : q) * 3, e = (j + 1 < ny ? q + nx : q) * 3, o = q * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[e] - P[c], vy = P[e + 1] - P[c + 1], vz = P[e + 2] - P[c + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
      NO[o] = x * l; NO[o + 1] = y * l; NO[o + 2] = z * l;
    }
  }
  /* 바람: 깃대에서 끝으로 불며, 큰 물결 둘과 잔물결 하나가 타고 흐른다. gust 세기 · hand 커서가 일으킨 바람 [x, y, 속도 x, y, 누름] */
  function blow(t, gust, hand){
    for (let q = 0, o = 0; q < n; q++, o += 3) {
      const x = P[o], y = P[o + 1], a = (FW / 2 - x) / FW;
      A[o] = -(34 + 40 * gust); A[o + 1] = 6 + 5 * Math.sin(t * 0.8 + x * 0.05);
      A[o + 2] = 21 * gust * (0.45 + 0.75 * a) * (Math.sin(TAU * (x / 46 + t * 0.52) + y * 0.045) + 0.55 * Math.sin(TAU * (x / 28 + t * 0.85) - y * 0.07 + 2) + 0.3 * Math.sin(y * 0.16 + t * 1.7 + x * 0.05));
      G[q] = 0; if (hand) { const hx = x - hand[0], hy = y - hand[1], h2 = hx * hx + hy * hy; if (h2 < 420) { const h = Math.exp(-h2 / 80); A[o] += hand[2] * 0.4 * h; A[o + 1] += hand[3] * 0.4 * h; G[q] = (Math.sqrt(hand[2] * hand[2] + hand[3] * hand[3]) * 6 + hand[4] * 1300) * h; } }   /* 손이 스친 자리는 뒤로 밀린다 */
    }
  }
  function step(dt, gust, hand){
    if (!(dt > 0)) return; blow(now, gust, hand); now += dt;
    const ns = Math.max(1, Math.round(dt * 480)), h = dt / ns, ih = 1 / (h * h), st = 2e-6 * ih, sh = 4e-6 * ih, bd = 1.4e-4 * ih, dr = Math.exp(-0.25 * h), top = 400 * h, lx = dx * 3, ly = dy * 3;
    for (let s = 0; s < ns; s++) {
      for (let j = 0, o = 0, q = 0; j < ny; j++, o += 3, q++) for (let i = 0; i + 1 < nx; i++, o += 3, q++) {
        O[o] = P[o]; O[o + 1] = P[o + 1]; O[o + 2] = P[o + 2];
        const a = NO[o], b = NO[o + 1], c = NO[o + 2], vn = (A[o] - V[o]) * a + (A[o + 1] - V[o + 1]) * b + (A[o + 2] - V[o + 2]) * c; let f = vn * (1.2 + 0.05 * Math.abs(vn)) * h; f = f > top ? top : f < -top ? -top : f;
        P[o] += (V[o] = (V[o] + f * a + (A[o] - V[o]) * 1.4 * h) * dr) * h; P[o + 1] += (V[o + 1] = (V[o + 1] + f * b - 34 * h) * dr) * h; P[o + 2] += (V[o + 2] = (V[o + 2] + f * c - G[q] * h) * dr) * h;
      }
      flip ^= 1;
      for (let jj = 0; jj < ny; jj++) {
        const j = flip ? jj : ny - 1 - jj, r = j * nx, e = nx - 2;
        if (flip) for (let i = e; i >= 0; i--) pair(r + i, r + i + 1, 1, i === e ? 0 : 1, dx, st); else for (let i = 0; i <= e; i++) pair(r + i, r + i + 1, 1, i === e ? 0 : 1, dx, st);
        if (j + 1 < ny) { for (let i = 0; i <= e; i++) pair(r + i, r + i + nx, 1, 1, dy, st); for (let i = 0; i <= e; i++) if ((i + j + s) & 1) pair(r + i, r + i + nx + 1, 1, i === e ? 0 : 1, DG, sh); else pair(r + i + 1, r + i + nx, i === e ? 0 : 1, 1, DG, sh); }
        if (s & 1) { for (let i = 0; i + 3 < nx; i++) pair(r + i, r + i + 3, 1, i + 4 === nx ? 0 : 1, lx, bd, true); if (j + 3 < ny) for (let i = 0; i <= e; i++) pair(r + i, r + i + nx * 3, 1, 1, ly, bd, true); }
      }
      for (let j = 0, o = 0; j < ny; j++, o += 3) for (let i = 0; i + 1 < nx; i++, o += 3) { V[o] = (P[o] - O[o]) / h; V[o + 1] = (P[o + 1] - O[o + 1]) / h; V[o + 2] = (P[o + 2] - O[o + 2]) / h; }
    }
    normals();
  }
  /* 그릴 값: 점마다 자리와 패인 정도(주름 골이 어둡다), 그리고 빛이 오는 쪽의 자락이 얼마나 가리는지 */
  const lh = Math.hypot(LIGHT[0], LIGHT[1]), sx = LIGHT[0] / lh * 1.75 / dx, sy = LIGHT[1] / lh * 1.75 / dy, te = LIGHT[2] / lh * 1.75;
  function publish(){
    const R1 = 2, R2 = 6;
    for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) {
      const o = q * 3, px = P[o], py = P[o + 1], pz = P[o + 2], a = NO[o], b = NO[o + 1], c = NO[o + 2]; let s = 0, m = 0;
      for (let r = R1; r <= R2; r += R2 - R1) for (let e = 0; e < 4; e++) { const k = (e === 0 ? (i >= r ? q - r : q) : e === 1 ? (i + r < nx ? q + r : q) : e === 2 ? (j >= r ? q - nx * r : q) : j + r < ny ? q + nx * r : q) * 3, x = P[k] - px, y = P[k + 1] - py, z = P[k + 2] - pz; s += (x * a + y * b + z * c) / (Math.sqrt(x * x + y * y + z * z) + 1e-6); }
      OUT[q * 4] = px; OUT[q * 4 + 1] = py; OUT[q * 4 + 2] = pz; OUT[q * 4 + 3] = s * 0.125;
      for (let k = 1; k < 8; k++) { const u = i + sx * k, v = j + sy * k; if (u < 0 || v < 0 || u > nx - 1 || v > ny - 1) break; const e = Math.min(nx - 2, u | 0), g = Math.min(ny - 2, v | 0), fu = u - e, fv = v - g, y = (g * nx + e) * 3 + 2, z = (P[y] * (1 - fu) + P[y + 3] * fu) * (1 - fv) + (P[y + nx * 3] * (1 - fu) + P[y + nx * 3 + 3] * fu) * fv, w = (z - pz) / (k * te); if (w > m) m = w; }
      SH[q] = m;
    }
    for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) SM[q] = (SH[q] * 2 + SH[i > 0 ? q - 1 : q] + SH[i + 1 < nx ? q + 1 : q] + SH[j > 0 ? q - nx : q] + SH[j + 1 < ny ? q + nx : q]) / 6;
    tP.needsUpdate = tH.needsUpdate = true;
  }
  /* 로고의 칸이 놓일 천 위의 자리와 천이 바라보는 쪽 (칸마다 여섯: x, y, z, 법선 x, y, z) — 셰이더와 같은 3차 곡면에서 읽는다 */
  const SP = new Float32Array(cells.length * 6), WX = [0, 0, 0, 0], WY = [0, 0, 0, 0], DX = [0, 0, 0, 0], DY = [0, 0, 0, 0];
  const bsp = (f, w, e) => { const g = 1 - f; w[0] = g * g * g / 6; w[1] = (3 * f * f * f - 6 * f * f + 4) / 6; w[2] = (3 * g * g * g - 6 * g * g + 4) / 6; w[3] = f * f * f / 6; e[0] = -g * g / 2; e[1] = (3 * f * f - 4 * f) / 2; e[2] = (4 * g - 3 * g * g) / 2; e[3] = f * f / 2; };
  const cellAt = cells.map((c) => [(FLAG.x + (c.gx + 17) * FLAG.k) / dx, ny - 1 - (FLAG.y + (c.gy + 17) * FLAG.k) / dy]);
  function spots(){
    for (let q = 0; q < cellAt.length; q++) {
      const [u, v] = cellAt[q], i = Math.floor(u), j = Math.floor(v); bsp(u - i, WX, DX); bsp(v - j, WY, DY); let x = 0, y = 0, z = 0, ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0;
      for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const o = (Math.min(ny - 1, Math.max(0, j + b - 1)) * nx + Math.min(nx - 1, Math.max(0, i + a - 1))) * 3, w = WX[a] * WY[b], e = DX[a] * WY[b], g = WX[a] * DY[b], X = P[o], Y = P[o + 1], Z = P[o + 2]; x += w * X; y += w * Y; z += w * Z; ax += e * X; ay += e * Y; az += e * Z; bx += g * X; by += g * Y; bz += g * Z; }
      const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, l = 1 / (Math.sqrt(cx * cx + cy * cy + cz * cz) || 1), o = q * 6; SP[o] = x; SP[o + 1] = y; SP[o + 2] = z; SP[o + 3] = cx * l; SP[o + 4] = cy * l; SP[o + 5] = cz * l;
    }
    return SP;
  }

  /* ── 인쇄 ── */
  const mark = new Uint8Array(34 * 36), cellIx = cells.map((c) => Math.round(c.gy + 17.5) * 34 + Math.round(c.gx + 17.5));    /* 로고의 칸 표 (둘레에 빈칸 한 줄): home.js 가 찍힌 칸을 하나씩 켠다 */
  const tLogo = new DataTexture(mark, 34, 36, RedFormat, UnsignedByteType); tLogo.minFilter = tLogo.magFilter = LinearFilter; tLogo.unpackAlignment = 1; tLogo.needsUpdate = true;
  const TR = tier > 1 ? 64 : 40, tcv = document.createElement('canvas'); tcv.width = 20 * TR; tcv.height = 18 * TR;
  const tText = new CanvasTexture(tcv); tText.minFilter = LinearMipmapLinearFilter; tText.magFilter = LinearFilter; tText.anisotropy = renderer.capabilities.getMaxAnisotropy();
  function letters(){
    const c = tcv.getContext('2d'), k = FLAG.text[2]; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, tcv.width, tcv.height); c.setTransform(TR, 0, 0, TR, 0, 0);
    c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; c.font = `600 ${k}px "Pretendard", Inter, "Helvetica Neue", Arial, sans-serif`; if ('letterSpacing' in c) c.letterSpacing = -0.03 * k + 'px';
    LINES.forEach((s, i) => c.fillText(s, 1 + c.measureText(s).actualBoundingBoxLeft, 5.4 + i * FLAG.text[3])); tText.needsUpdate = true;
  }
  letters(); if (document.fonts && document.fonts.load) document.fonts.load('600 100px "Pretendard"', LINES.join('')).then(letters, () => {});

  /* ── 그리기 ── */
  const tP = new DataTexture(OUT, nx, ny, RGBAFormat, FloatType), tH = new DataTexture(SM, nx, ny, RedFormat, FloatType); for (const t of [tP, tH]) t.minFilter = t.magFilter = NearestFilter;
  const sheet = (k) => {                                                                     /* 점 사이를 k 로 나눈 판. position = 점의 번호 */
    const w = (nx - 1) * k + 1, h = (ny - 1) * k + 1, g = new Float32Array(w * h * 3), ix = new Uint32Array((w - 1) * (h - 1) * 6), geo = new BufferGeometry();
    for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 3) { g[o] = i / k; g[o + 1] = j / k; }
    for (let j = 0, o = 0; j + 1 < h; j++) for (let i = 0; i + 1 < w; i++, o += 6) { const a = j * w + i, b = a + w; ix.set([a, a + 1, b, a + 1, b + 1, b], o); }
    geo.setAttribute('position', new BufferAttribute(g, 3)); geo.setIndex(new BufferAttribute(ix, 1)); return geo;
  };
  const U = { tP: { value: tP }, tH: { value: tH }, tLogo: { value: tLogo }, tText: { value: tText }, uN: { value: new Vector2(nx, ny) }, uS: { value: 1 }, uO: { value: new Vector3() }, uL: { value: new Vector3(...LIGHT) }, uJ: { value: new Vector3() }, uWall: { value: -6 },
    uBox: { value: new Vector3(FLAG.x - FLAG.k, FLAG.y - FLAG.k, FLAG.k) }, uSize: { value: new Vector2(FW, FH) }, uLit: { value: 0 }, uSay: { value: 0 } };
  const NJ = tier > 1 ? 20 : 10, mat = new ShaderMaterial({ vertexShader: CLOTH_VS, fragmentShader: CLOTH_FS, defines: { NS: tier > 1 ? 11 : 7 }, uniforms: U, side: DoubleSide });
  const castMat = new ShaderMaterial({ vertexShader: CAST_VS, fragmentShader: `void main(){ gl_FragColor = vec4(${(1 / NJ).toFixed(5)}); }`, uniforms: U, side: DoubleSide, transparent: true, depthFunc: LessDepth, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor });
  const quadMat = { vertexShader: QUAD_VS, depthTest: false, depthWrite: false, blending: NoBlending };
  const blurMat = new ShaderMaterial({ ...quadMat, uniforms: { tC: { value: null }, uD: { value: new Vector2() } }, fragmentShader: 'uniform sampler2D tC; uniform vec2 uD; varying vec2 vUv; void main(){ float a = 0.0, w = 0.0; for (int i = -6; i <= 6; i++) { float x = float(i), g = exp(-x * x / 14.0); a += g * texture2D(tC, vUv + uD * x).r; w += g; } gl_FragColor = vec4(a / w); }' });
  const layMat = new ShaderMaterial({ ...quadMat, uniforms: { tC: { value: null }, uK: { value: 0.3 } }, fragmentShader: 'uniform sampler2D tC; uniform float uK; varying vec2 vUv; void main(){ float a = texture2D(tC, vUv).r * uK; if (a > 0.0004) a += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; gl_FragColor = vec4(0.0, 0.0, 0.0, max(a, 0.0)); }' });
  const cloth = new Mesh(sheet(tier > 1 ? 4 : 3), mat), cast = new Mesh(sheet(1), castMat), quad = new Mesh(new PlaneGeometry(2, 2), layMat); cloth.frustumCulled = cast.frustumCulled = quad.frustumCulled = false;
  const S1 = new Scene(), S2 = new Scene(), S3 = new Scene(); S1.add(cloth); S2.add(cast); S3.add(quad);
  let rt = null, dirty = true, stale = true;
  normals();

  return {
    ...FLAG, spots: SP,
    /* 그 칸을 찍는다 (0 – 1) */
    print(i, v){ v = Math.round(v * 255); if (mark[cellIx[i]] !== v) { mark[cellIx[i]] = v; dirty = true; } },
    run(dt, gust, hand){ step(dt, gust, hand); stale = true; },
    age(){ return now; },
    place(){ return spots(); },
    /* st: s 깃발의 한 칸(무대 단위) · o 깃발 가운데의 자리 · lit 조명 · say 글자가 드러난 시각 · view 화면 [너비, 높이](css px) */
    draw(st, camera){
      U.uS.value = st.s; U.uO.value.fromArray(st.o); U.uLit.value = st.lit; U.uSay.value = st.say; U.uWall.value = st.o[2] - 6 * st.s;
      if (stale) { publish(); stale = false; } if (dirty) { tLogo.needsUpdate = true; dirty = false; }
      if (st.lit > 0.02) {                                                                    /* 종이에 지는 그림자 */
        const target = renderer.getRenderTarget(), k = 1 / 4, w = Math.max(8, Math.ceil(st.view[0] * k)), h = Math.max(8, Math.ceil(st.view[1] * k)), b = Math.max(0.5, st.px * 0.1);
        if (!rt || rt[0].width !== w || rt[0].height !== h) { if (rt) rt.forEach((r) => r.dispose()); rt = [0, 1].map((i) => new WebGLRenderTarget(w, h, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: i === 0 })); }
        renderer.setRenderTarget(rt[0]); renderer.clear();
        for (let i = 0; i < NJ; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / NJ) * 0.26; U.uJ.value.set(Math.cos(a) * q, Math.sin(a) * q, 0.9 - i * 1.6 / NJ); renderer.render(S2, camera); }
        quad.material = blurMat; for (let i = 0; i < 2; i++) for (let e = 0; e < 2; e++) { blurMat.uniforms.tC.value = rt[e].texture; blurMat.uniforms.uD.value.set(e ? 0 : b / w, e ? b / h : 0); renderer.setRenderTarget(rt[1 - e]); renderer.render(S3, camera); }
        renderer.setRenderTarget(target); quad.material = layMat; layMat.uniforms.tC.value = rt[0].texture; layMat.uniforms.uK.value = 0.3 * st.lit; renderer.render(S3, camera);
      }
      renderer.render(S1, camera); renderer.clearDepth();                                     /* 날아와 앉는 로고의 칸은 늘 천 위에 그린다 */
    },
    dispose(){ [tP, tH, tLogo, tText, mat, castMat, blurMat, layMat, cloth.geometry, cast.geometry, quad.geometry].forEach((x) => x.dispose()); if (rt) rt.forEach((r) => r.dispose()); }
  };
}
