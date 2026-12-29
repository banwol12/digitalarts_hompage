/* 창작 스튜디오 (01 ④, 12-29) — 디지털아트페스티벌(DIAF). 로고가 걸린 전시장의 흰 벽이 해마다 그해의 주제가 된다.
   벽의 색은 화면의 바탕과 똑같아서, 벽이 움직이면 화면이 움직이는 것으로 보인다. 튀어나오거나 돌아선 만큼만 그늘이 진다.
     제목              픽셀이 DIAF 네 글자로 선다
     2022 ENTER        벽에서 엔터 키가 솟고, 눌리는 순간 ↵ 가 로고로 바뀐다
     2023 MULTI-PAIRING 벽이 퍼즐 조각으로 갈라졌다가 짝을 찾아 다시 하나로 맞물린다
     2024 門           벽이 두 짝의 문으로 열리고, 검은 전시장 안에 로고가 빛난다
     2025 Re:Spire     벽이 갈비뼈처럼 갈라져 부풀고 가라앉는다 — 숨 한 번
     2026 Tipping Point 벽이 뒤로 기울다 넘어가고, 로고만 공중에 남는다
   이 파일은 모양(윤곽을 밀어낸 판들)과 움직임(해마다의 시간표)을 맡는다. 그리는 순서와 그림자 지도는 homeScene.js, 언제 어느 해인지는 home.js.
   좌표: 벽이 z = 0, 객석 쪽이 +z, y 위로, 단위는 로고 칸. 로고의 칸 경계는 모두 정수 위에 있어 조각의 윤곽도 칸을 가르지 않는다. */
import { BackSide, BoxGeometry, BufferAttribute, BufferGeometry, DataTexture, DoubleSide, LinearFilter, Matrix4, Mesh, RedFormat, ShaderMaterial, ShapeUtils, UnsignedByteType, Vector2, Vector4 } from 'three';

export const TH = 4;                                                           /* 벽에 선 로고의 두께 (칸) */
export const LEN = [2.8, 4.7, 4.7, 5.0, 4.9, 5.3], LOOP = LEN.reduce((a, b) => a + b), BACK = 0.4, STILL = [2, 1.5, 1.3, 2.6, 2.2, 3.1];   /* 제목 · 2022 … 2026: 하나가 걸리는 시간(초) · 끊고 넘어갈 때 벽이 평평해지는 시간 · 멈춘 한 장면으로 보여 줄 때의 시각 */

const PRESS = 1.86, WAVE = 0.5, DOWN = 0.26, UP = 0.42, SWAP = WAVE + DOWN + UP + 0.06;                                    /* 엔터가 눌리는 때 · 그림이 바뀔 때: 물결이 벽을 훑는 시간, 칸이 들어가고 나오는 시간, 다 바뀌는 데 걸리는 시간 */

const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), lin = (a, b, x) => clamp((x - a) / (b - a));
const ss = (a, b, x) => { x = lin(a, b, x); return x * x * (3 - 2 * x); }, io = (a, b, x) => { x = lin(a, b, x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2; };
const out = (a, b, x) => 1 - Math.pow(1 - lin(a, b, x), 3), mix = (a, b, k) => a + (b - a) * k;

/* 모서리를 둥글린 직각 다각형 (점은 반시계 방향). 점마다 [x, y, 바깥 방향 x, y] */
function outline(pts, r, seg = 6){
  const o = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], ux = Math.sign(b[0] - a[0]), uy = Math.sign(b[1] - a[1]), vx = Math.sign(c[0] - b[0]), vy = Math.sign(c[1] - b[1]);
    const vex = ux * vy - uy * vx > 0 ? 1 : -1, R = b[2] || r, cx = b[0] - ux * R + vx * R, cy = b[1] - uy * R + vy * R, t0 = Math.atan2(-ux, uy);
    for (let k = 0; k <= seg; k++) { const t = t0 + vex * k / seg * Math.PI / 2, nx = Math.cos(t), ny = Math.sin(t); o.push([cx + vex * R * nx, cy + vex * R * ny, nx, ny]); }
  }
  return o;
}
/* 긴 변을 잘게 나눈 띠 (갈비뼈: 가로로 휜다). 아래 변의 i 번째와 위 변의 거꾸로 i 번째가 마주 본다 */
function strip(x0, x1, y0, y1, r, step){
  const s = outline([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, 4), bot = [], n = Math.round((x1 - x0 - 2 * r) / step);
  for (let i = 1; i < n; i++) bot.push([x0 + r + (x1 - x0 - 2 * r) * i / n, y0, 0, -1]);
  const h = 5, low = s.slice(0, h).concat(bot, s.slice(h, 2 * h)), top = s.slice(2 * h, 3 * h).concat(bot.slice().reverse().map((p) => [p[0], y1, 0, 1]), s.slice(3 * h));
  return low.concat(top);
}
/* 윤곽을 밀어내 판을 만든다: 앞면 + 둥근 모서리 + 옆면 + 뒷면. 두께와 둥글기는 그릴 때 정한다 (uDim) */
function slab(c, isStrip){
  const NB = 5, n = c.length, C = [], R = [], ix = [], ring = (a, b) => { for (const p of c) { C.push(p[0], p[1], p[2], p[3]); R.push(a, b); } };
  for (let k = 0; k <= NB; k++) ring(k / NB * Math.PI / 2, 0); ring(0, 1); ring(0, 2);
  const cap = []; if (isStrip) for (let i = 0; i + 1 < n / 2; i++) cap.push([i, i + 1, n - 1 - i], [i + 1, n - 2 - i, n - 1 - i]); else for (const f of ShapeUtils.triangulateShape(c.map((p) => new Vector2(p[0], p[1])), [])) cap.push(f);
  for (const f of cap) { ix.push(f[0], f[1], f[2]); const b = (NB + 2) * n; ix.push(b + f[0], b + f[2], b + f[1]); }
  for (let k = 0; k <= NB; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(C.length / 4 * 3), 3)); g.setAttribute('aC', new BufferAttribute(new Float32Array(C), 4)); g.setAttribute('aR', new BufferAttribute(new Float32Array(R), 2)); g.setIndex(ix); return g;
}

/* ── 모양 ── */
const KEY = [[-20, -23], [20, -23], [20, 23], [-27, 23], [-27, 1], [-20, 1]];                                         /* ㄱ 자로 꺾인 엔터 키 */
const A = 22;                                                                                                        /* 퍼즐 조각 한 변: 큰 조각 넷 */
const TONGUE = [[-3, 0], [-3, 1], [-4, 1], [-4, 6], [-3, 6], [-3, 7], [3, 7], [3, 6], [4, 6], [4, 1], [3, 1], [3, 0]];   /* 픽셀로 깎은 퍼즐의 혀 (변의 가운데 기준) */
function pieceOf(cx, cy, e){                                                    /* e: 아래 · 오른쪽 · 위 · 왼쪽 변에서 혀가 밖으로(1) 안으로(-1) 없음(0) */
  const p = [], h = A / 2, D = [[1, 0, 0, -1], [0, 1, 1, 0], [-1, 0, 0, 1], [0, -1, -1, 0]];
  D.forEach(([tx, ty, nx, ny], k) => { p.push([cx + (nx - tx) * h, cy + (ny - ty) * h]); if (e[k]) for (const [u, v] of TONGUE) p.push([cx + nx * h + tx * u + nx * v * e[k], cy + ny * h + ty * u + ny * v * e[k]]); });
  return p;
}
const inside = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
const DOOR = [-23, -25, 23, 25], HALL = { z: -30, k: 1.14, y: -4.6 }, PANEL = [-22, -24, 22, 24], RIB = 3, RIB0 = -26, RIBN = 17, RIBX = 29;

/* 픽셀로 그린 두 그림: DIAF 네 글자(높이 16, 굵기 4) · 엔터 키의 ↵. 그리는 규칙 (가로 c, 위에서부터 r) → 칸 가운데의 자리 */
const bar = (c) => c >= 0 && c < 4, LETTER = [
  [12, (c, r) => { const e = Math.min(r, 15 - r); return bar(c) || (e < 4 && c < 10 + Math.min(e, 2)) || (e > 3 && c > 7); }],
  [4, () => true],
  [12, (c, r) => (r < 4 ? Math.min(c, 11 - c) >= 2 - Math.min(r, 2) : bar(c) || c > 7 || (r > 7 && r < 12))],
  [10, (c, r) => bar(c) || r < 4 || (r > 6 && r < 11 && c < 9)]];
const DIAF = (() => { const o = []; let x = -23; for (const [w, f] of LETTER) { for (let r = 0; r < 16; r++) for (let c = 0; c < w; c++) if (f(c, r)) o.push([x + c + 0.5, 7.5 - r]); x += w + 3; } return o; })();
const RET = (() => { const o = []; for (let r = 0; r < 25; r++) for (let c = 0; c < 30; c++) if ((c < 12 && Math.abs(r - 13) <= c) || (c >= 12 && Math.abs(r - 13) <= 3) || (c >= 23 && r < 13)) o.push([c - 14.5, 12.5 - r]); return o; })();
/* 칸과 자리를 짝짓기: 두 무리를 같은 방향으로 거듭 반씩 갈라 나가면 가까운 것끼리 이어진다. 자리가 모자라면 한 자리에 두 칸이 겹친다 (하나는 벽 속에 숨는다) */
function pair(cells, spots){
  const to = new Array(cells.length), full = cells.map((c, i) => spots[Math.floor(i * spots.length / cells.length)]);
  (function cut(a, b){
    if (a.length === 1) { to[a[0]] = b[0]; return; }
    const ex = (f, l) => { let p = 1e9, q = -1e9; for (const i of l) { const v = f(i); if (v < p) p = v; if (v > q) q = v; } return q - p; }, k = ex((s) => s[0], b) >= ex((s) => s[1], b) ? 0 : 1, m = a.length >> 1;
    a.sort((i, j) => cells[i][k] - cells[j][k] || cells[i][1 - k] - cells[j][1 - k]); b.sort((p, q) => p[k] - q[k] || p[1 - k] - q[1 - k]); cut(a.slice(0, m), b.slice(0, m)); cut(a.slice(m), b.slice(m));
  })(cells.map((c, i) => i), full);
  return to;
}

const RIBK = Math.PI / 58;                                                      /* 갈비뼈가 잦아드는 폭 (양 끝이 0) */
export const FEST_VS = /* glsl */`
#define RIBK ${RIBK.toFixed(6)}
uniform mat4 uModel, uPart;
uniform float uScale, uWallZ;
uniform vec4 uDim;      /* 앞면의 자리 · 뒷면의 자리 · 모서리의 둥글기 · 뒤로 갈수록 넓어지는 정도 */
uniform vec4 uBend;     /* 갈비뼈: 부푼 높이 · 올라간 거리 · 기운 각 · 가운데 높이(y). 양 끝으로 갈수록 잦아들어 벽과 이어진다 */
uniform float uDish;    /* 자판의 우묵한 윗면 */
uniform vec4 uHole, uRoom;
attribute vec4 aC;      /* 윤곽의 점 · 바깥 방향 */
attribute vec2 aR;      /* 모서리의 각 (0 앞면 ~ 90° 옆면) · 0 앞 1 뒤 2 뒷면 */
centroid varying vec3 vW, vN, vP;
void main(){
  vec3 p, n;
#if defined(FRAME)
  /* 벽: 가운데에 네모난 구멍(uHole)이 뚫린 넓은 판 + 구멍의 안쪽 두께. aC.xy 구멍의 어느 모서리인지, aR.x 바깥 끝, aR.y 두께 */
  p = vec3(mix(vec2(mix(uHole.x, uHole.z, aC.x), mix(uHole.y, uHole.w, aC.y)), (aC.xy - 0.5) * 500.0, aR.x), -2.4 * aR.y); n = vec3(aC.zw, aC.z == 0.0 && aC.w == 0.0 ? 1.0 : 0.0);
#elif defined(ROOM)
  p = vec3(mix(uRoom.x, uRoom.z, position.x + 0.5), mix(uRoom.y, uRoom.w, position.y + 0.5), -0.3 + uDim.y * (0.5 - position.z)); n = normal;
#else
  float s = sin(aR.x), c = cos(aR.x), q = cos(aC.x * RIBK), r = uDim.z; q *= q; if (uBend.x != 0.0) r *= sqrt(q);
  p = vec3(aC.xy - aC.zw * r * (1.0 - s), uDim.x - r * (1.0 - c)); n = normalize(vec3(aC.zw, uDim.w)) * s + vec3(0.0, 0.0, c);
  if (aR.y > 0.5) { p = vec3(aC.xy + aC.zw * uDim.w * max(uDim.x - r - uDim.y, 0.0), uDim.y); n = aR.y > 1.5 ? vec3(0.0, 0.0, -1.0) : vec3(aC.zw, uDim.w); }
  if (uBend.x != 0.0) {
    float a = uBend.z * q, y = p.y - uBend.w; mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a)); p.yz = R * vec2(y, p.z) + vec2(uBend.w + uBend.y * q, uBend.x * q); n.yz = R * n.yz; n.x += (uBend.x + uBend.z * y) * RIBK * sin(2.0 * aC.x * RIBK) * n.z;
  }
  if (aR.y < 0.5) n.x -= uDish * aC.x * (1.0 - s);
  p = (uPart * vec4(p, 1.0)).xyz; n = mat3(uPart) * n;
#endif
  vP = p; vec4 w = uModel * vec4((p + vec3(0.0, 0.0, uWallZ)) * uScale, 1.0);
  vW = w.xyz; vN = mat3(uModel) * n;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const festFS = (LIGHT) => /* glsl */`
uniform mat4 uModel;
uniform mat3 uMI;
uniform float uK, uShA, uWallZ;
uniform vec4 uHole, uRoom, uHall;      /* uHall: 어두운 정도(1 = 불 꺼진 전시장) · 안에 켜진 로고의 세기 · 그 자리(z) · 그늘 */
uniform vec2 uIn;                      /* 안에 켜진 로고의 크기 · 높이 */
uniform vec2 uSeam;                    /* 문의 실금: 짙기 · 가운데 금이 있는지 */
uniform sampler2D tMark;               /* 로고의 모양 (칸 하나 = 점 하나) */
centroid varying vec3 vW, vN, vP;
${LIGHT}
void main(){
#ifndef FRAME
  if (vP.z < -0.05) {                                                                      /* 벽보다 안쪽인 것은 뚫린 구멍으로만 보인다. 깊이 비교에만 맡기면, 모로 선 면은 깊이가 정확하지 않아 벽을 뚫고 점선으로 샌다 */
    vec3 o = uMI * cameraPosition / uScale - vec3(0.0, 0.0, uWallZ); vec2 q = mix(vP.xy, o.xy, vP.z / (vP.z - o.z));
    if (q.x < uHole.x || q.y < uHole.y || q.x > uHole.z || q.y > uHole.w) discard;
  }
#endif
#ifdef ROOM
  vec3 n = -normalize(vN);                                                                 /* 방은 안쪽 면을 본다 */
#else
  vec3 n = normalize(vN);                                                                  /* 면마다 방향을 적어 두었다 (gl_FrontFacing 으로 뒤집으면 바늘처럼 가는 삼각형에서 점선이 샌다) */
#endif
  vec3 up = normalize(mat3(uModel) * vec3(0.0, 0.0, 1.0)), l = uMI * uL;
  vec3 pos = vW; float z = vP.z;
#ifndef ROOM
  float dz = fwidth(vP.z), fl = 1.0 - smoothstep(0.02, 0.14, abs(vP.z - 0.03) - dz);       /* 벽과 높이가 같은 자리는(점 하나 폭까지) 벽처럼, 점 하나보다 가늘게 보이는 옆면은 윗면처럼: 조각의 테두리가 점선으로 새지 않는다 */
  n = normalize(mix(n, up, max(fl, smoothstep(2.0, 5.0, dz)))); pos += up * fl * (0.03 - z) * uScale; z = mix(z, 0.03, fl);
  pos += normalize(uL - up * dot(up, uL)) * (0.16 + min(0.6 * (fwidth(vP.x) + fwidth(vP.y)), 0.2)) * uScale * step(0.7, dot(n, up));   /* 그림자는 아주 조금 빛 쪽으로 옮겨 잰다: 벽에 선 것과 맞닿은 점은 가운데가 그 밑에 깔리거나 그림자 지도의 한 칸에 걸려, 그대로 재면 빛 받는 변에도 먹선이 점점이 낀다 */
#endif
  vec3 m = uMI * n;
  float f = (dot(up, uL) + 0.06) / 1.06, d = max((dot(n, uL) + 0.06) / 1.06, 0.0), sh = pcss(pos + n * 0.22 * uScale, 0.05 * uScale), ao = 1.0;
  if (z < -0.1) {                                                                           /* 벽 안쪽: 빛은 뚫린 구멍으로만 든다 — 깊을수록 가장자리가 번진다 */
    vec2 q = vP.xy - l.xy * vP.z / l.z; float w = 0.25 - vP.z * 0.09;
    sh *= smoothstep(-w, w, q.x - uHole.x) * smoothstep(-w, w, uHole.z - q.x) * smoothstep(-w, w, q.y - uHole.y) * smoothstep(-w, w, uHole.w - q.y);
    ao = mix(1.0, uHall.w, smoothstep(0.0, 6.0, -vP.z));
  }
#ifdef ROOM
  vec3 e = vec3(min(vP.x - uRoom.x, uRoom.z - vP.x), min(vP.y - uRoom.y, uRoom.w - vP.y), 0.0);
  ao *= (0.62 + 0.38 * (1.0 - exp(-max(e.x, 0.0) / 7.0)) + 0.38 * step(0.5, abs(m.x))) * (0.62 + 0.38 * (1.0 - exp(-max(e.y, 0.0) / 7.0)) + 0.38 * step(0.5, abs(m.y)));
#endif
  float a = pow(1.0 - uShA, 2.2), amb = a * f / (1.0 - a);                                /* 벽에 진 그림자 = 다른 화면의 종이에 진 그림자와 같은 짙기 */
  float k = min((amb * (0.55 + 0.45 * abs(dot(n, up))) * ao + d * sh) / (amb + f), 1.03), alb = 1.0, refl = 0.0;
  if (uHall.x > 0.002 && z < -0.1) {                                                        /* 불 꺼진 전시장: 벽과 바닥은 검고, 안에 켜진 로고의 빛이 번진다 */
    float g = 0.0; for (int i = 0; i < 9; i++) { vec3 v = vec3(vec2(float(i % 3) - 1.0, float(i / 3) - 1.0) * vec2(11.0, 12.0) + vec2(0.0, uIn.y), uHall.z) - vP; g += max(dot(normalize(v), m), 0.0) / (dot(v, v) + 30.0); }
#ifdef ROOM
    alb = mix(1.0, 0.03, uHall.x);
    if (m.y > 0.5) {                                                                        /* 바닥에 비친 상: 바닥에서 튕긴 시선이 로고에 닿는 자리를 읽는다. 멀수록 흐리다 */
      vec3 o = uMI * cameraPosition / uScale - vec3(0.0, 0.0, uWallZ), v = normalize(vP - o); v.y = -v.y; float t = (uHall.z - vP.z) / v.z, b = 0.0; vec2 h = ((vP + v * t).xy - vec2(0.0, uIn.y)) / uIn.x;
      for (int i = 0; i < 9; i++) b += texture2D(tMark, (h + (vec2(float(i % 3), float(i / 3)) - 1.0) * (0.25 + 0.05 * t)) / vec2(40.0, 42.0) + 0.5).r;
      refl = b / 9.0 * 0.42 * uHall.x * uHall.y;
    }
#endif
    k += uHall.y * g * GLOWK;
  }
#ifndef ROOM
  if (uSeam.x > 0.002) {                                                                    /* 열리기 전에 벽에 그어지는 실금. 모양이 아니라 거리로 그려 늘 한 점 굵기로 이어진다 */
    vec2 q = max(uHole.xy - vP.xy, vP.xy - uHole.zw); float e = abs(q.x > 0.0 && q.y > 0.0 ? length(q) : max(q.x, q.y)), px = fwidth(vP.x) + fwidth(vP.y);
    if (uSeam.y > 0.5 && max(q.x, q.y) < 0.0) e = min(e, abs(vP.x)); k *= 1.0 - uSeam.x * (1.0 - smoothstep(0.03, 0.03 + 0.8 * px, e)) * (1.0 - smoothstep(0.1, 0.4, abs(vP.z)));
  }
#endif
  vec3 c = vec3(0.9686, 0.9686, 0.9608) * pow(k * alb + refl, 1.0 / 2.2);
  gl_FragColor = vec4(c + (ign(gl_FragCoord.xy + 17.0) - 0.5) / 255.0, 1.0) * uK;
}`;

/* cells: 로고의 칸 · common/wallZ: homeScene.js 와 나눠 쓰는 값 · LIGHT: 빛과 그림자 셰이더 · SQ: 그림자 샘플 수 */
export function createFest({ cells, common, wallZ, LIGHT, SQ }){
  const L = cells.map((c) => [c.gx, -c.gy]), N = L.length, set = [], casts = [], U = { ...common, uWallZ: wallZ, uShA: { value: 0.23 }, uK: { value: 1 }, uHole: { value: new Vector4() }, uRoom: { value: new Vector4() }, uHall: { value: new Vector4() }, uIn: { value: new Vector2(HALL.k, HALL.y) }, uSeam: { value: new Vector2() }, tMark: { value: null } }, FS = festFS(LIGHT);
  { const d = new Uint8Array(40 * 42), t = new DataTexture(d, 40, 42, RedFormat, UnsignedByteType); for (const p of L) d[Math.floor(p[1] + 21) * 40 + Math.floor(p[0] + 20)] = 255; t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; U.tMark.value = t; }
  const mat = (defs, side) => new ShaderMaterial({ vertexShader: FEST_VS, fragmentShader: FS, defines: { NB: SQ[2], NP: SQ[3], GLOWK: '40.0', ...defs }, side, transparent: true, premultipliedAlpha: true, uniforms: { ...U, uPart: { value: new Matrix4() }, uDim: { value: new Vector4() }, uBend: { value: new Vector4() }, uDish: { value: 0 } } });
  const add = (g, m) => { const o = new Mesh(g, m); o.frustumCulled = false; o.visible = false; set.push(o); return o; };
  /* 벽과 방 */
  const fg = new BufferGeometry(), fC = [], fR = [], fx = [], q = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const o of [0, 1]) for (const p of q) { fC.push(p[0], p[1], 0, 0); fR.push(o, 0); } for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; fx.push(4 + i, 4 + j, i, i, 4 + j, j); }
  q.forEach((p, i) => { const r = q[(i + 1) % 4], b = 8 + i * 4, nx = [0, -1, 0, 1][i], ny = [1, 0, -1, 0][i]; for (const [c, z] of [[p, 0], [r, 0], [r, 1], [p, 1]]) { fC.push(c[0], c[1], nx, ny); fR.push(0, z); } fx.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  fg.setAttribute('position', new BufferAttribute(new Float32Array(fC.length / 4 * 3), 3)); fg.setAttribute('aC', new BufferAttribute(new Float32Array(fC), 4)); fg.setAttribute('aR', new BufferAttribute(new Float32Array(fR), 2)); fg.setIndex(fx);
  const wall = add(fg, mat({ FRAME: 1 }, DoubleSide)), room = add(new BoxGeometry(1, 1, 1), mat({ ROOM: 1 }, BackSide));
  /* 해마다의 조각: [윤곽이 만든 판, 지금 자세] */
  const depth = (m) => new ShaderMaterial({ vertexShader: FEST_VS, fragmentShader: 'void main(){ gl_FragColor = vec4(1.0); }', colorWrite: false, side: DoubleSide, uniforms: m.uniforms });
  const part = (c, st) => { const g = slab(c, st), m = add(g, mat({}, DoubleSide)), s = new Mesh(g, depth(m.material)); s.frustumCulled = false; s.visible = false; casts.push(s); return { m, s, on: false, top: 0.03, bot: -2, bev: 0, wide: 0, bend: 0, up: 0, tip: 0, dish: 0, px: 0, py: 0, pz: 0, x: 0, y: 0, z: 0, rx: 0, ry: 0 }; };
  const key = part(outline(KEY, 2.6, 8)), pieces = [], doors = [0, 1].map((k) => part(outline(k ? [[0, DOOR[1]], [DOOR[2], DOOR[1]], [DOOR[2], DOOR[3]], [0, DOOR[3]]] : [[DOOR[0], DOOR[1]], [0, DOOR[1]], [0, DOOR[3]], [DOOR[0], DOOR[3]]], 0.3, 3)));
  const shape = [[-1, 1, 1, -1], [-1, -1, -1, -1], [-1, -1, -1, 1], [1, -1, -1, 1]].map((e, j) => pieceOf((j % 2 - 0.5) * A, ((j >> 1) - 0.5) * A, e)); for (const c of shape) pieces.push(part(outline(c, 0.42, 3)));   /* 아래 왼쪽 · 아래 오른쪽 · 위 왼쪽 · 위 오른쪽. 바깥 변에도 홈과 혀를 내어 로고 밖에서도 퍼즐로 읽힌다 */
  const ribs = []; for (let j = 0; j < RIBN; j++) ribs.push(part(strip(-RIBX, RIBX, RIB0 + j * RIB, RIB0 + (j + 1) * RIB, 0.7, 1.25), true));
  const panel = part(outline([[PANEL[0], PANEL[1]], [PANEL[2], PANEL[1]], [PANEL[2], PANEL[3]], [PANEL[0], PANEL[3]]], 0.3, 3)), all = [key, ...pieces, ...doors, ...ribs, panel];
  /* 칸이 그리는 그림 셋(0 로고 · 1 DIAF · 2 ↵): 칸마다의 자리 · 벽 속에 숨을 칸인지 · 해마다 어느 조각 위에 놓이는지 */
  const air = {}, SPOT = [L, pair(L, DIAF), pair(L, RET)], SPARE = SPOT.map((G) => { const used = new Set(); return G.map((p) => { const k = p[0] + ',' + p[1], d = used.has(k); used.add(k); return d; }); });
  const under = [null, (x, y) => (inside(KEY, x, y) ? key : null), (x, y) => pieces[shape.findIndex((s) => inside(s, x, y))] || null, (x, y) => (Math.abs(x) < DOOR[2] && Math.abs(y) < DOOR[3] ? doors[x < 0 ? 0 : 1] : null), (x, y) => ribs[Math.floor((y - RIB0) / RIB)] || null, (x, y, s) => (s ? panel : air)];
  const NEAR = SPOT.map((G, s) => { const at = new Map(); G.forEach((p, i) => { if (!SPARE[s][i]) at.set(p[0] + ',' + p[1], i); }); return G.map((p) => [[-1, 0], [1, 0], [0, 1], [0, -1]].map((d) => { const j = at.get((p[0] + d[0]) + ',' + (p[1] + d[1])); return j === undefined ? -1 : j; })); });
  const pic = new Int8Array(N), topOf = new Float32Array(N);                       /* 칸마다: 지금 그리고 있는 그림 (-1 벽 속) · 윗면의 높이 */
  const SEAT = under.map((f) => SPOT.map((G, s) => G.map((p) => (f ? f(p[0], p[1], s) : null)))), S = { open: 0, dark: 0, glow: 0, turn: 0, seam: 0, th: TH }, o = new Array(8).fill(0);

  const rest = (p, on) => { p.on = on; p.top = 0.03; p.bot = -2; p.bev = p.wide = p.bend = p.up = p.tip = p.dish = p.px = p.py = p.pz = p.x = p.y = p.z = p.rx = p.ry = 0; };
  /* 한 해(y: 0 제목, 1 … 5)의 T 초. e: 1 그대로, 0 평평한 벽 (다른 해나 다른 화면으로 넘어갈 때 줄어든다) */
  function pose(y, T, e){
    for (const p of all) rest(p, false); rest(air, false); S.open = S.dark = S.glow = S.turn = S.seam = 0; S.th = TH;
    if (e < 0.001) return;
    if (y === 1) {                                                              /* 2022 ENTER */
      const h = 8 * (out(0.15, 1.15, T) - 0.8 * (out(PRESS - 0.12, PRESS, T) - out(PRESS + 0.2, PRESS + 0.6, T))) * (1 - io(3.3, 4.25, T)) * e;
      key.on = h > 0.01; key.top = 0.03 + h; key.bot = 0; key.bev = Math.min(0.9, h * 0.3); key.wide = 0.2; key.dish = 0.0022 * Math.min(h, 4); S.th = TH - 1.6 * Math.min(1, h / 4);
    } else if (y === 2) {                                                       /* 2023 MULTI-PAIRING: 둘이 만나 하나가 되고, 그 하나가 다시 만나 하나가 된다 */
      const up = io(0.15, 1.2, T), join = io(2.75, 3.65, T), b = 0.4 * ss(0.05, 0.35, T) * (1 - ss(3.95, 4.55, T)) * e; S.th = TH - 2 * ss(0.05, 0.9, T) * (1 - ss(3.5, 4.5, T)) * e;
      pieces.forEach((p, j) => {
        const c = j % 2 ? 1 : -1, r = j >> 1 ? 1 : -1, t = r > 0 ? 1.55 : 1.8, far = up * (1 - io(t, t + 0.8, T)) * e, k = up * (1 - join) * e, w = Math.sin(j * 2.4 + T * 1.1), u = Math.cos(j * 1.7 + T);
        p.on = far + k > 0.001; p.top = 0.03; p.bot = -2.6; p.bev = b; p.px = c * A / 2; p.py = r * A / 2; p.pz = -1.3;
        p.x = c * (3.8 + 0.35 * w) * far; p.y = r * (2.4 + 0.2 * u) * k + 0.8 * c * far; p.z = (3 + (r > 0 ? 1.6 : 0)) * k + (j === 0 || j === 3 ? 2.4 : 0) * far; p.rx = 0.05 * r * far; p.ry = (0.1 * c + 0.02 * w) * far;
      });
    } else if (y === 3) {                                                       /* 2024 門: 두 짝이 안으로 열린다 */
      const a = 1.33 * (io(0.35, 1.75, T) - io(3.35, 4.7, T)) * e; S.open = 1; S.dark = ss(0.02, 0.4, T) * (1 - ss(4.6, 4.9, T)) * e; S.glow = ss(0.5, 1.6, T) * (1 - ss(3.7, 4.6, T)) * e; S.turn = -0.26 * (ss(0.1, 1.5, T) - ss(3.5, 5.0, T)) * e; S.seam = 0.5 * (ss(0, 0.25, T) * (1 - ss(0.5, 0.9, T)) + ss(4.2, 4.5, T) * (1 - ss(4.65, 4.95, T))) * e; S.th = TH - 1.8 * ss(0.1, 1.2, T) * (1 - ss(3.8, 4.9, T)) * e;
      doors.forEach((p, k) => { p.on = true; p.bot = -2.2; p.bev = 0.12 * S.dark; p.px = k ? DOOR[2] : DOOR[0]; p.x = (k ? 1 : -1) * 0.36 * Math.sin(Math.min(a * 4, Math.PI / 2)); p.ry = k ? -a : a; });
    } else if (y === 4) {                                                       /* 2025 Re:Spire: 가운데가 먼저 부풀고 위아래가 따라온다 */
      S.th = TH - 2 * ss(0.05, 1.4, T) * (1 - ss(3.4, 4.8, T)) * e;
      ribs.forEach((p, j) => {
        const yc = RIB0 + (j + 0.5) * RIB, q = Math.abs(yc) / 26, t = T - 0.32 * q, b = (io(0.15, 2.15, t) - io(2.35, 4.45, t)) * e, w = Math.cos(yc / 27 * Math.PI / 2);
        p.on = b > 0.002; p.bot = -1.6; p.bev = 0.8 * ss(0, 0.12, b); p.py = yc; p.bend = Math.max(1e-4, (1 + 9.5 * w) * b); p.up = yc * 0.13 * b; p.tip = -0.3 * b * Math.sin(yc / 26 * 1.3);
      });
    } else if (y === 5) {                                                       /* 2026 Tipping Point: 처음엔 거의 서 있다가, 넘어서는 순간부터 빨라진다 (거꾸로 선 추) */
      const t = Math.max(0, T - 0.35), a = Math.min(Math.PI / 2, 0.02 * (Math.cosh(2.35 * t) - 1)) * (1 - io(4.0, 5.2, T)) * e;
      S.open = 1; S.seam = 0.5 * (ss(0, 0.25, T) * (1 - ss(0.8, 1.3, T)) + ss(4.8, 5.0, T) * (1 - ss(5.1, 5.3, T))) * e; panel.on = true; panel.bot = -2; panel.bev = 0.12 * ss(0, 0.3, T) * (1 - ss(5.0, 5.3, T)) * e; panel.py = PANEL[1]; panel.pz = -0.12; panel.rx = -a; const k = ss(1.5, 3.0, T) * (1 - ss(4.0, 5.1, T)) * e;
      air.on = true; air.rx = 0.1 * Math.sin(T * 1.1 - 1.2) * k; air.ry = -0.34 * k; air.y = 2.2 * k; air.z = 3.5 * k; air.pz = TH / 2; S.th = TH + 1.5 * k;
    }
  }
  /* y 해의 벽에서 그림 s 의 칸 하나: 가운데 x, y, z · 기운 각 rx, ry · 크기 · 밝기 · 두께. sunk 벽 속으로 들어간 정도. 조각 위에 놓인 칸은 조각과 함께 돈다 */
  function put(y, s, i, sunk){
    const P = SPOT[s][i], p = SEAT[y] ? SEAT[y][s][i] : null, t = Math.max(0.02, S.th * (1 - sunk)); let x = P[0], yy = P[1], z = t / 2;
    o[3] = o[4] = 0; o[5] = sunk > 0.985 || SPARE[s][i] ? 0.001 : 1; o[6] = 1.2 * (1 - ss(0.1, 1.4, t)); o[7] = t;                       /* 벽에서 막 나온 칸은 벽의 흰색, 솟으면서 로고의 회색이 된다 */
    if (p && p.on) {
      if (p.bend) { const c = Math.cos(x * RIBK), q = c * c, a = p.tip * q, ly = yy - p.py, lz = z; yy = p.py + p.up * q + Math.cos(a) * ly - Math.sin(a) * lz; z = p.bend * q + Math.sin(a) * ly + Math.cos(a) * lz; o[3] = a; }
      else {
        const lx = x - p.px, ly = yy - p.py, lz = z + (y === 1 ? p.top : 0) - p.pz, cx = Math.cos(p.rx), sx = Math.sin(p.rx), cy = Math.cos(p.ry), sy = Math.sin(p.ry), ty = cx * ly - sx * lz, tz = sx * ly + cx * lz;
        x = p.px + cy * lx + sy * tz + p.x; yy = p.py + ty + p.y; z = p.pz - sy * lx + cy * tz + p.z; o[3] = p.rx; o[4] = p.ry;
      }
    }
    o[0] = x; o[1] = yy; o[2] = z; pic[i] = o[5] < 0.5 ? -1 : s; topOf[i] = (p && p.bend ? z : 0) + t / 2;
    if (y === 3 && z < 0) { const u = x + 1.26 * z, h = 0.3 - z * 0.09; o[6] -= 0.5 * S.dark * (1 - ss(DOOR[0] - h, DOOR[0] + h, u)) * ss(0, 4, -z); }   /* 문과 함께 안으로 들어간 칸: 구멍으로 드는 빛이 닿지 않으면 어둡다 (벽의 셰이더와 같은 계산) */
  }
  /* 그림 바꾸기(a → b): 물결이 벽을 한 번 훑는다. 물결이 닿은 자리마다 앞 그림의 칸이 벽 속으로 들어가고, 뒤이어 새 그림의 칸이 나온다 — 칸이 벽 앞을 날아다니지 않는다. ring: 누른 자리에서 둥글게 퍼지는 물결. ↵ 는 화살표가 가는 쪽(오른쪽 → 왼쪽)으로 그려진다 */
  function swap(y, a, b, i, T, ring){
    const at = (p) => WAVE * clamp(ring ? Math.hypot(p[0], p[1]) / 24 : ((y === 1 ? -p[0] : p[0]) - 0.4 * p[1] + 27) / 54), ta = at(SPOT[a][i]), tb = Math.max(ta, at(SPOT[b][i]) + 0.06) + DOWN;
    if (T < ta + DOWN) put(y, a, i, io(ta, ta + DOWN, T)); else put(y, b, i, 1 - out(tb, tb + UP, T));
  }
  const first = (y) => (y === 0 ? 1 : y === 1 ? 2 : 0), last = (y, T) => (y === 0 ? 1 : y === 1 && T < PRESS ? 2 : 0);                       /* 그해가 시작할 때의 그림 · 끝날(끊길) 때의 그림. 6 은 아직 시작하기 전(로고) */
  let at = 6, now = -1, from = 0;
  return {
    meshes: set, casts, LEN, LOOP, BACK, STILL, HALL, state: S, get turn(){ return S.turn; },                /* turn: 문 앞에 설 때만 정면으로 다가선다 */
    get busy(){ return now >= 0 && ((from !== first(at) && now < SWAP) || (at === 1 && now > PRESS - 0.15 && now < PRESS + SWAP)); },          /* 그림이 바뀌는 중 (끊지 않는다) */
    /* 지금: y 해, T 초. 앞서 하던 것(py, pT)의 그림에서 넘어온다. T < 0: 하던 것을 끊고 넘어오는 동안 먼저 벽이 평평해진다. e 전체의 세기 */
    run(y, T, py, pT, e){ from = last(py, pT); if (T < 0) { at = py; now = -1; pose(py, pT, e * ss(0, 1, -T / BACK)); } else { at = y; now = T; pose(y, T, e); } },
    cell(i){
      if (now < 0) put(at, from, i, 0); else if (at === 1 && now >= PRESS) swap(1, 2, 0, i, now - PRESS, true); else if (from !== first(at)) swap(at, from, first(at), i, now, false); else put(at, first(at), i, 0);
      return o;
    },
    /* 이웃 칸에 가려 보이지 않는 옆면 (1 왼 · 2 오른 · 4 위 · 8 아래): 그리지 않는다. 그리면 모로 보이는 자리마다 이웃을 뚫고 점선으로 샌다. 모든 칸의 cell() 뒤에 부른다 */
    hid(i){
      const s = pic[i]; if (s < 0) return 0; let m = 0; const g = SEAT[at] && SEAT[at][s], a = g && g[i], n = NEAR[s][i];
      for (let k = 0; k < 4; k++) { const j = n[k]; if (j < 0 || pic[j] !== s) continue; const b = g && g[j]; if ((a === b || !((a && a.on) || (b && b.on))) && topOf[j] > topOf[i] - 0.004) m |= 1 << k; }
      return m;
    },
    /* 그리기 직전: 조각의 자세를 셰이더에 넘긴다. k 벽이 켜진 정도 */
    sync(k, sh){
      const y = at; U.uK.value = k; U.uSeam.value.set(S.seam, y === 3 ? 1 : 0); wall.visible = k > 0.002;
      const H = y === 3 ? DOOR : y === 5 ? PANEL : null; if (H && S.open) U.uHole.value.set(H[0], H[1], H[2], H[3]); else U.uHole.value.set(0, 0, 0, 0);
      room.visible = wall.visible && !!H && S.open > 0; if (room.visible) { if (y === 3) { U.uRoom.value.set(-34, DOOR[1] - 0.6, 34, 34); room.material.uniforms.uDim.value.y = -52; U.uHall.value.set(S.dark, S.glow, HALL.z, 0.5); } else { U.uRoom.value.set(-46, PANEL[1] - 2.05, 46, 44); room.material.uniforms.uDim.value.y = -62; U.uHall.value.set(0, 0, 0, 1.7); } }
      for (const p of all) {
        p.m.visible = p.on && wall.visible; p.s.visible = p.on && sh; if (!p.on) continue;
        const u = p.m.material.uniforms, m = u.uPart.value; u.uDim.value.set(p.top, p.bot, p.bev, p.wide); u.uBend.value.set(p.bend, p.up, p.tip, p.py); u.uDish.value = p.dish;
        const cx = Math.cos(p.rx), sx = Math.sin(p.rx), cy = Math.cos(p.ry), sy = Math.sin(p.ry), a = [cy, sy * sx, sy * cx, 0, cx, -sx, -sy, cy * sx, cy * cx];
        const tx = p.px + p.x - (a[0] * p.px + a[1] * p.py + a[2] * p.pz), ty = p.py + p.y - (a[3] * p.px + a[4] * p.py + a[5] * p.pz), tz = p.pz + p.z - (a[6] * p.px + a[7] * p.py + a[8] * p.pz);
        m.set(a[0], a[1], a[2], tx, a[3], a[4], a[5], ty, a[6], a[7], a[8], tz, 0, 0, 0, 1);
      }
      for (const s of set) s.material.depthWrite = k > 0.99;
    },
    lite(){ for (const s of set) { Object.assign(s.material.defines, { NB: 4, NP: 6 }); s.material.needsUpdate = true; } },   /* 느린 기기: 그림자 샘플을 줄인다 */
    hide(){ for (const s of set) s.visible = false; for (const s of casts) s.visible = false; },
    show(){ for (const s of set) s.visible = true; for (const s of casts) s.visible = true; },
    dispose(){ U.tMark.value.dispose(); for (const s of set.concat(casts)) { s.geometry.dispose(); s.material.dispose(); } }
  };
}
