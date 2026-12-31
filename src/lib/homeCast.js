/* 03 진로 — 로고 모양의 상자 하나가 직업마다 다른 세계가 된다 (2026-12-31).
   로고의 칸 526개가 속이 깊은 상자 하나를 이룬다. 직업이 바뀔 때마다 하얀 모형으로 세워졌다가, 불이 꺼지면 그 세계가 살아난다:
     0 기획 · 연출      벽이 서며 전시장이 되고 관객이 지날 길이 그어진다 → 불이 꺼지면 빛 하나가 그 길을 따라 문을 지나고, 지나간 방마다 조명이 켜진다
     1 그래픽 · 영상    하얀 덩어리의 도시 위로 한 줄이 지나가면, 지나간 자리부터 완성된 밤 장면이 된다 (클레이 렌더 → 완성 컷)
     2 인터랙션 · 테크  판이 기울면 공이 구르고, 공이 닿은 바닥이 켜진다 (커서가 있으면 그쪽으로 기운다)
     3 미디어아트       상자에 물이 차오르고, 불이 꺼지면 위에 매단 빛의 줄이 하나씩 켜져 검은 물에 비친다. 박자마다 떨어진 울림이 로고의 벽에 부딪히며 줄을 휜다
   그리는 법 — 상자 안은 높이의 지도 하나다 (tZone: 칸 안쪽과, 칸과 칸 사이의 가는 띠. 띠가 벽이나 골목이 된다). 화면의 점마다 시선을 그 지도 위로 한 토막씩 걸어가게 해 벽 · 바닥 · 지붕을 찾는다.
     그림자도 빛 쪽으로 같은 길을 걸어 찾는다. 모형일 때는 해와 하늘의 빛으로, 불이 꺼지면 그 안에서 나는 빛으로만 본다.
   눈금과 카메라는 전시장(homeHall.js)과 같다: 로고의 칸이 1, 상자의 앞면이 z = 0, 로고의 한가운데가 원점 */
import {
  BufferAttribute, CustomBlending, DataTexture, FloatType, Group, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Matrix4, Mesh, NearestFilter,
  OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, RGBAFormat, RGFormat, RedFormat, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderTarget
} from 'three';

const CW = 32, CH = 34, ZW = CW * 2 + 1, ZH = CH * 2 + 1, D = 4.4, DEEP = 2.8, PAPER = -6.3, R = 0.1, Q = 4, BW = CW * Q, BH = CH * Q, PQ = 10, WALL = 1.8, FRONT = 1.35;   /* 바닥까지의 깊이 · 상자 바깥벽 · 종이 · 띠의 반너비 · 빛 지도의 촘촘함 · 길 지도의 촘촘함 · 방 사이 벽의 높이 · 로고 칸의 가운데에서 앞면까지 (home.js 와 같다) */
export const SPAN = 6, AWAY = 0.45;                                                                            /* 진로 하나가 머무는 시간 · 그 앞머리에 지난 세계가 가라앉는 시간 (초) */
const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, out3 = (x) => 1 - Math.pow(1 - cl(x), 3);

/* 전시장의 평면: [왼쪽, 위, 너비, 높이, 조명]. 로고 밖의 칸은 저절로 빠지고, 앞에 적은 방이 먼저 차지한다. 앞의 열한 방은 관객이 지나는 차례다.
   조명 — 0 한가운데의 핀 조명과 좌대 · 1 북쪽 벽에서 쏟아지는 빛 · 2 벽 밑을 두르는 빛 · 3 창살 사이로 든 빛 · 4 곧은 빛 한 줄 */
const PLAN = [
  [0, 22, 9, 9, 2], [0, 17, 8, 5, 1], [0, 11, 6, 6, 0], [1, 6, 7, 5, 3], [4, 2, 7, 4, 2], [11, 1, 11, 3, 4], [17, 4, 5, 7, 1], [11, 4, 6, 3, 0], [8, 6, 5, 6, 3], [6, 12, 6, 6, 0], [9, 18, 3, 8, 4],
  [13, 7, 4, 12, 1], [12, 21, 6, 8, 2], [19, 11, 4, 6, 3], [18, 17, 5, 4, 0], [19, 21, 5, 4, 1], [20, 25, 6, 5, 2], [22, 0, 2, 11, 4], [25, 5, 4, 7, 1], [24, 12, 2, 6, 3], [27, 12, 2, 8, 4], [29, 10, 3, 6, 2], [29, 16, 3, 6, 1], [28, 22, 3, 7, 3], [18, 29, 6, 5, 1], [10, 29, 6, 5, 0]
];
/* 도시에서 높이 솟는 건물: [왼쪽, 위, 너비, 높이, 벽]. 벽 — 0 줄지어 난 창 · 1 층마다 이어진 긴 창 · 2 세로로 선 빛 · 3 벽 하나가 통째로 화면 */
const TOWERS = [
  [6, 7, 2, 2, 3], [11, 7, 1, 2, 0], [7, 12, 2, 1, 0], [2, 7, 1, 2, 0], [10, 12, 1, 2, 2], [14, 7, 2, 1, 0], [10, 3, 2, 1, 1], [6, 3, 1, 1, 0], [15, 3, 1, 1, 0], [1, 13, 2, 1, 3], [5, 17, 2, 1, 0], [1, 17, 1, 1, 2], [2, 22, 1, 1, 0], [5, 22, 1, 1, 1], [14, 12, 1, 1, 0], [18, 4, 1, 2, 0], [16, 1, 1, 1, 2], [10, 17, 1, 1, 0], [12, 2, 1, 1, 0], [19, 13, 1, 1, 0],
  [21, 18, 1, 1, 1], [19, 22, 1, 1, 0], [22, 23, 1, 1, 2], [27, 8, 1, 1, 0], [25, 13, 1, 1, 0], [30, 14, 1, 1, 1], [22, 6, 1, 1, 0], [28, 15, 1, 1, 0], [30, 19, 1, 1, 2], [14, 16, 1, 1, 1], [3, 24, 1, 1, 0], [21, 29, 1, 1, 0], [13, 31, 1, 1, 0], [23, 21, 1, 1, 0], [8, 17, 1, 1, 2], [3, 12, 1, 1, 0], [12, 12, 1, 1, 0], [16, 8, 1, 1, 2], [10, 21, 1, 1, 0], [5, 11, 1, 1, 0]
];
/* 미디어아트의 박자(초)와 물결의 빠르기(칸/초). 박자마다 울림이 떨어지는 자리 [x, y, 크기, 세기]. 좁고 세면 줄이 끊겨 동그랗게 말리며 눈알처럼 보이므로, 넓고 약하게 울린다 */
const BEAT = 0.62, WAVE = 4.6, BEAT0 = 0.35, BEATS = [
  [[8, 9, 3.2, 1.0], [20, 14, 1.4, 0.5]], [[4, 17, 3.2, 1.0], [21, 22, 1.4, 0.5]], [],
  [[8, 11, 3.5, 1.1], [21, 14, 1.3, 0.6], [28, 9, 1.2, 0.6], [21, 31, 1.0, 0.6]], [[14, 4, 3.2, 1.0], [20, 20, 1.3, 0.6], [30, 15, 1.0, 0.6], [14.5, 26, 1.0, 0.6]], [[3, 19, 3.2, 1.1], [22, 25, 1.3, 0.6], [25, 14, 1.0, 0.6], [13, 31, 1.0, 0.6]],
  [[7, 6, 3.5, 1.1], [20, 12, 1.3, 0.6], [29, 21, 1.0, 0.6], [15, 22, 1.0, 0.6]], [[9, 15, 3.6, 0.8], [21, 21, 1.3, 0.6], [27.5, 15, 1.0, 0.6], [9.5, 23, 1.0, 0.6]], [[3, 12, 3.2, 0.9], [19, 5, 2.0, 0.7], [30, 18, 1.0, 0.6], [22, 30, 1.0, 0.6]]
];
/* 문: [가로 벽이면 0 · 세로 벽이면 1, 벽이 놓인 줄, 문이 시작하는 칸, 끝나는 칸] */
const DOORS = [[0, 22, 3, 4], [0, 17, 2, 3], [0, 11, 3, 4], [0, 6, 5, 6], [1, 11, 2, 3], [0, 4, 18, 19], [1, 17, 4, 5], [0, 7, 11, 12], [0, 12, 8, 9], [0, 18, 9, 10], [0, 7, 14, 15], [0, 17, 19, 20], [0, 21, 20, 21], [0, 25, 21, 22]];
/* 관객의 길이 지나는 점 (칸 좌표). 문의 한가운데를 지난다 */
const WAY = [[5.5, 28.7], [4.6, 26.2], [3.6, 24], [4, 22], [4.7, 19.7], [3, 17], [2.0, 14.4], [4, 11], [5.6, 8.7], [6, 6], [8.0, 4.0], [11, 3], [15, 2.4], [18.4, 2.5], [19, 4], [18.8, 5.6], [17, 5], [14, 5.6], [12, 7], [10.4, 9.4], [9, 12], [8.2, 15.0], [10, 18], [10, 20.5]];

const HEAD = /* glsl */`
#define D ${D.toFixed(1)}
#define R ${R.toFixed(3)}
#define PI 3.14159265
uniform sampler2D tZone, tForm, tBake, tGlow, tRoom, tPath, tSea; uniform vec3 uEye, uSun; uniform vec4 uPt; uniform vec2 uWipe, uWalk, uBar; uniform float uPx, uT, uDay, uLamp, uRim, uFade, uSea, uPool, uLid;
varying vec3 vP;
float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float line(float d, float w, float f){ float q = max(w, f * 0.75); return w / q * smoothstep(q + f * 0.5, q - f * 0.5, d); }
float band(float x, float w, float f){ return smoothstep(w + f, w - f, abs(x)); }
float tone(float x){ x = max(x, 0.0); return 1.0 - exp(-(x * 0.55 + 1.5 * x * x / (x + 0.55))); }
vec2 grid(vec2 p){ return vec2(p.x + 16.0, 17.0 - p.y); }
vec2 baked(vec2 p){ return grid(p) / vec2(${CW}.0, ${CH}.0); }
ivec2 zone(vec2 g){ vec2 c = floor(g), f = g - c; return ivec2(c * 2.0 + 1.0 + step(vec2(1.0 - R), f) - step(f, vec2(R))); }
/* 시선(내려가는 쪽)이 처음 닿는 곳. 되돌림: 거리, z 토막, Z 그 토막의 값, n 면의 방향 */
float walk(vec3 ro, vec3 rd, out ivec2 z, out vec4 Z, out vec3 n){
  vec2 g = grid(ro.xy), d = vec2(rd.x, -rd.y), s = vec2(d.x < 0.0 ? -1.0 : 1.0, d.y < 0.0 ? -1.0 : 1.0), iv = 1.0 / (s * max(abs(d), vec2(1e-5))); float t = 0.0; int ax = 2; z = zone(g); n = vec3(0.0, 0.0, 1.0);
  for (int k = 0; k < NS; k++) {
    Z = texelFetch(tZone, z, 0); float top = Z.r - D;
    if (ax < 2 && ro.z + rd.z * t < top - 1e-4) { n = ax == 0 ? vec3(-s.x, 0.0, 0.0) : vec3(0.0, s.y, 0.0); return t; }
    vec2 hw = mix(vec2(R), vec2(0.5 - R), vec2(z & 1)), tb = (vec2(z) * 0.5 + s * hw - g) * iv; float tn = min(tb.x, tb.y);
    if (ro.z + rd.z * tn <= top) return (top - ro.z) / rd.z;
    t = tn; if (tb.x < tb.y) { z.x += int(s.x); ax = 0; } else { z.y += int(s.y); ax = 1; }
  }
  return (-D - ro.z) / rd.z;
}
/* 해가 닿는 만큼: 빛 쪽으로 걸어가며 가리는 것과의 틈을 잰다 (멀리서 스칠수록 부드럽다) */
float sunlit(vec3 o){
  vec2 g = grid(o.xy), d = vec2(uSun.x, -uSun.y), s = sign(d), iv = 1.0 / d; ivec2 z = zone(g); float k = 1.0;
  for (int i = 0; i < NL; i++) {
    vec2 hw = mix(vec2(R), vec2(0.5 - R), vec2(z & 1)), tb = (vec2(z) * 0.5 + s * hw - g) * iv; float t = min(tb.x, tb.y), h = o.z + uSun.z * t; if (h > 0.0) break;
    if (tb.x < tb.y) z.x += int(s.x); else z.y += int(s.y);
    float c = h - (texelFetch(tZone, z, 0).r - D); if (c < 0.0) return 0.0; k = min(k, c / (0.16 * t + 0.02));
  }
  return k * k * (3.0 - 2.0 * k);
}
/* 등불 l 이 여기까지 닿는가: 사이에 벽이 있으면 0 */
float seen(vec3 o, vec3 l){
  vec2 g = grid(o.xy), d = grid(l.xy) - g; float L = length(d); if (L < 1e-3) return 1.0; d /= L; vec2 s = vec2(d.x < 0.0 ? -1.0 : 1.0, d.y < 0.0 ? -1.0 : 1.0), iv = 1.0 / (s * max(abs(d), vec2(1e-5))); ivec2 z = zone(g); float sl = (l.z - o.z) / L;
  for (int i = 0; i < NL; i++) {
    vec2 hw = mix(vec2(R), vec2(0.5 - R), vec2(z & 1)), tb = (vec2(z) * 0.5 + s * hw - g) * iv; float t = min(tb.x, tb.y); if (t >= L) return 1.0;
    if (tb.x < tb.y) z.x += int(s.x); else z.y += int(s.y);
    if (o.z + sl * t < texelFetch(tZone, z, 0).r - D) return 0.0;
  }
  return 0.0;
}
`;
/* 하늘빛 지도: 바닥의 점마다 둘레를 걸어 보며 하늘이 얼마나 가리는지 [빈 상자, 전시장, 도시]. 모형의 자리는 정해져 있으니 한 번만 그려 둔다 */
const BAKE_FS = /* glsl */`
uniform sampler2D tForm; varying vec2 vUv;
void main(){
  vec2 g = vUv * vec2(${CW}.0, ${CH}.0), c = floor(g), f = g - c; ivec2 z0 = ivec2(c * 2.0 + 1.0 + step(vec2(1.0 - ${R.toFixed(3)}), f) - step(f, vec2(${R.toFixed(3)}))); vec3 A = vec3(0.0);
  for (int i = 0; i < 32; i++) {
    float a = (float(i) + 0.37) * 0.19634954; vec2 d = vec2(cos(a), sin(a)), s = sign(d), iv = 1.0 / d; ivec2 z = z0; vec3 m = vec3(0.0);
    for (int k = 0; k < 22; k++) { vec2 hw = mix(vec2(${R.toFixed(3)}), vec2(${(0.5 - R).toFixed(3)}), vec2(z & 1)), tb = (vec2(z) * 0.5 + s * hw - g) * iv; float t = min(tb.x, tb.y); if (tb.x < tb.y) z.x += int(s.x); else z.y += int(s.y); if (z.x < 0 || z.y < 0 || z.x >= ${ZW} || z.y >= ${ZH}) break; vec4 F = texelFetch(tForm, z, 0); m = max(m, F.rgb / max(t, 0.02)); if (F.a > 0.5) break; }
    A += 1.0 / (1.0 + m * m);
  }
  gl_FragColor = vec4(A / 32.0, 1.0);
}`;
const BOX_VS = /* glsl */`attribute vec4 aBox; varying vec3 vP; void main(){ vP = vec3(aBox.xy + position.xy * 2.0 * (aBox.zw + 0.004), 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }`;
const BOX_FS = HEAD + /* glsl */`
#if WHO == 0
/* 방의 바닥에 드는 조명. p 방 가운데에서의 자리(칸) · h 방의 반너비와 반높이 · sky 벽에서 먼 정도 */
float light(int kind, vec2 p, vec2 h, float s, float sky, float f){
  float m = min(h.x, h.y), E;
  if (kind == 0) { float r = length(p) / (m * 0.90); E = 0.85 * pow(smoothstep(1.0, 0.26, r), 1.3) + 0.07 * smoothstep(1.0 + f, 1.0 - f, r); }
  else if (kind == 1) E = 0.70 * exp(-(h.y - p.y) * 0.75);
  else if (kind == 2) E = 0.0;
  else if (kind == 3) { vec2 q = mat2(0.88, 0.47, -0.47, 0.88) * p; float x = q.x / 0.86 + 0.25 * sin(uT * 0.35 + s), k = abs(fract(x) - 0.5), w = 0.045 + f; vec2 b = abs(p) / h; E = 0.95 * smoothstep(0.27 + w, 0.27 - w, k) * smoothstep(1.0, 0.45, length(b * vec2(0.98, 0.92))); }   /* 창살 사이로 든 빛 */
  else { bool wide = h.x > h.y; float d = abs(wide ? p.y : p.x); E = 2.0 * line(d, 0.055, f) + 0.42 * exp(-d * 2.4); }
  return E;
}
#elif WHO == 1
float screen(vec2 p, float as, float s){                                                         /* 건물 벽의 큰 화면에 도는 모션그래픽 */
  int m = int(h11(s * 5.1) * 4.0); float v;
  if (m == 0) v = step(0.5, fract((p.x * as + p.y) * 1.6 - uT * 0.45));
  else if (m == 1) { float r = length((p - 0.5) * vec2(as, 1.0)); v = step(0.5, fract(r * 1.7 - uT * 0.5)); }
  else if (m == 2) { float k = floor(p.x * 6.0); v = step(p.y, 0.18 + 0.74 * (0.5 + 0.5 * sin(k * 1.9 + uT * 2.2 + s))) * step(0.16, fract(p.x * 6.0)); }
  else { vec2 c = floor(p * vec2(5.0 * as, 5.0)); v = step(0.52, 0.5 + 0.5 * sin(c.x * 1.3 + c.y * 2.1 - uT * 1.7)); }
  return 0.12 + 1.5 * v;
}
/* 건물의 벽. u 벽의 끝에서부터 · v 바닥에서부터(칸) · W 벽의 너비 · H 건물의 높이 · K [벽의 종류, 씨앗] · fu, fv 화면 1px 의 크기 */
float facade(float u, float v, float W, float H, vec2 K, float side, float fu, float fv){
  float s = K.y * 17.0 + side * 3.7, e, y = v * 2.3, c = floor(y), blur = smoothstep(0.30, 0.75, fv * 2.3); y = fract(y) - 0.5; fv *= 1.15; float in1 = step(v, H - 0.12) * step(0.10, v);
  if (K.x < 0.5) { float n = max(1.0, floor(W * 3.6 + 0.5)), x = u / W * n, k = floor(x), on = step(h21(vec2(k + s, c + s * 1.7)), 0.58) * (0.40 + 0.60 * h21(vec2(c - s, k * 1.3 + s))); x = fract(x) - 0.5; e = mix(on * band(x, 0.29, fu * n / W * 0.5) * band(y, 0.27, fv), 0.13, blur); }
  else if (K.x < 1.5) { float x = u * 2.6 + h11(c + s) * 3.0, k = floor(x), on = step(h21(vec2(k + s, c * 1.9 + s)), 0.62) * (0.45 + 0.55 * h21(vec2(k * 1.7, c + s * 2.3))); e = mix(0.95 * on * band(fract(x) - 0.5, 0.47, fu * 1.3) * band(y, 0.23, fv) * step(0.05, u) * step(u, W - 0.05), 0.22, blur); }
  else if (K.x < 2.5) { float n = max(2.0, floor(W * 4.4 + 0.5)), x = u / W * n, k = floor(x); x = fract(x) - 0.5; e = (0.30 + 0.70 * h11(k + s)) * band(x, 0.12, fu * n / W * 0.5) * smoothstep(0.1, 0.5, v); }
  else { vec2 p = vec2((u - 0.12) / (W - 0.24), (v - 0.22 * H) / (0.70 * H)); e = side > 1.5 && p.x > 0.0 && p.y > 0.0 && p.x < 1.0 && p.y < 1.0 ? screen(p, (W - 0.24) / (0.70 * H), s) : 0.0; }
  return e * in1;
}
#elif WHO == 3
/* 물결의 기울기. 물결은 칸보다 성긴 눈금에서 계산하므로 둥글게 이어 읽는다 (이차 미분까지 매끈해야 비친 줄이 꺾이지 않는다) */
vec2 slope(vec2 p){
  vec2 S = vec2(textureSize(tSea, 0)), q = baked(p) * S - 0.5, i = floor(q), f = q - i, f2 = f * f, f3 = f2 * f, w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0, w3 = f3 / 6.0, w2 = 1.0 - w0 - w1 - w3, a = w0 + w1, b = w2 + w3, u = (i - 0.5 + w1 / a) / S, v = (i + 1.5 + w3 / b) / S;
  return a.y * (a.x * texture2D(tSea, u).rg + b.x * texture2D(tSea, vec2(v.x, u.y)).rg) + b.y * (a.x * texture2D(tSea, vec2(u.x, v.y)).rg + b.x * texture2D(tSea, v).rg);
}
/* 위에 매단 곧은 빛의 줄. 하나씩 켜진다 */
float bars(vec2 p, float f){ float u = p.y / 2.0, k = floor(u), d = abs(u - k - 0.5); return smoothstep(0.235 + f, 0.235 - f, d) * smoothstep(0.0, 0.14, uBar.x - 0.055 * abs(k - 1.0)) * uBar.y; }
float water(vec3 ro, vec3 rd, float t, float f){
  vec3 P = ro + rd * t; vec2 g = slope(P.xy); vec3 n = normalize(vec3(-g * (1.0 + 1.6 * uDay), 1.0)); float sky = mix(texture2D(tBake, baked(P.xy)).r, 1.0, 0.55 * uSea), s = max(dot(n, uSun), 0.0); if (uDay > 0.003 && s > 0.0) s *= sunlit(P + vec3(0.0, 0.0, 0.01));
  float v = 0.84 * (0.92 * s + 0.50 * sky * (0.5 + 0.5 * n.z)) * uDay;
  if (uLamp > 0.003) { vec3 r = reflect(rd, n); float m = r.z > 0.05 ? 1.0 : 0.0; if (m > 0.0) { vec2 q = P.xy + r.xy / r.z * 7.5; const float e = 0.08; vec2 du = vec2(0.0, 1.12) - 15.0 * vec2(slope(P.xy + vec2(e, 0.0)).y - g.y, slope(P.xy + vec2(0.0, e)).y - g.y) / e; m = bars(q, f * clamp(length(du), 0.05, 14.0) * 0.42) * 1.25; if (m > 0.003) { vec3 o = P + vec3(0.0, 0.0, 0.01); vec2 gg = grid(o.xy), d = vec2(r.x, -r.y), sg = vec2(d.x < 0.0 ? -1.0 : 1.0, d.y < 0.0 ? -1.0 : 1.0), iv = 1.0 / (sg * max(abs(d), vec2(1e-5))); ivec2 z = zone(gg);
      for (int i = 0; i < 10; i++) { vec2 hw = mix(vec2(R), vec2(0.5 - R), vec2(z & 1)), tb = (vec2(z) * 0.5 + sg * hw - gg) * iv; float tt = min(tb.x, tb.y), h = o.z + r.z * tt; if (h > 0.0) break; if (tb.x < tb.y) z.x += int(sg.x); else z.y += int(sg.y); if (h < texelFetch(tZone, z, 0).r - D) { m = 0.02; break; } } } }
    v += uLamp * (m + 0.006); }
  return tone(v);
}
#endif
float scene(vec3 ro, vec3 rd, float dist){
  ivec2 z; vec4 Z; vec3 n; float t = walk(ro, rd, z, Z, n);
#if WHO == 3
  { float w = (uPool - ro.z) / rd.z; if (uSea > 0.002 && w < t) return water(ro, rd, w, (dist + w) * uPx); }
#endif
  vec3 P = ro + rd * t; vec2 g = grid(P.xy); float f = (dist + t) * uPx, h = P.z + D; bool top = n.z > 0.5 && Z.r > 0.02, flr = n.z > 0.5 && !top; int id = int(Z.g + 0.5);
  float day = uDay, lamp = uLamp;
#if WHO == 1
  float wx = dot(P.xy, vec2(0.955, -0.296)), nt = smoothstep(-0.04, 0.04, uWipe.x - wx) * smoothstep(-0.04, 0.04, wx - uWipe.y), scan = 0.0;
  { float a = abs(uWipe.x - wx); scan = 2.6 * line(a, 0.05, f) + 0.30 * exp(-a * 2.6); a = abs(uWipe.y - wx); scan += 1.3 * line(a, 0.05, f); } lamp = nt; day = mix(uDay, 0.030, nt);
#endif
  /* 모형: 해 + 하늘 */
  vec4 B = texture2D(tBake, baked(P.xy + n.xy * 0.22));
#if WHO == 0
  float sky = B.g;
#elif WHO == 1
  float sky = B.b;
#else
  float sky = B.r;
#endif
  float fsky = sky; sky = top ? mix(sky, 1.0, 0.75) : n.z > 0.5 ? sky : mix(sky * 0.75, 1.0, smoothstep(0.0, 3.0, h)) * 0.62;
  float v = 0.0; if (day > 0.003) { float s = max(dot(n, uSun), 0.0); if (s > 0.0) s *= sunlit(P + n * 0.012); v = 0.84 * (0.92 * s + 0.50 * sky); }
#if WHO == 0
  float way = 9.0, along = 0.0; if (flr) { vec4 W = texture2D(tPath, baked(P.xy)); way = W.r; along = W.g; } v *= 1.0 - 0.80 * line(way, 0.055, f) * step(along, uWalk.x);
#endif
  v *= day;
  /* 불이 꺼진 뒤 */
  if (lamp > 0.003) {
    float G = texture2D(tGlow, baked(P.xy + n.xy * 0.2)).r, E = 0.0;
#if WHO == 0
    ivec2 zi = flr ? z : zone(g + vec2(n.x, -n.y) * 0.3); vec4 Y = flr ? Z : texelFetch(tZone, zi, 0); int rm = int(Y.g + 0.5);   /* 벽이면 그 앞의 방 */
    if (rm > 0 && !top) { vec4 q = texelFetch(tRoom, ivec2((rm - 1) % 100, 0), 0), q2 = texelFetch(tRoom, ivec2((rm - 1) % 100, 1), 0); vec2 p = P.xy - q.xy; int kd = int(q2.x + 0.5);
      if (flr && rm < 100) E = light(kd, p, q.zw, q2.y, fsky, f) * Y.a; else if (kd == 1 && n.y < -0.5 && rm < 100) E = 1.55 * smoothstep(0.0, 0.25, h) * Y.a; }   /* 북쪽 벽이 통째로 빛난다 */
    if (top) E += id > 100 ? 1.1 * Z.a : 0.016 + 0.05 * G; else E += (flr ? 0.16 : 0.34 * exp(-h * 0.45)) * G * (0.35 + 0.65 * sky);
    if (uPt.w > 0.003) {                                                                         /* 길을 따라가는 빛 하나. 벽은 막고 문으로는 지나간다 */
      vec3 l = uPt.xyz - P; float d2 = dot(l, l), c = max(dot(n, l) / sqrt(d2), 0.0), I = uPt.w * pow(c, 0.7) * 2.6 / (1.0 + 0.62 * d2) * smoothstep(90.0, 30.0, d2); if (I > 0.004) E += I * seen(P + n * 0.012, uPt.xyz);
      vec3 w = uPt.xyz - ro; float tb = dot(w, rd), r = length(w - rd * tb); if (tb < t) E += uPt.w * (3.0 * smoothstep(0.15 + f, 0.15 - f, r) + 0.5 * exp(-r * r * 9.0));
      E += 0.75 * uPt.w * line(way, 0.045, f) * step(along, uWalk.y); }
#elif WHO == 1
    if (id >= 200) { vec4 q = texelFetch(tRoom, ivec2(id - 200, 0), 0), q2 = texelFetch(tRoom, ivec2(id - 200, 1), 0); vec2 a = g - q.xy - R, w = q.zw - 2.0 * R;
      if (top) { vec2 e = min(a, w - a); float d = min(e.x, e.y); E = 0.030 * line(abs(d - 0.045), 0.03, f) + 0.012 * step(0.075, d); vec2 c = abs(a - w * (0.3 + 0.4 * vec2(q2.z, fract(q2.z * 7.3)))) - vec2(0.17, 0.12); E += 0.05 * smoothstep(f, -f, max(c.x, c.y)); }
      else { bool sx = n.x != 0.0; float gz = max(abs(dot(n, rd)), 0.06); E = 1.7 * facade(sx ? a.y : a.x, h, sx ? w.y : w.x, q2.w, q2.xy, sx ? 1.0 : 2.0, f, f / gz) + 0.42 * G * exp(-h * 1.1); } }
    else if (flr) {
      float k = 0.0; vec2 q = fract(g) - 0.5;
      if (Z.b > 0.5) for (int i = 0; i < 2; i++) { if ((i == 0 && Z.b == 2.0) || (i == 1 && Z.b == 1.0)) continue; float al = i == 0 ? g.y : g.x, ac = i == 0 ? q.x : q.y, i2 = i == 0 ? floor(g.x) : floor(g.y) + 50.0;
        for (int j = 0; j < 2; j++) { float sg = j == 0 ? 1.0 : -1.0, x = fract(al * 0.22 * sg - uT * (0.34 + 0.10 * h11(i2 + float(j))) + h11(i2 * 1.7 + float(j) * 5.0)); k += (j == 0 ? 1.9 : 0.9) * (exp(-(1.0 - x) * 8.0) + 0.7 * exp(-(1.0 - fract(x + 0.43)) * 11.0)) * line(abs(ac - 0.19 * sg), 0.06, f); } }
      E = (0.05 + 0.50 * G) * (0.45 + 0.55 * sky) + k; }
    else E = 0.10 * G * exp(-h * 0.8);
#elif WHO == 2
    vec2 q = abs(fract(g) - 0.5); E = (n.z > 0.5 ? Z.b * 1.35 * (0.78 + 0.22 * smoothstep(0.42, 0.10, max(q.x, q.y))) * step(0.5, Z.a) : 0.0) + 0.46 * G * (n.z > 0.5 ? 0.45 : exp(-h * 0.5)) + 0.014 * sky;   /* 밟히면 켜지는 바닥 */
#else
    E = (0.05 + 0.10 * uBar.y * smoothstep(0.0, 0.5, uBar.x)) * exp(-max(P.z - uPool, 0.0) * 0.8) * (0.4 + 0.6 * max(-n.y, 0.0));                                   /* 물에 비친 빛이 안쪽 벽에 되비친다 */
#endif
    v += E * lamp;
  }
#if WHO == 1
  v += scan;
#endif
  v = tone(v); return top && uLid > 0.0 ? mix(v, uRim, smoothstep(1.4, 0.0, -P.z) * uLid) : v;
}
void main(){
  vec2 jx = dFdx(vP.xy), jy = dFdy(vP.xy), g = grid(vP.xy), c = floor(g), f = g - c; float px = max(length(jx), length(jy));
  /* 테두리: 앞면과 나란한 띠. 칸의 네 변과 네 귀에서 */
  ivec2 z = ivec2(c) * 2 + 1; vec4 fl = step(vec4(D - 0.002), vec4(texelFetch(tZone, z + ivec2(-1, 0), 0).r, texelFetch(tZone, z + ivec2(1, 0), 0).r, texelFetch(tZone, z + ivec2(0, -1), 0).r, texelFetch(tZone, z + ivec2(0, 1), 0).r)),
    e = clamp((vec4(R) - vec4(f.x, 1.0 - f.x, f.y, 1.0 - f.y)) / px + 0.5, 0.0, 1.0); vec4 m = e * fl; float k = max(max(m.x, m.y), max(m.z, m.w)), lid = step(D - 0.002, texelFetch(tZone, z, 0).r);
  vec4 fc = step(vec4(D - 0.002), vec4(texelFetch(tZone, z + ivec2(-1, -1), 0).r, texelFetch(tZone, z + ivec2(1, -1), 0).r, texelFetch(tZone, z + ivec2(-1, 1), 0).r, texelFetch(tZone, z + ivec2(1, 1), 0).r)), kc = fc * vec4(min(e.x, e.z), min(e.y, e.z), min(e.x, e.w), min(e.y, e.w)); k = max(max(k, lid), max(max(kc.x, kc.y), max(kc.z, kc.w)));
  float v = 0.0; if (k < 0.999) {
    vec2 lo = mix(vec2(0.0), vec2(R + 1e-3), fl.xz), hi = mix(vec2(1.0), vec2(1.0 - R - 1e-3), fl.yw);
    for (int i = 0; i < SS; i++) { vec2 o = SS == 1 ? vec2(0.0) : i == 0 ? vec2(0.25, 0.125) : vec2(-0.25, -0.125); vec2 q = vP.xy + jx * o.x + jy * o.y, gq = clamp(grid(q) - c, lo, hi) + c; vec3 P = vec3(gq.x - 16.0, 17.0 - gq.y, 0.0), rd = P - uEye; float L = length(rd); v += scene(P, rd / L, L) / float(SS); }
  }
  v = mix(v, uRim, k);
  gl_FragColor = vec4(vec3(pow(v, 1.0 / 2.2)) + (ign(gl_FragCoord.xy) - 0.5) / 255.0, 1.0) * uFade;
}`;
/* 구르는 공 (인터랙션 · 테크). 네모 한 장에 시선과 공이 만나는 곳을 계산해 그린다. 상자의 벽에 가리는지는 같은 길 찾기로 안다. SHADOW: 바닥에 닿는 그늘만 */
const BALL_VS = /* glsl */`
attribute vec4 aBall, aSpin; varying vec3 vP; varying vec4 vC, vQ;
void main(){ float r = aBall.w; vC = aBall; vQ = aSpin; vP = vec3(aBall.xy + position.xy * 2.0 * r * BIG, aBall.z + r * 0.3); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }`;
const BALL_FS = HEAD + /* glsl */`
varying vec4 vC, vQ;
vec3 turn(vec3 v, vec4 q){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  vec4 sum = vec4(0.0); vec2 jx = dFdx(vP.xy), jy = dFdy(vP.xy);
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i < 2 ? -0.25 : 0.25, (i & 1) == 0 ? -0.125 : 0.125) * vec2(1.0, i < 2 ? 1.0 : -1.0) * 1.5; vec3 Q = vec3(vP.xy + jx * o.x + jy * o.y, vP.z), rd = normalize(Q - uEye), P0 = uEye - rd * (uEye.z / rd.z); vec2 g = grid(P0.xy);
    if (g.x < 0.0 || g.y < 0.0 || g.x >= ${CW}.0 || g.y >= ${CH}.0 || texelFetch(tForm, ivec2(floor(g)) * 2 + 1, 0).a > 0.5) continue;
    ivec2 z; vec4 Z; vec3 n; float w = walk(P0, rd, z, Z, n);
#ifdef SHADOW
    if (n.z < 0.5 || Z.r > 0.5) continue; vec3 P = P0 + rd * w; float r = vC.w, d = length(P.xy - vC.xy) / r, s = 1.0 / (1.0 + d * d * 0.9); vec2 e = P.xy - vC.xy + uSun.xy / uSun.z * r; float sh = smoothstep(1.12, 0.80, length(e - uSun.xy * dot(e, uSun.xy) / dot(uSun.xy, uSun.xy) * 0.25) / r); sum.a += uFade * (s * s * s * mix(0.85, 0.55, uDay) + (1.0 - s * s * s) * sh * 0.42 * uDay) * smoothstep(BIG, BIG * 0.6, d);
#else
    vec3 oc = P0 - vC.xyz; float b = dot(oc, rd), h = b * b - dot(oc, oc) + vC.w * vC.w; if (h < 0.0) continue; float t = -b - sqrt(h); if (t > w + 0.02 && Z.r > 0.5) continue;
    vec3 P = P0 + rd * t; if (P.z < -D) continue; n = (P - vC.xyz) / vC.w; vec3 l = turn(n, vQ); float mk = smoothstep(0.19, 0.17, abs(l.y)), v = 0.0;                                /* 흰 띠 하나: 구르는 것이 보인다 (양 끝에 점까지 찍으니 눈알처럼 보였다) */
    if (uDay > 0.003) { float s = max(dot(n, uSun), 0.0); if (s > 0.0) s *= sunlit(P + n * 0.02); v += uDay * (0.86 - 0.52 * mk) * (0.92 * s + 0.36 * (0.5 + 0.5 * n.z) + 0.16 * (0.5 - 0.5 * n.z)); }
    if (uLamp > 0.003) { vec3 rf = reflect(rd, n); float fr = 0.04 + 0.96 * pow(1.0 - max(-dot(n, rd), 0.0), 5.0), G = texture2D(tGlow, baked(P.xy + n.xy * vC.w * 0.9)).r, hi = pow(max(dot(rf, normalize(vec3(-0.36, 0.5, 0.79))), 0.0), 120.0);
      v += uLamp * (G * (0.10 + 0.95 * pow(0.5 - 0.5 * n.z, 1.4)) * mix(0.10, 1.0, mk) + 0.012 + 0.30 * mk * (0.4 + 0.6 * max(n.z, 0.0)) + 0.8 * hi + fr * 0.55 * G * smoothstep(0.7, -0.3, rf.z)); }
    sum += vec4(vec3(tone(v)), 1.0) * uFade;
#endif
  }
  sum *= 0.25; if (sum.a < 0.002) discard; vec3 c = sum.rgb / max(sum.a, 1e-3); gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)) * sum.a, sum.a);
}`;
const SIDE_VS = /* glsl */`
attribute vec4 aSeg; attribute float aTone; varying vec2 vS;
void main(){ float z = -position.y * ${DEEP.toFixed(1)}; vS = vec2(aTone, position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(mix(aSeg.xy, aSeg.zw, position.x), z, 1.0); }`;
const SIDE_FS = /* glsl */`uniform float uFade; varying vec2 vS; void main(){ gl_FragColor = vec4(vec3(pow(vS.x * (1.0 - 0.35 * vS.y), 1.0 / 2.2)), 1.0) * uFade; }`;
const SHADE_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SHADE_FS = 'uniform sampler2D tShade; uniform float uK; varying vec2 vUv; void main(){ float a = texture2D(tShade, vUv).r * uK; if (a > 0.0004) a += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; gl_FragColor = vec4(0.0, 0.0, 0.0, max(a, 0.0)); }';

export function createCast({ renderer, cells, tier, shade }){
  const on = new Uint8Array(CW * CH), at = (x, y) => (x < 0 || y < 0 || x >= CW || y >= CH ? 0 : on[y * CW + x]); for (const c of cells) on[Math.round(c.gy + 16.5) * CW + Math.round(c.gx + 16.5)] = 1;
  const rnd = rng(7), zi = (i, j) => j * ZW + i, NZ = ZW * ZH, f32 = (n) => new Float32Array(n);
  /* ── 토막마다 바뀌지 않는 값 ── */
  const frame = new Uint8Array(NZ), planH = f32(NZ), cityH = f32(NZ), planId = f32(NZ), cityId = f32(NZ), planAt = f32(NZ), cityAt = f32(NZ), road = new Uint8Array(NZ), wx = f32(NZ);
  const around = (i, j) => { const xs = i & 1 ? [(i - 1) / 2] : [i / 2 - 1, i / 2], ys = j & 1 ? [(j - 1) / 2] : [j / 2 - 1, j / 2], o = []; for (const y of ys) for (const x of xs) o.push([x, y]); return o; };   /* 토막에 닿은 칸들 */
  for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) { frame[zi(i, j)] = around(i, j).every(([x, y]) => at(x, y)) ? 0 : 1; wx[zi(i, j)] = (i / 2 - 16) * 0.955 - (17 - j / 2) * 0.296; }

  /* ── 기획 · 연출: 길 → 방 → 벽 → 문 ── */
  const way = []; for (let k = 0; k + 1 < WAY.length; k++) { const p = [WAY[Math.max(0, k - 1)], WAY[k], WAY[k + 1], WAY[Math.min(WAY.length - 1, k + 2)]]; for (let i = 0; i < 18; i++) { const u = i / 18, f = (a, b, c, d) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); way.push([f(p[0][0], p[1][0], p[2][0], p[3][0]), f(p[0][1], p[1][1], p[2][1], p[3][1]), 0]); } } way.push([...WAY[WAY.length - 1], 0]);
  for (let k = 1; k < way.length; k++) way[k][2] = way[k - 1][2] + Math.hypot(way[k][0] - way[k - 1][0], way[k][1] - way[k - 1][1]); const LEN = way[way.length - 1][2]; way.forEach((p) => { p[2] /= LEN; });
  const spot = (s) => { let a = 0, b = way.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (way[m][2] > s) b = m; else a = m; } const u = cl((s - way[a][2]) / Math.max(1e-6, way[b][2] - way[a][2])); return [way[a][0] + (way[b][0] - way[a][0]) * u, way[a][1] + (way[b][1] - way[a][1]) * u]; };
  const PW = CW * PQ, PH = CH * PQ, path = f32(PW * PH * 4); for (let i = 0; i < PW * PH; i++) path[i * 4] = 2;
  for (let k = 1; k < way.length; k++) { const [ax, ay, as] = way[k - 1], [bx, by, bs] = way[k], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, m = 0.45; for (let y = Math.max(0, Math.floor((Math.min(ay, by) - m) * PQ)); y <= Math.min(PH - 1, (Math.max(ay, by) + m) * PQ); y++) for (let x = Math.max(0, Math.floor((Math.min(ax, bx) - m) * PQ)); x <= Math.min(PW - 1, (Math.max(ax, bx) + m) * PQ); x++) { const u = (x + 0.5) / PQ, v = (y + 0.5) / PQ, s = cl(((u - ax) * dx + (v - ay) * dy) / l2), ex = u - ax - dx * s, ey = v - ay - dy * s, d = Math.sqrt(ex * ex + ey * ey), o = (y * PW + x) * 4; if (d < path[o]) { path[o] = d; path[o + 1] = as + (bs - as) * s; } } }
  const room = new Int8Array(CW * CH).fill(-1), rm = (x, y) => (at(x, y) ? room[y * CW + x] : -1);
  PLAN.forEach(([x, y, w, h], k) => { for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) if (at(c, r) && room[r * CW + c] < 0) room[r * CW + c] = k; });
  for (let again = 1; again;) { again = 0; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (at(x, y) && room[y * CW + x] < 0) { const n = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].map(([a, b]) => rm(a, b)).find((v) => v >= 0); if (n !== undefined) { room[y * CW + x] = n; again = 1; } } }
  const kinds = PLAN.map((p) => p[4]); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (at(x, y) && room[y * CW + x] < 0) { const k = kinds.length, q = [[x, y]]; kinds.push([2, 1, 3][k % 3]); room[y * CW + x] = k; while (q.length) { const [a, b] = q.pop(); for (const [c, d] of [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]]) if (at(c, d) && room[d * CW + c] < 0) { room[d * CW + c] = k; q.push([c, d]); } } }   /* 어느 방에도 닿지 않는 토막은 저마다 방 하나 */
  const info = kinds.map((kind, k) => { let x0 = 99, x1 = -1, y0 = 99, y1 = -1, n = 0; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (rm(x, y) === k) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); n++; } return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2, h: (y1 - y0) / 2, n, kind, at: -1 }; });
  for (const p of way) { const k = rm(Math.floor(p[0]), Math.floor(p[1])); if (k >= 0 && info[k].at < 0) info[k].at = p[2]; }
  info.forEach((q, k) => { if (q.at < 0) q.at = k === 11 ? info[7].at + 0.05 : cl(0.42 + (q.x - 17) * 0.026 + (q.y - 12) * 0.008); });                                 /* 길이 닿지 않는 방은 멀수록 늦게 */
  const isDoor = new Set(); for (const [v, l, a, b] of DOORS) for (let k = a * 2 + 1; k <= b * 2 + 1; k++) isDoor.add(v ? zi(l * 2, k) : zi(k, l * 2));
  for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) {
    const z = zi(i, j); if (frame[z]) continue; const ks = around(i, j).map(([x, y]) => rm(x, y)), same = ks.every((k) => k === ks[0]);
    planId[z] = same ? ks[0] + 1 : 0; planAt[z] = Math.min(...ks.map((k) => info[k].at)); if (!same && !isDoor.has(z)) planH[z] = WALL;
  }
  info.forEach((q, k) => { if (q.kind === 0 && q.n > 11) { const i = Math.round(q.x * 2), j = Math.round(q.y * 2); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const z = zi(i + a, j + b); if (!frame[z] && planId[z] === k + 1) { planH[z] = 0.9; planId[z] = 101 + k; } } } });

  /* ── 그래픽 · 영상: 큰길을 내고 남은 칸을 건물로 묶는다 ── */
  const lot = new Int16Array(CW * CH).fill(-1), blocks = [], avenue = (x, y) => (((x === 4 || x === 9) && y > 4 && y < 27) || (x === 13 && y < 21) || (x === 20 && y > 9) ? 1 : 0) + ((y === 5 && x < 18) || (y === 10 && x < 17) || (y === 15 && x < 12) || (y === 20 && (x < 8 || x > 17)) || (y === 25 && x > 17) ? 2 : 0);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (at(x, y) && avenue(x, y)) lot[y * CW + x] = -2;
  const lay = (x, y, w, h, tall, kind) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (!at(x + a, y + b) || lot[(y + b) * CW + x + a] !== -1) return false; const k = blocks.length, d = ((x + w / 2 - 9) ** 2 + (y + h / 2 - 9) ** 2) / 90, v = rnd(); blocks.push({ x, y, w, h, top: tall ? Math.min(D - 0.35, 2.3 + 1.9 * Math.exp(-d) * (0.55 + 0.45 * rnd())) : 0.35 + 0.85 * rnd() * (0.6 + 0.4 * Math.exp(-d)), kind: tall ? kind : v < 0.8 ? 0 : 1, seed: rnd(), at: Math.sqrt(d) * 0.6 + rnd() * 0.5 }); for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) lot[(y + b) * CW + x + a] = k; return true; };
  for (const [x, y, w, h, kind] of TOWERS) lay(x, y, w, h, true, kind);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (at(x, y) && lot[y * CW + x] === -1) { const c = rnd(); for (const [w, h] of c < 0.22 ? [[2, 2], [2, 1], [1, 2], [1, 1]] : c < 0.42 ? [[2, 1], [1, 1]] : c < 0.62 ? [[1, 2], [1, 1]] : [[1, 1]]) if (lay(x, y, w, h, false)) break; }
  for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) {
    const z = zi(i, j); if (frame[z]) continue; const ks = around(i, j).map(([x, y]) => lot[y * CW + x]), same = ks.every((k) => k === ks[0]);
    if (same && ks[0] >= 0) { cityH[z] = blocks[ks[0]].top; cityId[z] = 200 + ks[0]; cityAt[z] = blocks[ks[0]].at; } else if (ks.some((k) => k === -2)) road[z] = Math.max(...around(i, j).map(([x, y]) => (lot[y * CW + x] === -2 ? avenue(x, y) : 0)));
  }

  /* ── 지도(텍스처) ── */
  const tex = (a, w, h, f, near, half) => { const t = new DataTexture(a, w, h, f, FloatType); t.magFilter = t.minFilter = near ? NearestFilter : LinearFilter; if (!near) t.internalFormat = f === RedFormat ? 'R16F' : 'RGBA16F'; t.needsUpdate = true; return t; };
  const zone = f32(NZ * 4), glow = f32(BW * BH), tZone = tex(zone, ZW, ZH, RGBAFormat, true), tGlow = tex(glow, BW, BH, RedFormat), tPath = tex(path, PW, PH, RGBAFormat);
  const roomA = f32(info.length * 8); info.forEach((q, k) => { roomA.set([q.x - 16, 17 - q.y, q.w, q.h], k * 4); roomA.set([q.kind, k * 1.7, 0, 0], (info.length + k) * 4); });
  const lotA = f32(blocks.length * 8); blocks.forEach((q, k) => { lotA.set([q.x, q.y, q.w, q.h], k * 4); lotA.set([q.kind, q.seed, (q.seed * 13.7) % 1, q.top], (blocks.length + k) * 4); });
  const tRoom = tex(roomA, info.length, 2, RGBAFormat, true), tLot = tex(lotA, blocks.length, 2, RGBAFormat, true);
  /* 방마다의 조명이 벽과 바닥에 닿는 모양 (벽은 막고 문으로는 샌다) */
  const shut = (gx, gy) => { const cx = Math.floor(gx), cy = Math.floor(gy); if (!at(cx, cy)) return true; const fx = gx - cx, fy = gy - cy, z = zi(cx * 2 + 1 - (fx < R) + (fx > 1 - R), cy * 2 + 1 - (fy < R) + (fy > 1 - R)); return !!frame[z] || planH[z] > 1.2; };
  const lamps = info.map(() => null), lampOf = (k) => {
    const q = info[k], S = 6, x0 = Math.max(0, Math.floor((q.x - q.w - S) * Q)), x1 = Math.min(BW, Math.ceil((q.x + q.w + S) * Q)), y0 = Math.max(0, Math.floor((q.y - q.h - S) * Q)), y1 = Math.min(BH, Math.ceil((q.y + q.h + S) * Q)), w = x1 - x0, a = f32(w * (y1 - y0)), hh = q.kind === 2 ? 0.7 : 1.3, P = [];
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (rm(x, y) === k) {
      const u = (x + 0.5 - q.x) / q.w, v = (y + 0.5 - q.y) / q.h;
      if (q.kind === 0) { if (Math.hypot(x + 0.5 - q.x, y + 0.5 - q.y) < Math.min(q.w, q.h) * 0.8) P.push([x + 0.5, y + 0.5, 1]); }
      else if (q.kind === 1) { if (rm(x, y - 1) !== k) P.push([x + 0.5, y + 0.2, 1]); }
      else if (q.kind === 2) { const e = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => rm(x + i, y + j) !== k); e.forEach(([i, j]) => [-0.34, 0, 0.34].forEach((m) => P.push([x + 0.5 + i * 0.40 + j * m, y + 0.5 + j * 0.40 + i * m, 1]))); }
      else if (q.kind === 3) P.push([x + 0.5, y + 0.5, 1]);
      else if (q.w > q.h ? Math.abs(v) * q.h < 0.55 : Math.abs(u) * q.w < 0.55) P.push([q.w > q.h ? x + 0.5 : q.x, q.w > q.h ? q.y : y + 0.5, 1]);
    }
    if (!P.length) P.push([q.x, q.y, 1]); const g = [1.9, 2.1, 1.5, 1.5, 1.9][q.kind] / Math.pow(P.length, q.kind === 2 ? 0.15 : 0.62);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const gx = (x + 0.5) / Q, gy = (y + 0.5) / Q, cx = Math.floor(gx), cy = Math.floor(gy); if (!at(cx, cy)) continue; const own = rm(cx, cy) === k; let s = 0;
      for (const [lx, ly] of P) { const dx = lx - gx, dy = ly - gy, d2 = dx * dx + dy * dy; if (d2 > S * S * 1.3) continue; let v = 1; if (!own) for (let n = Math.ceil(Math.sqrt(d2) / 0.17), i = 1; i < n; i++) if (shut(gx + dx * i / n, gy + dy * i / n)) { v = 0; break; } if (v) s += hh * hh * hh / Math.pow(d2 + hh * hh, 1.5); }
      a[(y - y0) * w + x - x0] = s * g;
    }
    return { x0, y0, w, h: y1 - y0, a };
  };
  /* 거리에서 번지는 빛 */
  const street = f32(BW * BH); for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) street[y * BW + x] = lot[Math.floor(y / Q) * CW + Math.floor(x / Q)] === -2 ? 1 : 0;
  const line = f32(Math.max(BW, BH)), soft = (o, n, step) => { const r = 4; let v = 0; for (let i = 0; i < n; i++) line[i] = street[o + i * step]; for (let i = 0; i < r; i++) v += line[i]; for (let i = 0; i < n; i++) { if (i + r < n) v += line[i + r]; if (i > r) v -= line[i - r - 1]; street[o + i * step] = v / (2 * r + 1); } };
  for (let k = 0; k < 2; k++) { for (let y = 0; y < BH; y++) soft(y * BW, BW, 1); for (let x = 0; x < BW; x++) soft(x, BH, BW); }
  const form = f32(NZ * 4); for (let z = 0; z < NZ; z++) form.set(frame[z] ? [D, D, D, 1] : [0, planH[z], cityH[z], 0], z * 4);
  const tForm = tex(form, ZW, ZH, RGBAFormat, true), sky = new WebGLRenderTarget(CW * 8, CH * 8, { type: HalfFloatType, depthBuffer: false }), VS2 = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', skyMat = new ShaderMaterial({ vertexShader: VS2, fragmentShader: BAKE_FS, uniforms: { tForm: { value: tForm } }, depthTest: false, depthWrite: false }), quad = new Mesh(new PlaneGeometry(2, 2), skyMat), flat = new Scene(); quad.frustumCulled = false; flat.add(quad);
  /* 물결: 로고 모양의 물그릇에서 파동을 그대로 계산한다 (벽에 닿으면 되돌아온다). 칸마다 SQ × SQ 눈금 */
  const SQ = tier > 0 ? 8 : 6, SW = CW * SQ, SH = CH * SQ, wet = [], wh = f32(SW * SH), wv = f32(SW * SH), wg = f32(SW * SH * 2); for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (at(Math.floor(x / SQ), Math.floor(y / SQ))) wet.push(y * SW + x);
  const nW = wet.length, wI = Int32Array.from(wet), wN = new Int32Array(nW * 4); wet.forEach((i, k) => { const x = i % SW, y = (i - x) / SW, f = (a, b) => (at(Math.floor(a / SQ), Math.floor(b / SQ)) ? b * SW + a : i); wN.set([f(x - 1, y), f(x + 1, y), f(x, y - 1), f(x, y + 1)], k * 4); });
  const tSea = new DataTexture(wg, SW, SH, RGFormat, FloatType); tSea.internalFormat = 'RG16F'; tSea.magFilter = tSea.minFilter = LinearFilter; tSea.needsUpdate = true;
  function drop(x, y, r, a){ for (let j = Math.max(0, Math.floor((y - r * 2.5) * SQ)); j < Math.min(SH, (y + r * 2.5) * SQ); j++) for (let i = Math.max(0, Math.floor((x - r * 2.5) * SQ)); i < Math.min(SW, (x + r * 2.5) * SQ); i++) { const u = (i + 0.5) / SQ - x, v = (j + 0.5) / SQ - y, q = (u * u + v * v) / (r * r); wv[j * SW + i] -= a * (1 - q) * Math.exp(-q); } }
  function ripple(dt){ const n = Math.max(1, Math.round(dt * 120)), h = dt / n, k = (WAVE * SQ) ** 2 * h, f = Math.exp(-h * 0.75); for (let s = 0; s < n; s++) { for (let i = 0, j = 0; i < nW; i++, j += 4) { const c = wI[i]; wv[c] = (wv[c] + k * (wh[wN[j]] + wh[wN[j + 1]] + wh[wN[j + 2]] + wh[wN[j + 3]] - 4 * wh[c])) * f; } for (let i = 0; i < nW; i++) { const c = wI[i]; wh[c] += wv[c] * h; } } }
  function calm(){ wh.fill(0); wv.fill(0); beat = 0; }
  let beat = 0;
  const bake = (mat, to) => { const rt = renderer.getRenderTarget(); quad.material = mat; renderer.setRenderTarget(to); renderer.render(flat, cam); renderer.setRenderTarget(rt); };

  /* ── 그릴 것 ── */
  const U = { tZone: { value: tZone }, tForm: { value: tForm }, tBake: { value: sky.texture }, tGlow: { value: tGlow }, tRoom: { value: tRoom }, tPath: { value: tPath }, tSea: { value: tSea }, uEye: { value: new Vector3() }, uSun: { value: new Vector3() }, uPt: { value: new Vector4() }, uWipe: { value: [-99, -99] }, uWalk: { value: [0, 0] }, uPx: { value: 1e-3 }, uT: { value: 0 }, uDay: { value: 1 }, uLamp: { value: 0 }, uRim: { value: 0.395 }, uFade: { value: 1 }, uSea: { value: 0 }, uPool: { value: -D }, uBar: { value: [0, 0] }, uLid: { value: 0 } };
  const scene = new Scene(), house = new Group(), cam = new PerspectiveCamera(), inv = new Matrix4(), piv = new Vector3(), mats = [skyMat], geos = [quad.geometry]; scene.add(house);
  const add = (g, m, o = 0, to = house) => { const q = new Mesh(g, m); q.frustumCulled = false; q.renderOrder = o; to.add(q); mats.push(m); geos.push(g); return q; };
  const runs = []; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (at(x, y)) { const a = x; while (at(x, y)) x++; runs.push((a + x) / 2 - 16, 16.5 - y, (x - a) / 2, 0.5); }
  const fg = new InstancedBufferGeometry(), pl = new PlaneGeometry(1, 1); fg.setAttribute('position', pl.getAttribute('position')); fg.setIndex(pl.getIndex()); fg.instanceCount = runs.length / 4; fg.setAttribute('aBox', new InstancedBufferAttribute(new Float32Array(runs), 4));
  const box = [0, 1, 2, 3].map((WHO) => add(fg, new ShaderMaterial({ vertexShader: BOX_VS, fragmentShader: BOX_FS, uniforms: WHO === 1 ? { ...U, tRoom: { value: tLot } } : U, defines: { WHO, SS: tier > 1 ? 2 : 1, NS: 26, NL: tier > 0 ? 34 : 20, NF: tier > 0 ? 22 : 14 } })));
  const seg = [], tones = []; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (at(x, y)) for (const [dx, dy, a, b, c, d, t] of [[0, -1, x, y, x + 1, y, 0.50], [-1, 0, x, y + 1, x, y, 0.30], [1, 0, x + 1, y, x + 1, y + 1, 0.115], [0, 1, x + 1, y + 1, x, y + 1, 0.085]]) if (!at(x + dx, y + dy)) { seg.push(a - 16, 17 - b, c - 16, 17 - d); tones.push(t); }
  const sg = new InstancedBufferGeometry(); sg.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); sg.setIndex([0, 1, 2, 0, 2, 3]); sg.instanceCount = tones.length; sg.setAttribute('aSeg', new InstancedBufferAttribute(new Float32Array(seg), 4)); sg.setAttribute('aTone', new InstancedBufferAttribute(new Float32Array(tones), 1));
  add(sg, new ShaderMaterial({ vertexShader: SIDE_VS, fragmentShader: SIDE_FS, uniforms: { uFade: U.uFade } }));
  let paper = null; if (shade) { const g = new PlaneGeometry(shade.w, shade.h); g.translate(shade.w / 2 - 26, 25 - shade.h / 2, PAPER); paper = add(g, new ShaderMaterial({ vertexShader: SHADE_VS, fragmentShader: SHADE_FS, uniforms: { tShade: { value: shade.tex }, uK: { value: 0.52 } }, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor }), -1, scene); }
  bake(skyMat, sky);

  /* ── 공: 판이 기운 쪽으로 구른다 (반지름만큼 벽에서 떨어지고, 서로 밀어낸다) ── */
  const balls = [], tile = f32(CW * CH), free = (x, y, r) => { for (let b = Math.floor(y - r - 1); b <= y + r + 1; b++) for (let a = Math.floor(x - r - 1); a <= x + r + 1; a++) if (!at(a, b)) { const u = x - Math.max(a, Math.min(a + 1, x)), v = y - Math.max(b, Math.min(b + 1, y)); if (u * u + v * v < (r + R) * (r + R)) return false; } return balls.every((q) => (q.x - x) ** 2 + (q.y - y) ** 2 > (q.r + r) ** 2); };
  for (const [r, n] of tier > 0 ? [[1.75, 1], [1.3, 3], [0.95, 8], [0.68, 18], [0.42, 22]] : [[1.75, 1], [1.3, 2], [0.95, 6], [0.68, 12], [0.42, 12]]) for (let k = 0, t = 0; k < n && t < 4000; t++) { const x = rnd() * CW, y = rnd() * CH; if (free(x, y, r)) { balls.push({ x, y, x0: x, y0: y, u: 0, v: 0, r, q: [0, 0, 0, 1], at: rnd() * 0.4 }); k++; } }
  const nB = balls.length, bG = new InstancedBufferGeometry(), aBall = new InstancedBufferAttribute(f32(nB * 4), 4), aSpin = new InstancedBufferAttribute(f32(nB * 4), 4); bG.setAttribute('position', pl.getAttribute('position')); bG.setIndex(pl.getIndex()); bG.instanceCount = nB; bG.setAttribute('aBall', aBall); bG.setAttribute('aSpin', aSpin);
  const ballMat = (d) => new ShaderMaterial({ vertexShader: BALL_VS, fragmentShader: BALL_FS, uniforms: U, defines: { NS: 26, NL: tier > 0 ? 12 : 8, ...d }, transparent: true, premultipliedAlpha: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, depthTest: false, depthWrite: false });
  const shades = add(bG, ballMat({ BIG: '2.6', SHADOW: 1 }), 1), marbles = add(bG, ballMat({ BIG: '1.25' }), 2);
  function rack(){ for (const b of balls) { b.x = b.x0; b.y = b.y0; b.u = b.v = 0; b.q = [0, 0, 0, 1]; } tile.fill(0); }
  function roll(dt, ax, ay, glowing){
    const n = Math.max(1, Math.ceil(dt / 0.007)), h = dt / n, fr = Math.exp(-h * 0.55);
    for (let s = 0; s < n; s++) {
      for (const b of balls) { b.u = (b.u + ax * h) * fr; b.v = (b.v + ay * h) * fr; b.x += b.u * h; b.y += b.v * h; }
      for (let i = 0; i < nB; i++) for (let j = i + 1, a = balls[i]; j < nB; j++) { const b = balls[j], dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= m * m || d2 < 1e-9) continue; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, wa = b.r ** 3 / (a.r ** 3 + b.r ** 3), o = m - d, vn = (b.u - a.u) * nx + (b.v - a.v) * ny; a.x -= nx * o * wa; a.y -= ny * o * wa; b.x += nx * o * (1 - wa); b.y += ny * o * (1 - wa); if (vn < 0) { const k = 1.25 * vn; a.u += k * nx * wa; a.v += k * ny * wa; b.u -= k * nx * (1 - wa); b.v -= k * ny * (1 - wa); } }
      for (const b of balls) for (let y = Math.floor(b.y - b.r - 1), y1 = b.y + b.r + 1; y <= y1; y++) for (let x = Math.floor(b.x - b.r - 1), x1 = b.x + b.r + 1; x <= x1; x++) if (!at(x, y)) { const dx = b.x - Math.max(x, Math.min(x + 1, b.x)), dy = b.y - Math.max(y, Math.min(y + 1, b.y)), d2 = dx * dx + dy * dy, m = b.r + R; if (d2 >= m * m || d2 < 1e-9) continue; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, vn = b.u * nx + b.v * ny; b.x += nx * (m - d); b.y += ny * (m - d); if (vn < 0) { b.u -= 1.25 * vn * nx; b.v -= 1.25 * vn * ny; } }
    }
    for (const b of balls) {                                                                     /* 굴러간 만큼 돌린다 (아래로 갈수록 y 가 커지는 칸 좌표 → 건물 좌표) */
      const vx = b.u, vy = -b.v, sp = Math.hypot(vx, vy); if (sp > 1e-3) { const a = -sp * dt / b.r / 2, k = Math.sin(a) / sp, q = [vy * -k, vx * k, 0, Math.cos(a)], [x, y, z, w] = b.q; b.q = [x * q[3] + w * q[0] + y * q[2] - z * q[1], y * q[3] + w * q[1] + z * q[0] - x * q[2], z * q[3] + w * q[2] + x * q[1] - y * q[0], w * q[3] - x * q[0] - y * q[1] - z * q[2]]; const l = Math.hypot(...b.q); b.q = b.q.map((v) => v / l); }
      if (glowing) { const w = b.r * 0.30; for (let y = Math.floor(b.y - w); y <= b.y + w; y++) for (let x = Math.floor(b.x - w); x <= b.x + w; x++) if (at(x, y)) tile[y * CW + x] = 1; }
    }
    const f = Math.exp(-dt * 2.6); for (let i = 0; i < tile.length; i++) tile[i] *= tile[i] < 0.006 ? 0 : f;
  }
  const lean = (u) => { const k = ss(0.6, 1.2, u); return [0.20 * Math.sin(u * 1.5 + 0.4) * k, 0.17 * Math.cos(u * 1.15) * k]; };                                         /* [좌우, 앞뒤] 라디안 */
  const KS = 13, kern = f32((KS * 2 + 1) ** 2); for (let y = -KS; y <= KS; y++) for (let x = -KS; x <= KS; x++) { const d2 = (x * x + y * y) / (Q * Q); kern[(y + KS) * (KS * 2 + 1) + x + KS] = 0.34 * Math.pow(1 / (1 + d2 * 0.9), 1.5) * cl(4 - Math.sqrt(x * x + y * y) / KS * 4); }

  /* ── 지금 모습 ── s: q 진로(0–3, 없으면 -1) · tau 그 진로가 들어선 뒤 흐른 시간 · out 물러나기 시작한 뒤 흐른 시간(아니면 -1) · open 뚜껑이 내려간 정도(0 = 민짜 로고, 1 = 빈 상자) · t */
  let who = 0;
  function pose(s){
    const q = s.q, u = s.tau, o = s.out, gone = o < 0 ? 0 : ss(0.08, AWAY, o), night = q < 0 ? 0 : ss(...[[1.45, 1.95], [0, 0.01], [1.05, 1.5], [1.05, 1.6]][q], u) * (o < 0 ? 1 : 1 - ss(0, 0.30, o)), lid = s.open < 0.9999; who = Math.max(0, q); glow.fill(0); U.uT.value = s.t;
    U.uSun.value.set(-0.44, 0.58, q === 1 ? 0.95 : 0.95 - 0.68 * (o < 0 ? night : 0)).normalize(); U.uLid.value = lid ? 1 : 0;
    U.uDay.value = q === 1 ? 1 : 1 - night; U.uLamp.value = q === 1 ? 0 : night; U.uWipe.value = [q === 1 ? -21 + 42 * ss(0, 1, (u - 1.45) / 1.25) : -99, q === 1 && o >= 0 ? -21 + 42 * ss(0, 1, o / 0.42) : -99];
    const walk = q === 0 ? ss(0, 1, 0.12 + (u - 1.75) / 3.1 * 0.88) * (u > 1.7 ? 1 : 0) : 0, lit = (k) => ss(0, 0.055, walk - info[k].at + 0.012); if (q === 0) { const p = spot(walk); U.uPt.value.set(p[0] - 16, 17 - p[1], -D + 0.95, night); U.uWalk.value = [cl((u - 0.5) / 0.95), walk]; } else U.uPt.value.w = 0;
    for (let z = 0; z < NZ; z++) {
      const m = z * 4; if (frame[z]) { zone[m] = D; zone[m + 1] = 0; continue; } let h = 0, id = 0, e = 0, a = 0;
      if (q === 0) { h = planH[z] * out3((u - 0.1 - planAt[z] * 0.75) / 0.6) * (1 - gone); id = planId[z]; const k = id > 100 ? id - 101 : id - 1; a = k >= 0 ? lit(k) * (k > 11 ? 0.7 : 1) : 0; }
      else if (q === 1) { h = cityH[z] * out3((u - 0.1 - cityAt[z] * 0.32) / 0.75) * (o < 0 ? 1 : 1 - ss(0.06, 0.34, o - 0.11 * (wx[z] + 18) / 36)); id = cityId[z]; e = road[z]; a = 1; }
      else if (q === 2) { const i = z % ZW, j = (z - i) / ZW; if (i & 1 && j & 1) { e = tile[(j - 1) / 2 * CW + (i - 1) / 2]; h = 0.14 * ss(0, 0.5, u) * (1 - gone) * (1 - 0.8 * e); a = 1; } }
      if (lid) h = Math.max(h, lidAt(z, s.open));
      zone[m] = h; zone[m + 1] = id; zone[m + 2] = e; zone[m + 3] = a;
    }
    if (q === 0 && night > 0.003) info.forEach((r, k) => { const v = r.n ? lit(k) * (k > 11 ? 0.62 : 1) : 0; if (v < 0.004) return; const l = lamps[k] || (lamps[k] = lampOf(k)); for (let y = 0; y < l.h; y++) for (let x = 0, i = y * l.w, g = (y + l.y0) * BW + l.x0; x < l.w; x++) glow[g + x] += v * l.a[i + x]; });
    if (q === 1) glow.set(street);
    if (q === 3) {                                                                               /* 물: 차오르고, 박자마다 울린다 */
      U.uSea.value = ss(0, 1, (u - 0.05) / 1.15) * (1 - gone); U.uPool.value = -D + (D - 1.25) * U.uSea.value; const b = (u - BEAT0) / BEAT, e = b < 3 ? 0 : Math.exp(-(b % 1) * 2.2); U.uBar.value = [u - 1.4, (0.86 + 0.34 * e) * (o < 0 ? 1 : 1 - ss(0, 0.26, o))];
      for (let i = 0, j = 0; i < nW; i++, j += 4) { const c = wI[i], x = c % SW, y = (c - x) / SW, X = x / SQ, Y = y / SQ, w = 0.030 * night; wg[c * 2] = (wh[wN[j + 1]] - wh[wN[j]]) * SQ / 2 + w * Math.cos(X * 0.42 + Y * 0.31 + s.t * 0.9); wg[c * 2 + 1] = (wh[wN[j + 2]] - wh[wN[j + 3]]) * SQ / 2 + w * Math.sin(X * 0.36 - Y * 0.27 - s.t * 0.7); } tSea.needsUpdate = true;
    }
    shades.visible = marbles.visible = q === 2;
    if (q === 2) {
      const e = [U.uEye.value.x + 16, 17 - U.uEye.value.y, U.uEye.value.z + D], ord = balls.map((b, i) => [i, (b.x - e[0]) ** 2 + (b.y - e[1]) ** 2 + (b.r - e[2]) ** 2]).sort((a, b) => b[1] - a[1]);
      ord.forEach(([i], k) => { const b = balls[i], g = out3((u - 0.15 - b.at) / 0.5) * (1 - gone); aBall.setXYZW(k, b.x - 16, 17 - b.y, -D + 0.1 + b.r * (2 * g - 1), b.r); aSpin.setXYZW(k, ...b.q); }); aBall.needsUpdate = aSpin.needsUpdate = true;
      for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const v = tile[y * CW + x]; if (v < 0.02) continue; const cx = x * Q + 2, cy = y * Q + 2; for (let j = Math.max(-KS, -cy); j <= KS && cy + j < BH; j++) for (let i = Math.max(-KS, -cx), g = (cy + j) * BW + cx, k = (j + KS) * (KS * 2 + 1) + KS; i <= KS && cx + i < BW; i++) glow[g + i] += v * kern[k + i]; }
    }
    tZone.needsUpdate = tGlow.needsUpdate = true;
  }
  const lidD = f32(NZ); for (let z = 0; z < NZ; z++) { const i = z % ZW, j = (z - i) / ZW; lidD[z] = cl(Math.hypot((i | 1) / 2 - 7, (j | 1) / 2 - 9) / 27); }                              /* 뚜껑은 몸통 한가운데에서 바깥으로 내려간다 (칸과 띠가 함께) */
  function lidAt(z, k){ const x = cl(k * 1.75 - lidD[z] * 0.75); return D * (1 - x * x * x * (x * (6 * x - 15) + 10)); }
  let ready = 0, lampK = 0; const parts = [...house.children, ...(paper ? [paper] : [])];
  return {
    span: SPAN, away: AWAY, front: FRONT, blocks, balls, lean, drop,
    /* 진로 q 가 들어선다 · 그 진로의 u 초로 건너뛴다 (움직임 줄이기 · 검수. 공과 물결은 처음부터 거기까지 굴려 본다) */
    start(q){ if (q === 2) rack(); if (q === 3) calm(); },
    settle(q, u){ this.start(q); for (let a = 0; a < u && q > 1; a += 1 / 60) if (q === 2) { const [x, y] = lean(a); this.tilt(1 / 60, x, y, a); } else this.sway(1 / 60, a); },
    tilt(dt, x, y, u){ roll(dt, x * 34, y * 34, u > 1.05); },
    /* 물결을 dt 초 앞으로. u 는 이 진로가 들어선 뒤 흐른 시간 — 박자가 되면 저절로 한 방울씩 떨어진다 */
    sway(dt, u){ while (u >= BEAT0 + beat * BEAT) { for (const [x, y, r, a] of BEATS[beat < BEATS.length ? beat : 3 + (beat - 3) % (BEATS.length - 3)]) drop(x, y, r, a); beat++; } ripple(dt); },
    /* 처음 그릴 때 준비가 필요한 것(셰이더 · 방마다의 불빛)을 쉬는 동안 하나씩. 다 했으면 false */
    warm(){
      if (ready < parts.length) { const m = parts[ready++], auto = renderer.autoClear; for (const c of parts) c.visible = c === m; renderer.autoClear = false; renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); this.show({ k: 10, cx: 0, cy: 0, vx: 0, vy: 0, f: 1000, rx: 0, ry: 0, view: [32, 32] }); renderer.setScissorTest(false); renderer.autoClear = auto; for (const c of parts) c.visible = true; return true; }
      while (lampK < info.length && (!info[lampK].n || lamps[lampK])) lampK++; if (lampK < info.length) { lamps[lampK] = lampOf(lampK); lampK++; return true; } return false;
    },
    /* st: k 한 칸의 px · cx, cy 상자 가운데의 자리 · vx, vy 눈이 마주 보는 자리(소실점) · f 눈까지의 거리(px) · rx, ry 기울기 · shade 종이의 그림자 · view 화면 [너비, 높이] + pose 의 s */
    draw(st){ pose(st); box.forEach((b, k) => { b.visible = k === who; }); this.show(st); },
    show(st){
      const W = st.view[0], H = st.view[1], ez = st.f / st.k; cam.position.set((st.vx - st.cx) / st.k, (st.cy - st.vy) / st.k, ez);
      const near = Math.max(0.02, ez * 0.12), far = ez + 40; cam.projectionMatrix.set(2 * st.f / W, 0, 1 - 2 * st.vx / W, 0, 0, 2 * st.f / H, 2 * st.vy / H - 1, 0, 0, 0, -(far + near) / (far - near), -2 * far * near / (far - near), 0, 0, -1, 0);
      house.rotation.set(st.rx || 0, st.ry || 0, 0); house.position.set(1, 0, -FRONT).sub(piv.set(1, 0, -FRONT).applyEuler(house.rotation)); house.updateMatrixWorld(true); U.uFade.value = st.fade === undefined ? 1 : st.fade; U.uEye.value.copy(cam.position).applyMatrix4(inv.copy(house.matrixWorld).invert()); U.uPx.value = 1 / (st.f * renderer.getPixelRatio()); if (paper) paper.material.uniforms.uK.value = 0.52 * (st.shade === undefined ? 1 : st.shade) * U.uFade.value; renderer.render(scene, cam);
    },
    dispose(){ for (const x of [tZone, tForm, tPath, sky, tSea, tGlow, tRoom, tLot, ...mats, ...geos]) x.dispose(); }
  };
}
