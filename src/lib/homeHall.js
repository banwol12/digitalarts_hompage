/* 01 ④ 창작 스튜디오 — 디지털아트페스티벌의 전시장 (2026-12-30).
   로고의 칸 526개를 크고 작은 전시실 100개로 나누고, 방마다 작품이 하나씩 돌아간다: 인스톨레이션 · 게임 · 미디어아트 · 애니메이션 · 미디어 퍼포먼스 (페스티벌 사이트의 다섯 갈래).
   연도도 주제도 적지 않아 해가 바뀌어도 고칠 것이 없다. 언제 어디에서 바라보는지는 home.js 의 hallRun 이 정하고, 여기서는 그린다:
     방 — 앞면은 사각형 한 장이고, 그 안쪽은 화면의 점마다 시선을 방 안으로 쏘아 벽 · 바닥 · 작품에 닿는 곳의 빛을 계산한다. 그래서 옆에서 보면 방 안이 정말 비껴 보이고, 아무리 다가가도 번지지 않는다.
     빛 — 작품이 곧 조명이다: 빛나는 것에서 나온 빛이 벽과 바닥에 닿고, 반들거리는 바닥에 한 번 비친다.
     굵기 — 가는 선은 화면 한 점의 크기를 재서 그보다 가늘어지지 않게 그리고, 그만큼 어둡게 한다. 방이 손톱만 하게 보여도 선이 끊기거나 지글거리지 않는다.
   눈금: 로고의 칸. 건물의 앞면이 z = 0, x 오른쪽 · y 위 · z 객석 쪽. 로고의 한가운데가 원점 */
import {
  BufferAttribute, CustomBlending, DataTexture, FloatType, Group, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter,
  Matrix4, Mesh, NearestFilter, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, RGBAFormat, RedFormat, Scene, ShaderMaterial, UnsignedByteType, Vector3
} from 'three';

/* 방: [왼쪽, 위, 너비, 높이, 작품] (로고의 32 × 34 칸에서). 큰 방에는 볼 것이 많은 작품, 작은 방에는 한눈에 읽히는 작품, 붙은 방끼리는 겹치지 않게 */
export const ROOMS = [
  [3, 12, 6, 4, 10], [4, 6, 5, 4, 4], [11, 5, 5, 4, 3], [3, 19, 4, 5, 5], [13, 9, 4, 5, 2], [18, 3, 4, 4, 8], [19, 19, 4, 4, 6], [9, 2, 5, 3, 1], [0, 16, 5, 3, 13], [9, 14, 3, 5, 14],
  [29, 16, 3, 5, 7], [21, 24, 4, 3, 0], [14, 2, 4, 3, 12], [0, 12, 3, 4, 11], [25, 8, 3, 4, 15], [5, 16, 3, 3, 16], [19, 16, 3, 3, 4], [11, 30, 3, 3, 15], [1, 9, 3, 3, 7], [3, 24, 3, 3, 0],
  [9, 8, 2, 5, 17], [24, 12, 2, 5, 14], [1, 19, 2, 5, 2], [4, 10, 5, 2, 9], [14, 14, 2, 4, 11], [20, 30, 3, 2, 3], [29, 14, 3, 2, 13], [6, 4, 3, 2, 16], [20, 13, 2, 3, 17], [9, 19, 2, 3, 12],
  [13, 22, 2, 3, 8], [9, 5, 2, 3, 2], [18, 17, 1, 4, 8], [19, 7, 1, 4, 7], [23, 4, 1, 4, 11], [22, 9, 1, 4, 12], [27, 12, 1, 4, 11], [30, 21, 1, 4, 8], [30, 10, 1, 4, 17], [16, 5, 1, 4, 5],
  [14, 25, 2, 2, 2], [11, 9, 2, 2, 5], [26, 5, 1, 3, 7], [18, 26, 1, 3, 11], [9, 22, 1, 3, 8], [28, 10, 1, 3, 8], [25, 25, 1, 3, 4], [25, 17, 1, 3, 12], [21, 32, 3, 1, 9], [19, 29, 3, 1, 13],
  [14, 1, 3, 1, 13], [20, 23, 3, 1, 16], [18, 2, 3, 1, 13], [9, 13, 3, 1, 3], [12, 33, 3, 1, 16], [6, 28, 1, 2, 7], [26, 19, 1, 2, 5], [7, 29, 1, 2, 11], [6, 24, 1, 2, 4], [20, 7, 1, 2, 4],
  [3, 7, 1, 2, 12], [8, 16, 1, 2, 7], [28, 26, 1, 2, 0], [23, 2, 1, 2, 4], [10, 24, 1, 2, 4], [21, 11, 1, 2, 11], [23, 8, 1, 2, 0], [7, 25, 1, 2, 17], [0, 19, 1, 2, 17], [15, 21, 1, 2, 7],
  [24, 27, 1, 2, 12], [29, 24, 1, 2, 4], [2, 24, 1, 2, 4], [5, 27, 1, 2, 12], [23, 22, 1, 2, 11], [22, 0, 1, 2, 17], [7, 3, 2, 1, 15], [12, 1, 2, 1, 9], [23, 27, 1, 1, 15], [5, 5, 1, 1, 0],
  [20, 24, 1, 1, 4], [23, 31, 1, 1, 7], [15, 27, 1, 1, 0], [27, 28, 1, 1, 3], [31, 13, 1, 1, 5], [14, 21, 1, 1, 15], [28, 21, 1, 1, 15], [12, 11, 1, 1, 12], [4, 27, 1, 1, 3], [19, 28, 1, 1, 17],
  [27, 7, 1, 1, 3], [31, 21, 1, 1, 15], [14, 18, 1, 1, 3], [17, 5, 1, 1, 15], [21, 7, 1, 1, 15], [18, 7, 1, 1, 0], [2, 8, 1, 1, 3], [8, 30, 1, 1, 5], [16, 28, 1, 1, 15], [14, 32, 1, 1, 4]
];
/* 작품의 갈래: 0 인스톨레이션 · 1 게임 · 2 미디어아트 · 3 애니메이션 · 4 미디어 퍼포먼스 (작품 번호 순서, 아래 WORK) */
export const KIND = [0, 2, 1, 3, 4, 0, 0, 0, 0, 0, 2, 2, 2, 4, 4, 1, 3, 0];
const DEEP = 5.2, PAPER = -6.3, RIM = 0.085;                          /* 건물의 두께 · 뒤쪽 벽(종이)까지 · 방과 방 사이 벽의 반 */

const VARY = /* glsl */`flat varying vec4 vBox, vInf, vDyn; varying vec3 vP;`;
const ROOM_VS = /* glsl */`
attribute vec4 aBox, aInf; uniform sampler2D tDyn;
${VARY}
void main(){
  vBox = aBox; vInf = aInf; vDyn = texelFetch(tDyn, ivec2(int(aInf.x + 0.5), 0), 0);
  vP = vec3(position.xy * 2.0 * (aBox.zw + 0.004) * step(${(PAPER + 0.02).toFixed(2)}, vDyn.x), vDyn.x);          /* 아직 종이에서 솟지 않은 방은 접어 둔다 */
  gl_Position = projectionMatrix * modelViewMatrix * vec4(aBox.xy + vP.xy, vP.z, 1.0);
}`;
const HEAD = /* glsl */`
#define PI 3.14159265
uniform float uT, uPx, uDay; uniform vec3 uEye; uniform sampler2D tLogo;
${VARY}
float gL;                                                                                     /* 눈에서 방 입구까지 (방의 눈금: 짧은 변의 반이 1) */
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
/* 시선과 선분: (가장 가까운 거리, 시선 위의 자리, 선분 위의 자리) */
vec3 rseg(vec3 ro, vec3 rd, vec3 a, vec3 b){ vec3 u = b - a, w = ro - a; float uu = dot(u, u), ud = dot(u, rd), uw = dot(u, w), dw = dot(rd, w), s = clamp((uw - ud * dw) / max(uu - ud * ud, 1e-5), 0.0, 1.0), t = max(dot(a + u * s - ro, rd), 0.0); s = clamp(dot(ro + rd * t - a, u) / uu, 0.0, 1.0); return vec3(length(ro + rd * t - (a + u * s)), t, s); }
float lit(vec3 P, vec3 n, vec3 L, float r){ vec3 d = L - P; float q = dot(d, d); return max(dot(n, d), 0.0) * inversesqrt(q + 1e-4) / (q + r); }   /* 점 조명 하나가 벽에 닿는 만큼 */
float foot(float T){ return (gL + T) * uPx; }                                                 /* 그 거리에서 화면 한 점의 크기 */
float line(float d, float w, float f){ float q = max(w, f * 0.75); return w / q * smoothstep(q + f * 0.5, q - f * 0.5, d); }   /* 반너비 w 인 선 */
float fill(float d, float f){ return clamp(0.5 - d / f, 0.0, 1.0); }                            /* 안쪽(d < 0) 을 채운다 */
float mark(vec2 g, float f){ vec2 p = g - 0.5, i = floor(p), e = clamp((p - i - 0.5) / max(f, 1e-3) + 0.5, 0.0, 1.0); return textureLod(tLogo, (i + e + 0.5 + vec2(16.0, 15.0)) / 64.0, max(0.0, log2(max(f, 1e-3)))).r; }   /* 로고 (칸 자리 g, 한 점의 크기 f): 크게 보면 모서리가 또렷하고 작게 보면 고르게 뭉친다 */
float tone(float x){ x = max(x, 0.0); return 1.0 - exp(-(x * 0.55 + 1.5 * x * x / (x + 0.55))); }   /* 밝은 데는 눌러서 희게 */
`;
/* 작품. 방은 가로 ±A, 세로 ±B, 깊이 D. 되돌림: 벽과 바닥에 닿은 빛, E 는 스스로 내는 빛 */
const WORK = /* glsl */`
float work(vec3 ro, vec3 rd, float A, float B, float D, float sd, float t, out vec3 P, out vec3 n, out float E){
  vec3 tt = max((vec3(-A, -B, -D) - ro) / rd, (vec3(A, B, 0.0) - ro) / rd); float T = min(tt.x, min(tt.y, tt.z)); bool bk = T == tt.z; P = ro + rd * T; E = 0.0;
  if (bk && rd.z > 0.0) { n = vec3(0.0, 0.0, -1.0); return 0.0; }
  n = bk ? vec3(0.0, 0.0, 1.0) : T == tt.x ? vec3(-sign(rd.x), 0.0, 0.0) : vec3(0.0, -sign(rd.y), 0.0);
  vec3 d3 = vec3(A - abs(P.x), B - abs(P.y), D + P.z), w3 = mix(vec3(0.5), vec3(1.0), smoothstep(vec3(0.0), vec3(0.7), d3)); float ao = (n.x != 0.0 ? 1.0 : w3.x) * (n.y != 0.0 ? 1.0 : w3.y) * (n.z != 0.0 ? 1.0 : w3.z);
  float alb = n.y > 0.0 ? 0.20 : 0.40, L = 0.0, amb = 0.022, open = 1.0, f = foot(T); vec2 q = P.xy;   /* open: 앞에 선 것에 가리지 않은 만큼 */
#if W == 0                                                                                      /* 가려진 빛: 검은 원반 뒤의 조명 */
  float R = 0.58 + 0.015 * sin(t * 0.8 + sd), z = -D * 0.62, t1 = (z - ro.z) / rd.z, r = length((ro + rd * t1).xy);
  L = 1.5 * lit(P, n, vec3(0.0, 0.0, z - 0.22), 0.10) + 0.5 * lit(P, n, vec3(0.0, R, z), 0.3) + 0.5 * lit(P, n, vec3(0.0, -R, z), 0.3);
  if (t1 > 0.0 && t1 < T) { float k = fill(r - R, 1.4 * foot(t1)); open = 1.0 - k; E = mix(1.1 * exp(-max(r - R, 0.0) * 16.0) + 0.28 * exp(-max(r - R, 0.0) * 3.5), 0.004 + 1.5 * smoothstep(0.035, 0.0, R - r), k); }
#elif W == 1                                                                                    /* 몰입형 영상: 벽과 바닥을 한 폭으로 덮고 흐르는 빛의 결 */
  vec3 u = P * vec3(1.0, 1.0, 0.8) + vec3(sd, sd * 0.3, 0.0); for (int i = 1; i < 4; i++) { float k = float(i); u += 0.42 / k * sin(u.yzx * 1.5 * k + t * (0.20 + 0.05 * k) + k * 1.7); }
  float s = 0.5 + 0.5 * sin(2.1 * u.x + 2.9 * u.y + 1.2 * u.z); E = (0.045 + 0.95 * s * s * s * s) * (0.6 + 0.4 * ao); alb = 0.0;
#elif W == 2                                                                                    /* 게임: 로고를 벽돌 삼은 벽돌 깨기 */
  if (bk) {
    vec2 S = vec2(A, B) * 0.9; float px = max(2.0 * S.y / 46.0, 2.0 * S.x / 46.0), k = fill(max(abs(q.x) - S.x, abs(q.y) - S.y), f), wd = S.x / px, by = floor(2.0 * S.y / px) - 4.0; vec2 g = (q + vec2(S.x, -S.y)) / px * vec2(1.0, -1.0), c = floor(g), l = g - vec2(floor(wd) - 16.0, 2.0);
    float ph = fract(t * 0.21 + sd), hx = wd + (h11(floor(t * 0.21 + sd)) - 0.5) * wd * 0.9 * sin(ph * PI), bx = floor(mix(hx, wd + sin(t * 1.3 + sd) * wd * 0.5, 0.35)); vec2 bl = vec2(hx, by - 1.5 - (by - 38.0) * 4.0 * ph * (1.0 - ph) * 1.6);
    float hole = 1.0 - smoothstep(0.92, 1.08, length((floor(l) + 0.5 - vec2(17.0, 32.0)) / vec2(8.0, 5.0))); E = 0.055 + (0.50 + 0.34 * h21(floor(l) + sd) * smoothstep(3.0, 1.0, f / px)) * mark(l, f / px) * (1.0 - hole);
    vec2 e = fract(g); E *= mix(1.0, 0.74 + 0.26 * smoothstep(0.0, 0.12, min(min(e.x, 1.0 - e.x), min(e.y, 1.0 - e.y))), smoothstep(3.0, 8.0, px / f));
    E = mix(E, 1.3, fill(max(abs(g.y - by - 0.5) - 0.6, abs(g.x - bx) - 4.5), f / px)); E = mix(E, 1.6, fill(max(abs(g.x - bl.x), abs(g.y - bl.y)) - 1.0, f / px)); E *= k;
  }
  L = 0.55 * lit(P, n, vec3(0.0, B * 0.3, -D + 0.3), 0.4); if (bk) L *= 0.3;
#elif W == 3                                                                                    /* 애니메이션: 튀는 공을 한 장 한 장 */
  if (bk) {
    vec2 S = vec2(A, B) * 0.92; float k = fill(max(abs(q.x) - S.x, abs(q.y) - S.y), f), now = floor(mod(t * 8.0 + sd * 9.0, 17.0)), rb = 0.17; E = 0.95;
    for (int i = 0; i < 15; i++) { float u = float(i) / 14.0, x = mix(-S.x * 0.84, S.x * 0.84, u), a = fract(u * 2.0 + 0.5), y = 4.0 * a * (1.0 - a), v = abs(2.0 * a - 1.0), nr = smoothstep(0.10, 0.0, y); vec2 rr = rb * vec2(1.0 - 0.20 * v * (1.0 - nr) + 0.38 * nr, 1.0 + 0.26 * v * (1.0 - nr) - 0.36 * nr), c = vec2(x, -S.y * 0.66 + rr.y + y * S.y * 1.12);
      float on = float(i) == now ? 0.98 : float(i) < now ? 0.10 + 0.24 * exp((float(i) - now) * 0.45) : 0.085; E = mix(E, 0.02, on * fill((length((q - c) / rr) - 1.0) * rb, f)); }
    E = mix(E, 0.25, line(abs(q.y + S.y * 0.67), 0.012, f)); E *= k;
  }
  L = lit(P, n, vec3(-A * 0.4, 0.0, -D + 0.2), 0.3) + lit(P, n, vec3(A * 0.4, 0.0, -D + 0.2), 0.3); if (bk) L *= 0.15;
#elif W == 4                                                                                    /* 퍼포먼스: 무대를 훑는 빛줄기 */
  float N = clamp(floor(A * 3.0), 3.0, 7.0); amb = 0.05;
  for (int i = 0; i < 7; i++) { float k = float(i); if (k >= N) break; float x = (k + 0.5) / N * 2.0 * A - A; vec3 a = vec3(x * 0.9, B * 1.02, -D * 0.55), b = vec3(x + sin(t * 0.9 + k * 0.9 + sd) * 0.9, -B, -D * 0.5 + 0.35 * cos(t * 0.7 + k * 1.7 + sd)), s = rseg(ro, rd, a, b); float w = 0.035 + 0.15 * s.z;
    if (s.y < T) E += 0.55 * exp(-s.x * s.x / (w * w)) / (0.35 + 2.2 * s.z) * (0.8 + 0.4 * vn(vec2(s.z * 6.0 - t, k * 7.0)));
    if (n.y > 0.0) { vec2 v = (P.xz - b.xz) / vec2(1.0, 1.25); E += 1.1 * exp(-dot(v, v) / 0.035) + 0.25 * exp(-dot(v, v) / 0.16); } L += 0.16 * lit(P, n, b + vec3(0.0, 0.12, 0.0), 0.12); }
#elif W == 5                                                                                    /* 떠 있는 구와 한쪽에서 드는 조명 */
  float R = 0.60; vec3 C = vec3(0.0, 0.04 + 0.03 * sin(t * 0.7 + sd), -D * 0.56), Lp = vec3(-A * 0.95, B * 0.92, -0.05), oc = ro - C, d = normalize(Lp - P); float b = dot(oc, rd), h = b * b - dot(oc, oc) + R * R;
  L = 3.0 * lit(P, n, Lp, 1.3) * mix(1.0, smoothstep(R * 0.88, R * 1.18, length(cross(C - P, d))), step(0.0, dot(C - P, d)));
  if (h > 0.0) { float t1 = -b - sqrt(h); if (t1 > 0.0 && t1 < T) { P = ro + rd * t1; vec3 m = (P - C) / R; n = m; float a = t * 0.25 + sd, tx = 0.74 + 0.16 * vn(vec2(atan(m.x, m.z) * 2.2 + a, m.y * 3.0) * 2.0) + 0.14 * vn(vec2(atan(m.x, m.z) * 2.2 + a, m.y * 3.0) * 4.3 + 7.0); open = 0.0; E = 0.015 + 1.05 * pow(max(dot(m, normalize(Lp - P)), 0.0), 0.85) * tx + 0.05 * pow(1.0 - max(dot(m, -rd), 0.0), 3.0); } }
#elif W == 6                                                                                    /* 거울 방: 끝없이 되비치는 빛점 */
  alb = 0.0; for (int i = 0; i < 11; i++) { float z = -0.35 - float(i) * 0.66, t1 = (z - ro.z) / rd.z; if (t1 < 0.0) continue; vec2 p = (ro + rd * t1).xy, c = floor(p / 0.66), g = (fract(p / 0.66) - 0.5) * 0.66; float v = h21(c + float(i) * 17.3 + sd), r = length(g), w = 0.036, z2 = max(w, foot(t1) * 0.8); E += (0.55 + 0.45 * sin(t * (0.8 + v) + v * 40.0)) * exp(-float(i) * 0.21) * (1.5 * w * w / (z2 * z2) * exp(-r * r / (z2 * z2)) + 0.05 * exp(-r * r / 0.02)); }
#elif W == 7                                                                                    /* 빛의 고리 */
  float R = 0.62, a = 0.55 + 0.25 * sin(t * 0.3 + sd), c = cos(a), s = sin(a); vec3 C = vec3(0.0, 0.0, -D * 0.55), N = vec3(s, 0.0, c); float t1 = dot(C - ro, N) / dot(rd, N), r = abs(length(ro + rd * t1 - C) - R);
  if (t1 > 0.0 && t1 < T) E = 1.9 * line(r, 0.031, foot(t1)) + 0.42 * exp(-r * 9.0) + 0.10 * exp(-r * 2.5);
  for (int i = 0; i < 6; i++) { float g = float(i) * PI / 3.0; L += 0.30 * lit(P, n, C + R * vec3(cos(g) * c, sin(g), -cos(g) * s), 0.10); }
#elif W == 8                                                                                    /* 매달린 빛 막대 */
  for (int i = 0; i < 13; i++) { float k = float(i), x = ((k + 0.5) / 13.0 * 2.0 - 1.0) * A * 0.9, z = -D * (0.15 + 0.75 * h11(k * 5.7 + sd * 2.0)), e = B * (0.55 + 0.75 * h11(k * 9.1 + sd)), br = 0.30 + 0.70 * pow(0.5 + 0.5 * sin(t * 1.1 - x * 2.4 + sd), 2.0); vec3 s = rseg(ro, rd, vec3(x, B, z), vec3(x, B - e, z)); if (s.y < T) E += br * (1.7 * line(s.x, 0.019, foot(s.y)) + 0.16 * exp(-s.x * 14.0)); L += br * 0.12 * lit(P, n, vec3(x, B - e * 0.75, z), 0.12); }
#elif W == 9                                                                                    /* 키네틱 설치: 줄에 매달린 구슬들이 파도가 된다 */
  float N = clamp(floor(A * 5.0), 5.0, 15.0), g = A / N, R = min(0.62 * g, 0.105), bt = T; vec3 Lp = vec3(-A * 0.6, B * 0.95, -0.1); L = 1.5 * lit(P, n, Lp, 1.4) + 0.5 * lit(P, n, vec3(A * 0.5, B * 0.95, -D * 0.5), 1.2);
  for (int j = 0; j < 4; j++) { float z = -D * (0.28 + 0.15 * float(j)), t1 = (z - ro.z) / rd.z; if (t1 < 0.0) continue; vec3 p = ro + rd * t1; float k = clamp(floor((p.x / A * 0.5 + 0.5) * N), 0.0, N - 1.0), x = (k + 0.5) * 2.0 * g - A, y = B * (-0.02 + 0.40 * sin(x * 1.75 - t * 1.15 + float(j) * 0.55 + sd) + 0.16 * sin(x * 0.8 + t * 0.7 + float(j)));
    vec3 oc = ro - vec3(x, y, z); float b = dot(oc, rd), h = b * b - dot(oc, oc) + R * R; if (t1 < bt && p.y > y) E += 0.16 * line(abs(p.x - x), 0.004, foot(t1));
    if (h > 0.0 && -b - sqrt(h) > 0.0 && -b - sqrt(h) < bt) { bt = -b - sqrt(h); P = ro + rd * bt; n = (P - vec3(x, y, z)) / R; open = 0.0; E = 0.12 + 1.15 * pow(max(dot(n, normalize(vec3(-0.45, 0.62, 0.64))), 0.0), 0.9) + 0.10 * pow(1.0 - max(dot(n, -rd), 0.0), 2.0); } }
#elif W == 10                                                                                   /* 로고 네온: 이 전시장의 간판 */
  float s = 38.0 / (2.0 * min(A * 1.06, B)); if (bk) { vec2 l = vec2(q.x, -q.y) * s + vec2(16.0, 17.0); float g = 0.0; for (int i = 1; i < 5; i++) g += textureLod(tLogo, (l + vec2(16.0, 15.0)) / 64.0, float(i)).r; E = 1.25 * mark(l, f * s) + 0.085 * g; }
  L = 0.85 * lit(P, n, vec3(-0.35, 0.0, -D + 0.25), 0.35) + 0.5 * lit(P, n, vec3(0.45, 0.0, -D + 0.25), 0.35); if (bk) L *= 0.1;
#elif W == 11                                                                                   /* 물결: 바닥의 얕은 물에 번지는 동그라미 */
  vec3 C = vec3(A * 0.25 * sin(sd), -B, -D * 0.5); float r = length(P.xz - C.xz); L = 1.1 * lit(P, n, C + vec3(0.0, 0.25, 0.0), 0.35);
  if (n.y > 0.0) { float g = pow(0.5 + 0.5 * cos(r * 13.0 - t * 2.4 + sd), 5.0); E = (0.10 + 1.25 * mix(g, 0.25, smoothstep(0.08, 0.3, f / max(abs(rd.y), 0.1)))) * exp(-r * 0.7); L = 0.0; }
  else E = 0.13 * smoothstep(B * 0.7, -B, P.y) * pow(0.5 + 0.5 * sin((P.y + B) * 8.0 - t * 1.6 + 1.4 * sin((P.x + P.z) * 2.3 + t * 0.6)), 3.0);
#elif W == 12                                                                                   /* 세로 화면 몇 폭: 밀려가는 명암 */
  float z = -D * 0.7, t1 = (z - ro.z) / rd.z, N = clamp(floor(A * 1.8 + 0.5), 2.0, 5.0), w = 2.0 * A / N; vec3 p = ro + rd * t1; float i = floor((p.x + A) / w), x = (fract((p.x + A) / w) - 0.5) * w;
  for (int j = 0; j < 5; j++) { if (float(j) >= N) break; L += 0.42 * lit(P, n, vec3((float(j) + 0.5) * w - A, B * 0.2, z + 0.12), 0.2); }
  if (t1 > 0.0 && t1 < T && i >= 0.0 && i < N) { float k = fill(max(abs(x) - w * 0.36, abs(p.y) - B * 0.78), foot(t1)), v = fract(p.y / B * 0.5 + 0.5 + t * 0.12 + i * 0.37 + sd); open = 1.0 - k; E = k * (0.04 + 1.15 * v * v); }
#elif W == 13                                                                                   /* 빛의 실: 한 점에서 퍼지는 선 */
  vec3 a = vec3(A * 0.75 * sin(t * 0.2 + sd), B, -D * 0.15); for (int i = 0; i < 12; i++) { float u = float(i) / 11.0 * 2.0 - 1.0; vec3 s = rseg(ro, rd, a, vec3(u * A * 1.1, -B, -D * (0.75 + 0.2 * sin(u * 3.0 + t * 0.5)))); if (s.y < T) E += (0.25 + 0.75 * pow(0.5 + 0.5 * sin(t * 1.4 + u * 5.0), 2.0)) * (1.25 * line(s.x, 0.0105, foot(s.y)) + 0.10 * exp(-s.x * 22.0)); }
  L = 0.5 * lit(P, n, vec3(0.0, -B + 0.3, -D * 0.75), 0.4) + 0.3 * lit(P, n, a - vec3(0.0, 0.1, 0.0), 0.2);
#elif W == 14                                                                                   /* 소리의 능선: 겹겹이 솟는 선 */
  if (bk) { E = 0.02; for (int i = 0; i < 12; i++) { float u = float(i) / 11.0, y = mix(B * 0.60, -B * 0.80, u) + exp(-q.x * q.x / (A * A * 0.22)) * B * 0.56 * pow(vn(vec2(q.x * 3.0 + sd * 9.0, u * 9.0 + t * 0.4)), 1.6), d = q.y - y; E = mix(E, 0.012, fill(d, f)); E += 1.15 * line(abs(d), 0.014, f * 1.3) * smoothstep(A * 0.92, A * 0.85, abs(q.x)); } }
  L = 0.42 * lit(P, n, vec3(0.0, 0.0, -D + 0.3), 0.4); if (bk) L = 0.0;
#elif W == 15                                                                                   /* 게임: 픽셀 하나가 장애물을 넘어 달린다 */
  if (bk) {
    vec2 S = vec2(A, B) * 0.9; float px = 2.0 * S.y / 22.0, fp = f / px, k = fill(max(abs(q.x) - S.x, abs(q.y) - S.y), f), run = t * 8.0 + sd * 20.0, hx = floor(S.x / px * 0.62); vec2 g = vec2(q.x + S.x, S.y - q.y) / px;
    float x = g.x + run, id = floor(x / 13.0), u = x - id * 13.0, hh = 1.0 + floor(h11(id) * 3.0), up = floor(h11(id + 7.0) * 2.0) * 2.0; E = 0.05;
    E = mix(E, 0.34, fill(17.0 - g.y, fp)); E = mix(E, 0.62, fill(max(abs(u - 1.5) - 1.0, 17.0 - hh - g.y), fp) * fill(g.y - 17.0, fp)); E = mix(E, 0.26, fill(max(abs(u - 7.5) - 2.5, abs(g.y - 8.0 + up) - 0.5), fp));
    float w = hx + 1.0 + run, v = (fract((w - 1.5) / 13.0 + 0.5) - 0.5) * 13.0, j = max(0.0, 1.0 - v * v / 19.0) * 6.5; E = mix(E, 1.5, fill(max(abs(g.x - hx - 1.0), abs(g.y - 16.0 + j)) - 1.0, fp)); E *= k;
  }
  L = 0.45 * lit(P, n, vec3(0.0, -B * 0.2, -D + 0.3), 0.4); if (bk) L *= 0.3;
#elif W == 16                                                                                   /* 애니메이션: 필름 한 줄에 한 장씩 차오르는 달 */
  if (bk) {
    float h = min(B * 0.62, A * 0.5), w = h * 1.62, k = fill(abs(q.y) - h * 1.36, f), x = q.x + (floor(t * 5.0) + smoothstep(0.55, 1.0, fract(t * 5.0))) * w + sd, id = floor(x / w), u = (fract(x / w) - 0.5) * w; E = 0.018;
    E = mix(E, 0.60, fill(max(abs(u) - w * 0.46, abs(q.y) - h), f)); vec2 g = vec2((fract(x / w * 4.0) - 0.5) * w * 0.25, abs(q.y) - h * 1.18); E = mix(E, 0.50, fill(max(abs(g.x) - w * 0.065, abs(g.y) - h * 0.07), f));
    float R = h * 0.62, y = q.y, e = sqrt(max(R * R - y * y, 0.0)), ph = fract(id / 9.0) * 2.0 * PI, c = cos(ph) * e; float disc = fill(length(vec2(u, y)) - R, f), lu = ph < PI ? fill(c - u, f) : fill(u + c, f); E = mix(E, mix(0.03, 1.4, lu), disc); E *= k;
  }
  L = 0.8 * lit(P, n, vec3(-A * 0.4, 0.0, -D + 0.25), 0.35) + 0.8 * lit(P, n, vec3(A * 0.4, 0.0, -D + 0.25), 0.35); if (bk) L *= 0.2;
#else                                                                                           /* 좌대 위의 조각 하나와 핀 조명 */
  float hp = B * 0.42, s = 0.30, a = t * 0.35 + sd, c = cos(a), e = sin(a); vec3 Lp = vec3(-0.35, B * 0.98, -D * 0.28), C = vec3(0.0, -B + 2.0 * hp + s * 1.02, -D * 0.55), ld = normalize(P - Lp); float cone = smoothstep(0.80, 0.93, dot(ld, normalize(C - Lp)));
  L = 3.6 * lit(P, n, Lp, 0.8) * (0.16 + cone); vec2 o = abs(P.xz - C.xz - vec2(0.10, -0.06)) - 0.30; if (n.y > 0.0) L *= 0.30 + 0.70 * smoothstep(-0.10, 0.40, length(max(o, 0.0)) + min(max(o.x, o.y), 0.0));
  vec3 bc = vec3(0.0, -B + hp, C.z), t0 = (bc - vec3(0.27, hp, 0.27) - ro) / rd, t2 = (bc + vec3(0.27, hp, 0.27) - ro) / rd, mn = min(t0, t2), mx = max(t0, t2); float na = max(mn.x, max(mn.y, mn.z)), nb = min(mx.x, min(mx.y, mx.z)), bt = T;
  if (na < nb && na > 0.0 && na < bt) { bt = na; P = ro + rd * na; n = na == mn.z ? vec3(0.0, 0.0, 1.0) : na == mn.x ? vec3(-sign(rd.x), 0.0, 0.0) : vec3(0.0, 1.0, 0.0); open = 0.0; E = (n.y > 0.5 ? 0.80 : n.z > 0.5 ? 0.30 : n.x < 0.0 ? 0.42 : 0.12) * (0.45 + 0.55 * (P.y + B) / (2.0 * hp)); }
  vec3 r2 = ro - C, v2 = rd; r2.xz = vec2(c * r2.x - e * r2.z, e * r2.x + c * r2.z); v2.xz = vec2(c * v2.x - e * v2.z, e * v2.x + c * v2.z); t0 = (-s - r2) / v2; t2 = (s - r2) / v2; mn = min(t0, t2); mx = max(t0, t2); na = max(mn.x, max(mn.y, mn.z)); nb = min(mx.x, min(mx.y, mx.z));
  if (na < nb && na > 0.0 && na < bt) { P = ro + rd * na; vec3 m = na == mn.x ? vec3(-sign(v2.x), 0.0, 0.0) : na == mn.y ? vec3(0.0, -sign(v2.y), 0.0) : vec3(0.0, 0.0, -sign(v2.z)); m.xz = vec2(c * m.x + e * m.z, -e * m.x + c * m.z); n = m; open = 0.0; E = 0.05 + 1.15 * max(dot(m, normalize(vec3(-0.55, 0.72, 0.42))), 0.0); }
#endif
  return alb * (amb + L) * ao * open;
}`;
const ROOM_FS = HEAD + WORK + /* glsl */`
void main(){
  vec2 hs = vBox.zw - ${RIM.toFixed(3)}, jx = dFdx(vP.xy), jy = dFdy(vP.xy), q = hs - abs(vP.xy); float m = min(hs.x, hs.y), k = clamp(min(q.x, q.y) / max(length(jx) + length(jy), 1e-5) * 1.4 + 0.5, 0.0, 1.0), c = 0.0, A = hs.x / m, B = hs.y / m, D = vInf.y / m;
  if (k > 0.0) for (int i = 0; i < SS; i++) {
    vec2 o = SS == 1 ? vec2(0.0) : i == 0 ? vec2(0.25, 0.125) : vec2(-0.25, -0.125), p = clamp(vP.xy + jx * o.x + jy * o.y, -hs, hs); vec3 rd = vec3(vBox.xy + p, vP.z) - uEye, P, n, P2, n2; gL = length(rd) / m; rd /= gL * m; float E, E2, w = work(vec3(p / m, 0.0), rd, A, B, D, vInf.z, uT, P, n, E), v = w * vDyn.y + E * vDyn.z;
#ifdef REFL
    if (n.y > 0.5 && P.y < -B + 0.002) { w = work(P + vec3(0.0, 0.001, 0.0), normalize(vec3(rd.x, 0.02 - rd.y, rd.z)), A, B, D, vInf.z, uT, P2, n2, E2); v += (0.16 + 0.5 * pow(1.0 - abs(rd.y), 4.0)) * (w * vDyn.y + E2 * vDyn.z); }   /* 반들거리는 바닥에 비친 모습 */
#endif
    c += tone(v * vInf.w) / float(SS);
  }
  c = mix(0.395 * uDay * (1.0 + vDyn.w), c, k);
  gl_FragColor = vec4(vec3(pow(c, 1.0 / 2.2)) + (ign(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
/* 방의 바깥벽: 왼쪽 위에서 드는 빛 — 윗면이 가장 밝고 오른쪽 · 아래가 어둡다. 뒤로 갈수록 조금 어두워진다. 종이보다 뒤로는 가지 않는다 (종이에서 솟아나는 방) */
const SIDE_VS = /* glsl */`
attribute vec4 aSeg; attribute vec3 aOf; uniform sampler2D tDyn; varying vec2 vS;                /* aSeg 토막의 두 끝 · aOf [방, 맞붙은 방(없으면 -1), 면의 밝기] */
float front(float i){ return texelFetch(tDyn, ivec2(int(i + 0.5), 0), 0).x; }
void main(){ float a = front(aOf.x), b = aOf.y < 0.0 ? a - ${DEEP.toFixed(1)} : min(a, front(aOf.y)), z = max(mix(a, b, position.y), ${PAPER.toFixed(1)}); vS = vec2(aOf.z, (a - z) / ${DEEP.toFixed(1)}); gl_Position = projectionMatrix * modelViewMatrix * vec4(mix(aSeg.xy, aSeg.zw, position.x), z, 1.0); }`;
const SIDE_FS = /* glsl */`uniform float uDay; varying vec2 vS; void main(){ gl_FragColor = vec4(vec3(pow(vS.x * uDay * (1.0 - 0.35 * vS.y), 1.0 / 2.2)), 1.0); }`;
const SHADE_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SHADE_FS = 'uniform sampler2D tShade; uniform float uK; varying vec2 vUv; void main(){ float a = texture2D(tShade, vUv).r * uK; if (a > 0.0004) a += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; gl_FragColor = vec4(0.0, 0.0, 0.0, max(a, 0.0)); }';

export function createHall({ renderer, cells, tier }){
  const N = ROOMS.length, on = new Uint8Array(32 * 34); for (const c of cells) on[Math.round(c.gy + 16.5) * 32 + Math.round(c.gx + 16.5)] = 1;
  /* 로고 표: 64 × 64 한가운데에 놓고 단계마다 절반으로 줄여 둔다 (작게 보일 때 고르게 뭉치도록) */
  const lg = new Uint8Array(64 * 64); for (let y = 0; y < 34; y++) for (let x = 0; x < 32; x++) lg[(y + 15) * 64 + x + 16] = on[y * 32 + x] * 255;
  const tLogo = new DataTexture(lg, 64, 64, RedFormat, UnsignedByteType); tLogo.magFilter = LinearFilter; tLogo.minFilter = LinearMipmapLinearFilter; tLogo.generateMipmaps = true; tLogo.unpackAlignment = 1; tLogo.needsUpdate = true;
  /* 종이에 지는 그림자: 건물의 높이를 여섯 겹으로 나눠, 높은 겹일수록 빛 반대쪽으로 더 밀고 더 흐리게 해서 겹친다. 자리가 바뀌지 않으므로 한 번만 만든다 */
  const SX = 60, SY = 62, SQ = 3, sw = SX * SQ, sh = SY * SQ, sum = new Float32Array(sw * sh), a = new Float32Array(sw * sh), b = new Float32Array(sw * sh);
  for (let l = 0; l < 6; l++) {
    const f = l / 5, dx = 1.4 + 4.2 * f, dy = 2.2 + 5.4 * f, r = Math.round((0.9 + 1.5 * f) * SQ);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const gx = Math.floor((x + 0.5) / SQ - 10 - dx), gy = Math.floor((y + 0.5) / SQ - 8 - dy); a[y * sw + x] = gx >= 0 && gy >= 0 && gx < 32 && gy < 34 ? on[gy * 32 + gx] : 0; }
    for (let k = 0; k < 3; k++) {
      for (let y = 0; y < sh; y++) { let s = 0; const o = y * sw; for (let x = -r; x <= r; x++) s += x >= 0 ? a[o + x] : 0; for (let x = 0; x < sw; x++) { b[o + x] = s / (2 * r + 1); s += (x + r + 1 < sw ? a[o + x + r + 1] : 0) - (x - r >= 0 ? a[o + x - r] : 0); } }
      for (let x = 0; x < sw; x++) { let s = 0; for (let y = 0; y <= r; y++) s += b[y * sw + x]; for (let y = 0; y < sh; y++) { a[y * sw + x] = s / (2 * r + 1); s += (y + r + 1 < sh ? b[(y + r + 1) * sw + x] : 0) - (y - r >= 0 ? b[(y - r) * sw + x] : 0); } }
    }
    for (let i = 0; i < sum.length; i++) sum[i] += a[i] / 6;
  }
  const tShade = new DataTexture(Uint8Array.from(sum, (v, i) => sum[(sh - 1 - Math.floor(i / sw)) * sw + i % sw] * 255), sw, sh, RedFormat, UnsignedByteType); tShade.magFilter = tShade.minFilter = LinearFilter; tShade.unpackAlignment = 1; tShade.needsUpdate = true;

  /* 방마다의 지금 값: [앞으로 나온 거리, 벽의 조명, 작품의 빛, 테두리 밝기] — home.js 가 채운다 */
  const dyn = new Float32Array(N * 4), tDyn = new DataTexture(dyn, N, 1, RGBAFormat, FloatType); tDyn.minFilter = tDyn.magFilter = NearestFilter;
  const box = ROOMS.map(([x, y, w, h]) => [x + w / 2 - 16, 17 - y - h / 2, w / 2, h / 2]), rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const inst = (geo, ids) => {
    const g = new InstancedBufferGeometry(); g.setAttribute('position', geo.getAttribute('position')); g.setIndex(geo.getIndex()); g.instanceCount = ids.length;
    g.setAttribute('aBox', new InstancedBufferAttribute(new Float32Array(ids.flatMap((i) => box[i])), 4)); g.setAttribute('aInf', new InstancedBufferAttribute(new Float32Array(ids.flatMap((i) => [i, Math.min(3.6, 0.8 + Math.min(ROOMS[i][2], ROOMS[i][3]) * 0.62), rnd(i + 0.3) * 6.28, 1])), 4)); return g;
  };
  const U = { tDyn: { value: tDyn }, tLogo: { value: tLogo }, uT: { value: 0 }, uPx: { value: 1e-3 }, uDay: { value: 1 }, uEye: { value: new Vector3() } }, front = new PlaneGeometry(1, 1), house = new Group(), mats = [], geos = [front], all = ROOMS.map((r, i) => i);
  for (let w = 0; w < KIND.length; w++) {
    const g = inst(front, all.filter((i) => ROOMS[i][4] === w)), m = new ShaderMaterial({ vertexShader: ROOM_VS, fragmentShader: ROOM_FS, uniforms: U, defines: { W: w, SS: tier > 1 ? 2 : 1, ...(tier > 0 ? { REFL: 1 } : {}) } }), q = new Mesh(g, m); q.frustumCulled = false; house.add(q); mats.push(m); geos.push(g);
  }
  /* 바깥벽은 보이는 데만: 방의 네 변을 맞붙은 방마다 토막 내고, 맞붙은 방이 있으면 그 방의 앞면까지만 그린다 (나란하면 없다). 속에 묻힌 벽까지 그리면 이음매마다 실선처럼 비친다 */
  const own = new Int16Array(32 * 34).fill(-1), of = (x, y) => (x < 0 || y < 0 || x > 31 || y > 33 ? -1 : own[y * 32 + x]), seg = [], so = [];
  ROOMS.forEach(([x, y, w, h], i) => { for (let r = y; r < y + h; r++) own.fill(i, r * 32 + x, r * 32 + x + w); });
  ROOMS.forEach(([x, y, w, h], i) => {
    for (const [n, near, at, tone] of [[w, (k) => of(x + k, y - 1), (k) => [x + k, y], 0.50], [h, (k) => of(x - 1, y + h - 1 - k), (k) => [x, y + h - k], 0.30], [h, (k) => of(x + w, y + k), (k) => [x + w, y + k], 0.115], [w, (k) => of(x + w - 1 - k, y + h), (k) => [x + w - k, y + h], 0.085]])
      for (let a = 0, b; a < n; a = b) { const j = near(a); for (b = a + 1; b < n && near(b) === j; b++); const p = at(a), q = at(b); seg.push(p[0] - 16, 17 - p[1], q[0] - 16, 17 - q[1]); so.push(i, j, tone); }
  });
  const sg = new InstancedBufferGeometry(); sg.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); sg.setIndex([0, 1, 2, 0, 2, 3]); sg.instanceCount = so.length / 3;
  sg.setAttribute('aSeg', new InstancedBufferAttribute(new Float32Array(seg), 4)); sg.setAttribute('aOf', new InstancedBufferAttribute(new Float32Array(so), 3));
  const sideMat = new ShaderMaterial({ vertexShader: SIDE_VS, fragmentShader: SIDE_FS, uniforms: U }), walls = new Mesh(sg, sideMat); walls.frustumCulled = false; house.add(walls); mats.push(sideMat); geos.push(sg);
  const shadeMat = new ShaderMaterial({ vertexShader: SHADE_VS, fragmentShader: SHADE_FS, uniforms: { tShade: { value: tShade }, uK: { value: 0 } }, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor });
  const sheet = new PlaneGeometry(SX, SY); sheet.translate(SX / 2 - 26, 25 - SY / 2, PAPER); const shade = new Mesh(sheet, shadeMat); shade.frustumCulled = false; shade.renderOrder = -1; house.add(shade); mats.push(shadeMat); geos.push(sheet);
  const scene = new Scene(); scene.add(house); const cam = new PerspectiveCamera(), inv = new Matrix4(), eye = new Vector3(), dir = new Vector3(); let ready = 0, now = null;
  renderer.compile(scene, cam);                                                                 /* 셰이더 만들기는 여기서 맡겨 두고 (그래픽 드라이버가 뒤에서 나눠 만든다), 처음 그리는 준비는 warm 이 하나씩 */

  return {
    rooms: ROOMS, kind: KIND, box, dyn, count: N, shade: { tex: tShade, w: SX, h: SY },              /* shade: 로고가 종이에 드리우는 그림자 (진로의 상자도 쓴다 — homeCast.js) */
    /* 방 i 안쪽 벽의 로고(작품 10)가 화면에서 한 칸에 size px 로, 가운데가 (x, y) 에 보이게 서는 자리. 앞 화면의 로고와 꼭 겹치게 시작할 때 쓴다 */
    facing(i, x, y, size, vx, vy, f){
      const [cx, cy, hw, hh] = box[i], w = hw - RIM, h = hh - RIM, d = Math.min(3.6, 0.8 + Math.min(ROOMS[i][2], ROOMS[i][3]) * 0.62), kb = size * 38 / (2 * Math.min(w * 1.06, h)), ez = f / kb - d, k = f / ez;   /* kb: 안쪽 벽에서 건물 한 칸의 px */
      return { k, cx: vx + (x - vx) * k / kb - cx * k, cy: vy + (y - vy) * k / kb + cy * k };
    },
    /* 처음 그릴 때 한 번 더 준비하는 기기가 있어, 쉬는 동안 구석 1px 에 한 가지씩 그려 둔다. 다 했으면 false */
    warm(){
      if (ready >= house.children.length) return false; const m = house.children[ready++], auto = renderer.autoClear; for (const c of house.children) c.visible = c === m;
      renderer.autoClear = false; renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); this.draw({ k: 10, cx: 0, cy: 0, vx: 0, vy: 0, f: 1000, rx: 0, ry: 0, day: 0, shade: 0, t: 0, view: [32, 32] }); renderer.setScissorTest(false); renderer.autoClear = auto;
      for (const c of house.children) c.visible = true; return true;
    },
    /* 화면의 (x, y) 가 가리키는 방 (없으면 -1). 마지막으로 그린 자리를 기준으로 */
    pick(x, y){
      if (!now) return -1; eye.copy(U.uEye.value); dir.set((x - now.cx) / now.k, (now.cy - y) / now.k, 0).applyMatrix4(inv).sub(eye); const t = -eye.z / dir.z, gx = eye.x + dir.x * t, gy = eye.y + dir.y * t;
      for (let i = 0; i < N; i++) if (Math.abs(gx - box[i][0]) < box[i][2] && Math.abs(gy - box[i][1]) < box[i][3]) return i; return -1;
    },
    /* st: k 건물 한 칸의 px · cx, cy 건물 가운데의 자리 · vx, vy 눈이 마주 보는 자리(소실점) · f 눈까지의 거리(px) · rx, ry 돌아선 각 · day 바깥벽에 드는 빛 · shade 종이의 그림자 · t 작품의 시각 · view 화면 [너비, 높이] */
    draw(st){
      now = st; const W = st.view[0], H = st.view[1], ez = st.f / st.k; cam.position.set((st.vx - st.cx) / st.k, (st.cy - st.vy) / st.k, ez);
      const near = Math.max(0.02, ez * 0.12), far = ez + 40; cam.projectionMatrix.set(2 * st.f / W, 0, 1 - 2 * st.vx / W, 0, 0, 2 * st.f / H, 2 * st.vy / H - 1, 0, 0, 0, -(far + near) / (far - near), -2 * far * near / (far - near), 0, 0, -1, 0);
      house.rotation.set(st.rx, st.ry, 0); house.updateMatrixWorld(true); U.uEye.value.copy(cam.position).applyMatrix4(inv.copy(house.matrixWorld).invert());
      U.uT.value = st.t; U.uDay.value = st.day; U.uPx.value = 1 / (st.f * renderer.getPixelRatio()); shadeMat.uniforms.uK.value = 0.52 * st.shade; tDyn.needsUpdate = true; renderer.render(scene, cam);
    },
    dispose(){ for (const x of [tLogo, tShade, tDyn, ...mats, ...geos]) x.dispose(); }
  };
}
