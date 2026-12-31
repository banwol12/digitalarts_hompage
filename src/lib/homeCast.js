/* 03 진로 — 로고 모양의 상자 하나가 직업마다 다른 세계가 된다 (2026-12-31).
   로고의 칸 526개가 속이 깊은 상자 하나를 이룬다. 직업이 바뀔 때마다 하얀 모형으로 세워졌다가, 불이 꺼지면 그 세계가 살아난다:
     기획 · 연출      벽이 서며 전시장이 되고, 관객이 지나는 차례대로 방에 불이 켜진다
     그래픽 · 영상    덩어리들이 솟아 도시가 되고, 창과 거리에 불이 들어온다
     인터랙션 · 테크  판이 기울면 공이 구르고, 공이 닿은 바닥이 켜진다
     미디어아트       상자를 가득 채운 것이 흐르며 빛난다
   그리는 법 — 상자 안은 높이의 지도 하나다 (tZone: 칸마다 세 토막 × 세 토막. 칸과 칸 사이의 가는 띠가 벽이나 골목이 된다). 화면의 점마다 시선을 그 지도 위로 한 토막씩 걸어가게 해 벽 · 바닥 · 지붕에 닿는 곳을 정확히 찾는다.
     모형일 때는 해와 하늘의 빛(그림자도 같은 길로 걸어서 찾는다), 불이 꺼지면 그 안에서 나는 빛으로만 본다.
   눈금과 카메라는 전시장(homeHall.js)과 같다: 로고의 칸이 1, 상자의 앞면이 z = 0, 로고의 한가운데가 원점 */
import {
  BufferAttribute, CustomBlending, DataTexture, FloatType, Group, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Matrix4, Mesh, NearestFilter,
  OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, RGBAFormat, RedFormat, Scene, ShaderMaterial, Vector3, WebGLRenderTarget
} from 'three';

const CW = 32, CH = 34, ZW = CW * 2 + 1, ZH = CH * 2 + 1, D = 4.8, DEEP = 5.2, PAPER = -6.3, R = 0.1, Q = 4, BW = CW * Q, BH = CH * Q;   /* 바닥까지의 깊이 · 상자 바깥벽 · 종이 · 띠의 반너비 · 빛 지도의 촘촘함 */
const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, out3 = (x) => 1 - Math.pow(1 - cl(x), 3);

/* 전시장의 평면: [왼쪽, 위, 너비, 높이, 작품]. 로고 밖의 칸은 저절로 빠진다. 앞에 적은 방이 먼저 차지한다 */
const PLAN = [
  [1, 24, 7, 5, 4], [0, 18, 4, 6, 1], [4, 18, 4, 6, 3], [0, 12, 5, 6, 2], [5, 13, 4, 5, 5], [9, 12, 3, 6, 7], [9, 18, 3, 4, 0], [9, 22, 2, 4, 6],
  [1, 6, 5, 6, 0], [6, 8, 5, 5, 6], [5, 2, 5, 6, 1], [10, 1, 7, 4, 2], [10, 5, 4, 3, 7], [11, 8, 6, 4, 4], [14, 5, 3, 3, 3], [13, 12, 4, 7, 5], [17, 2, 5, 4, 6], [18, 6, 4, 5, 3],
  [18, 17, 5, 4, 2], [19, 11, 4, 6, 0], [22, 0, 2, 11, 7], [19, 21, 5, 4, 1], [20, 25, 6, 4, 5], [25, 5, 4, 7, 4], [24, 12, 2, 5, 3], [27, 12, 2, 8, 0], [29, 10, 3, 6, 6], [29, 16, 3, 6, 2], [28, 22, 3, 6, 7],
  [18, 29, 5, 4, 0], [11, 29, 5, 5, 6], [13, 21, 5, 8, 3], [12, 13, 4, 8, 5]
];
/* 관객이 지나는 차례: 방 번호. 이어진 두 방 사이의 벽에 문이 난다 */
const ROUTE = [0, 2, 1, 3, 4, 5, 6, 7, 6, 5, 9, 8, 10, 11, 12, 13, 15, 13, 14, 11, 16, 17];

const HEAD = /* glsl */`
#define D ${D.toFixed(1)}
#define R ${R.toFixed(3)}
#define PI 3.14159265
uniform sampler2D tZone, tBake, tGlow, tRoom; uniform vec3 uEye, uSun; uniform vec4 uW; uniform sampler2D tForm, tSea; uniform float uPx, uT, uDay, uLamp, uRim, uFade, uSea;
varying vec3 vP;
float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float fill(float d, float f){ return clamp(0.5 - d / f, 0.0, 1.0); }
float line(float d, float w, float f){ float q = max(w, f * 0.75); return w / q * smoothstep(q + f * 0.5, q - f * 0.5, d); }
float tone(float x){ x = max(x, 0.0); return 1.0 - exp(-(x * 0.55 + 1.5 * x * x / (x + 0.55))); }
vec2 grid(vec2 p){ return vec2(p.x + 16.0, 17.0 - p.y); }
vec2 baked(vec2 p){ return (grid(p)) / vec2(${CW}.0, ${CH}.0); }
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
`;
/* 방의 바닥에 놓인 작품 (위에서 내려다본 모습). p 방 가운데에서의 자리 · h 방의 반너비와 반높이 */
const ART = /* glsl */`
float art(int kind, vec2 p, vec2 h, float s, float t, float f){
  float m = min(h.x, h.y), E = 0.0;
  if (kind == 0) { for (int i = 0; i < 2; i++) { float k = float(i); vec2 c = vec2(sin(t * 0.8 + s + k * 2.4) * h.x * 0.45, cos(t * 0.6 + s * 1.7 + k * 1.9) * h.y * 0.45); float r = length(p - c); E += 1.1 * smoothstep(m * 0.46, m * 0.34, r) + 0.25 * exp(-r * r / (m * m * 0.5)); } }                 /* 무대를 비추는 두 줄기 */
  else if (kind == 1) { vec2 u = p * 0.55 + s; for (int i = 1; i < 4; i++) { float k = float(i); u += 0.5 / k * sin(u.yx * 1.7 * k + t * (0.35 + 0.1 * k) + k * 1.7); } float v = 0.5 + 0.5 * sin(2.6 * u.x + 2.1 * u.y); E = 0.05 + 1.0 * v * v * v; }                                                                                   /* 바닥을 덮은 영상 */
  else if (kind == 2) { float r = abs(length(p) - m * 0.6); E = 1.7 * line(r, 0.045, f) + 0.5 * exp(-r * 4.0); }                                                                       /* 빛의 고리 */
  else if (kind == 3) { float r = length(p); E = 0.95 * exp(-r * r / (m * m * 0.42)); }                                                                                                  /* 좌대 위의 조각과 핀 조명 */
  else if (kind == 4) { float y = (p.y + h.y) / (2.0 * h.y); E = 0.9 * y * y * y + 0.06; }                                                                                               /* 벽에서 쏟아지는 빛 */
  else if (kind == 5) { vec2 c = floor(p / 0.5) + 0.5, q = p - c * 0.5; float v = 0.5 + 0.5 * sin(c.x * 0.8 + c.y * 0.6 - t * 2.0 + s); E = (0.12 + 1.5 * v * v) * fill(max(abs(q.x), abs(q.y)) - 0.10, f); }                                                /* 점 조명 */
  else if (kind == 6) { float r = length(p); E = (0.12 + 1.0 * pow(0.5 + 0.5 * cos(r * 5.5 - t * 2.6 + s), 4.0)) * exp(-r * 0.32); }                                                      /* 번지는 물결 */
  else { float a = s + 0.25 * sin(t * 0.4 + s); vec2 u = vec2(cos(a) * p.x + sin(a) * p.y, 0.0); float k = floor(u.x / 0.62 + 0.5); E = (0.3 + 0.9 * (0.5 + 0.5 * sin(k * 1.3 - t * 1.8))) * line(abs(u.x - k * 0.62), 0.03, f) + 0.07; }                             /* 빛의 줄 */
  return E;
}
`;
/* 하늘빛 지도: 바닥의 점마다 둘레를 걸어 보며 하늘이 얼마나 가리는지 [빈 상자, 전시장, 도시]. 모형의 자리는 정해져 있으니 한 번만 그려 둔다 */
const BAKE_FS = /* glsl */`
uniform sampler2D tForm; varying vec2 vUv;
void main(){
  vec2 g = vUv * vec2(${CW}.0, ${CH}.0), c = floor(g), f = g - c; ivec2 z0 = ivec2(c * 2.0 + 1.0 + step(vec2(1.0 - ${R.toFixed(3)}), f) - step(f, vec2(${R.toFixed(3)}))); vec3 A = vec3(0.0);
  for (int i = 0; i < 32; i++) {
    float a = (float(i) + 0.37) * 0.19634954; vec2 d = vec2(cos(a), sin(a)), s = sign(d), iv = 1.0 / d; ivec2 z = z0; vec3 m = vec3(0.0);
    for (int k = 0; k < 22; k++) { vec2 hw = mix(vec2(${R.toFixed(3)}), vec2(${(0.5 - R).toFixed(3)}), vec2(z & 1)), tb = (vec2(z) * 0.5 + s * hw - g) * iv; float t = min(tb.x, tb.y); if (tb.x < tb.y) z.x += int(s.x); else z.y += int(s.y); if (z.x < 0 || z.y < 0 || z.x >= ${ZW} || z.y >= ${ZH}) break; vec4 h = texelFetch(tForm, z, 0); m = max(m, h.rgb / max(t, 0.02)); if (h.a > 0.5) break; }
    A += 1.0 / (1.0 + m * m);
  }
  gl_FragColor = vec4(A / 32.0, 1.0);
}`;
/* 미디어아트: 상자를 채우고 흐르는 것. R 높이(0–1) · G 물감. 접히고 말리는 결을 시간에 따라 계산한다 (앞 장을 쓰지 않아 언제 들어와도 같은 모습) */
const SEA_FS = /* glsl */`
uniform float uT; varying vec2 vUv;
vec3 hs3(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return -1.0 + 2.0 * fract(sin(p) * 43758.5453); }
float gn(vec3 p){ vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(mix(dot(hs3(i), f), dot(hs3(i + vec3(1, 0, 0)), f - vec3(1, 0, 0)), u.x), mix(dot(hs3(i + vec3(0, 1, 0)), f - vec3(0, 1, 0)), dot(hs3(i + vec3(1, 1, 0)), f - vec3(1, 1, 0)), u.x), u.y),
             mix(mix(dot(hs3(i + vec3(0, 0, 1)), f - vec3(0, 0, 1)), dot(hs3(i + vec3(1, 0, 1)), f - vec3(1, 0, 1)), u.x), mix(dot(hs3(i + vec3(0, 1, 1)), f - vec3(0, 1, 1)), dot(hs3(i + vec3(1, 1, 1)), f - vec3(1, 1, 1)), u.x), u.y), u.z); }
float fb(vec3 p){ return gn(p) + 0.5 * gn(p * 2.03 + 11.0) + 0.25 * gn(p * 4.1 + 23.0); }
void main(){
  vec2 p = vUv * vec2(${CW}.0, ${CH}.0) * 0.105; float t = uT * 0.16; p += vec2(0.35 * t, -0.22 * t);
  vec2 q = vec2(fb(vec3(p, t)), fb(vec3(p + 5.2, t + 3.0))), r = vec2(gn(vec3(p * 1.15 + 1.9 * q + vec2(1.7, 9.2), t * 1.2)), gn(vec3(p * 1.15 + 1.9 * q + vec2(8.3, 2.8), t * 1.2 + 7.0)));
  float h = fb(vec3(p * 1.05 + 2.1 * r, t * 0.8)), d = 0.5 + 0.5 * sin(9.0 * h + 6.0 * q.x + 3.0 * r.y);
  gl_FragColor = vec4(smoothstep(-0.75, 0.75, h + 0.35 * r.x), d, r);
}`;
const BOX_VS = /* glsl */`attribute vec4 aBox; varying vec3 vP; void main(){ vP = vec3(aBox.xy + position.xy * 2.0 * (aBox.zw + 0.004), 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }`;
const BOX_FS = HEAD + ART + /* glsl */`
/* 건물의 창: u 벽을 따라, v 바닥에서부터의 높이 */
float glassy(float u, float v, float id, float fu, float fv, float on){
  vec2 w = vec2(u * 4.0, v * 4.2), c = floor(w), q = abs(fract(w) - 0.5); float a = h21(c + id * 7.31), lv = step(a, 0.30 + 0.34 * h11(id * 3.7)) * (0.35 + 0.65 * h21(c * 1.37 + id)), b = smoothstep(0.32 + fu * 2.0, 0.32 - fu * 2.0, q.x) * smoothstep(0.27 + fv * 2.1, 0.27 - fv * 2.1, q.y);
  return mix(lv * b, 0.12, smoothstep(0.45, 1.1, max(fu * 4.0, fv * 4.2))) * on;
}
/* 흐르는 겉면: 벽에 닿기 전까지 시선을 따라가며 높이와 견준다 */
float sea(vec2 p){ return -D + 0.25 + uSea * 4.1 * texture2D(tSea, baked(p)).r; }
float flowing(vec3 ro, vec3 rd, float far, float f){
  float t0 = max((-D + 0.25 + uSea * 4.1 - ro.z) / rd.z, 0.0), t1 = far, dt = (t1 - t0) / float(NF), t = t0, a = 0.0, b = 0.0; bool hit = false;
  for (int i = 0; i <= NF; i++) { vec3 P = ro + rd * t; b = P.z - sea(P.xy); if (b < 0.0) { hit = true; break; } a = b; t += dt; }
  if (!hit) return -1.0; float lo = t - dt, hi = t; for (int i = 0; i < 5; i++) { float m = mix(lo, hi, a / max(a - b, 1e-4)); vec3 P = ro + rd * m; float v = P.z - sea(P.xy); if (v < 0.0) { hi = m; b = v; } else { lo = m; a = v; } } t = mix(lo, hi, a / max(a - b, 1e-4));
  vec3 P = ro + rd * t; const float e = 0.09; vec3 n = normalize(vec3(sea(P.xy - vec2(e, 0.0)) - sea(P.xy + vec2(e, 0.0)), sea(P.xy - vec2(0.0, e)) - sea(P.xy + vec2(0.0, e)), 2.0 * e));
  float sh = 1.0; for (int i = 1; i <= 7; i++) { float k = float(i) * 0.42; vec3 q = P + uSun * k; if (q.z > 0.0) break; sh = min(sh, clamp((q.z - sea(q.xy)) / (0.22 * k) + 0.75, 0.0, 1.0)); }
  sh *= sunlit(P + vec3(0.0, 0.0, 0.02)); float ao = clamp(0.55 + 0.45 * (P.z - textureLod(tSea, baked(P.xy), 0.0).r * 0.0 - (-D + 0.25 + uSea * 4.1 * 0.5)) / (uSea * 2.4 + 0.2), 0.25, 1.0) * mix(texture2D(tBake, baked(P.xy)).r, 1.0, 0.45);
  float day = 0.84 * (0.92 * max(dot(n, uSun), 0.0) * sh + 0.50 * ao * (0.55 + 0.45 * n.z));
  float d = texture2D(tSea, baked(P.xy)).g, k = smoothstep(0.30, 0.70, d); vec3 l2 = normalize(vec3(-0.75, 0.42, 0.42)); float s2 = pow(max(dot(n, l2), 0.0), 1.2), sp = pow(max(dot(reflect(rd, n), l2), 0.0), 22.0);
  float lamp = mix(0.010 + 0.10 * s2, 0.07 + 1.05 * s2, k) * mix(0.35, 1.0, sh) * (0.35 + 0.65 * ao) + 0.55 * sp * (1.0 - k) + 0.25 * k * pow(1.0 - max(n.z, 0.0), 2.0);
  return tone(day * uDay + lamp * uLamp);
}
float scene(vec3 ro, vec3 rd, float dist, vec2 clip){
  ivec2 z; vec4 Z; vec3 n; float t = walk(ro, rd, z, Z, n); if (uW.w > 0.003) { float v = flowing(ro, rd, t, (dist + t) * uPx); if (v >= 0.0) return v; } vec3 P = ro + rd * t; vec2 g = grid(P.xy); float f = (dist + t) * uPx, h = P.z + D; bool floorHit = n.z > 0.5 && Z.r < 0.4, top = n.z > 0.5 && !floorHit;
  int id = int(Z.g + 0.5);
  /* 모형: 해 + 하늘 */
  vec4 B = texture2D(tBake, baked(P.xy + n.xy * 0.22)); float sky = B.r + (B.g - B.r) * uW.x + (B.b - B.r) * uW.y; sky = top ? mix(sky, 1.0, 0.75) : n.z > 0.5 ? sky : mix(sky * 0.75, 1.0, smoothstep(0.0, 3.2, h)) * 0.62;
  float day = 0.0; if (uDay > 0.003) { float s = max(dot(n, uSun), 0.0); if (s > 0.0) s *= sunlit(P + n * 0.012); day = 0.84 * (0.92 * s + 0.50 * sky); }
  /* 불이 꺼진 뒤 */
  float lit = 0.0; if (uLamp > 0.003) {
    float G = texture2D(tGlow, baked(P.xy + n.xy * 0.2)).r; float E = 0.0, a = 0.36;
    if (uW.x > 0.003) {
      if (floorHit && id > 0 && id < 100) { vec4 q = texelFetch(tRoom, ivec2(id - 1, 0), 0), q2 = texelFetch(tRoom, ivec2(id - 1, 1), 0); vec2 p = P.xy - q.xy; vec2 e = q.zw; E = art(int(q2.x + 0.5), p, e, q2.y, uT, f) * Z.a; a = 0.22; }
      else if (id > 100 && id < 200) { E = top ? 0.95 * Z.a : 0.0; a = 0.7; }
      float w = top ? 0.30 : n.z > 0.5 ? 1.0 : 0.85 * exp(-h * 0.42);
      lit += uW.x * (E + a * G * w * (0.35 + 0.65 * sky));
    }
    if (uW.y > 0.003) {
      float e = 0.0, haze = exp(-h * 0.75);
      if (id >= 200 && n.z < 0.5) { float u = n.x != 0.0 ? g.y : g.x, gz = max(abs(dot(n, rd)), 0.06); e = 1.25 * glassy(u + (n.x > 0.0 ? 0.13 : 0.0), h, float(id) + n.x * 3.0 + n.y * 5.0, f, f / gz, Z.a); e += 0.028 * max(dot(n, vec3(-0.6, 0.6, 0.5)), 0.0); }
      else if (top) { e = 0.030 + 0.035 * h11(float(id) * 1.9); }
      else if (floorHit && Z.b > 0.5) {
        vec2 q = fract(g) - 0.5; float k = 0.0;
        for (int i = 0; i < 2; i++) { if ((i == 0 && Z.b == 2.0) || (i == 1 && Z.b == 1.0)) continue; float along = i == 0 ? g.y : g.x, across = i == 0 ? q.x : q.y, id2 = i == 0 ? floor(g.x) : floor(g.y) + 50.0;
          for (int j = 0; j < 2; j++) { float sgn = j == 0 ? 1.0 : -1.0, x = fract(along * 0.24 * sgn - uT * (0.40 + 0.12 * h11(id2 + float(j))) + h11(id2 * 1.7 + float(j) * 5.0)); float hd = exp(-(1.0 - x) * 7.0) + 0.5 * exp(-(1.0 - fract(x + 0.47)) * 10.0); k += (j == 0 ? 1.5 : 0.7) * hd * line(abs(across - 0.17 * sgn), 0.055, f); } }
        e = 0.10 + k; }
      e += (0.30 * G) * haze * (n.z > 0.5 ? 1.0 : 0.8) * (0.4 + 0.6 * sky);
      lit += uW.y * e;
    }
    if (uW.z > 0.003) {                                                                         /* 밟히면 켜지는 바닥 */
      vec2 q = abs(fract(g) - 0.5); float e = n.z > 0.5 ? Z.b * (0.72 + 0.28 * smoothstep(0.42, 0.1, max(q.x, q.y))) * 1.35 * step(0.5, Z.a) : 0.0;
      lit += uW.z * (e + 0.42 * G * (n.z > 0.5 ? 0.45 : exp(-h * 0.5)) + 0.012 * sky);
    }
  }
  return tone(day * uDay + lit * uLamp);
}
void main(){
  vec2 jx = dFdx(vP.xy), jy = dFdy(vP.xy), g = grid(vP.xy), c = floor(g), f = g - c; float px = max(length(jx), length(jy));
  /* 테두리: 앞면과 나란한 띠. 칸의 네 변과 네 귀에서 */
  ivec2 z = ivec2(c) * 2 + 1; vec4 fl = step(vec4(D - 0.002), vec4(texelFetch(tZone, z + ivec2(-1, 0), 0).r, texelFetch(tZone, z + ivec2(1, 0), 0).r, texelFetch(tZone, z + ivec2(0, -1), 0).r, texelFetch(tZone, z + ivec2(0, 1), 0).r)),
    e = clamp((vec4(R) - vec4(f.x, 1.0 - f.x, f.y, 1.0 - f.y)) / px + 0.5, 0.0, 1.0); vec4 m = e * fl; float k = max(max(m.x, m.y), max(m.z, m.w)), lid = step(D - 0.002, texelFetch(tZone, z, 0).r);
  vec4 fc = step(vec4(D - 0.002), vec4(texelFetch(tZone, z + ivec2(-1, -1), 0).r, texelFetch(tZone, z + ivec2(1, -1), 0).r, texelFetch(tZone, z + ivec2(-1, 1), 0).r, texelFetch(tZone, z + ivec2(1, 1), 0).r)), kc = fc * vec4(min(e.x, e.z), min(e.y, e.z), min(e.x, e.w), min(e.y, e.w)); k = max(max(k, lid), max(max(kc.x, kc.y), max(kc.z, kc.w)));
  float v = 0.0; if (k < 0.999) {
    vec2 lo = mix(vec2(0.0), vec2(R + 1e-3), fl.xz), hi = mix(vec2(1.0), vec2(1.0 - R - 1e-3), fl.yw);
    for (int i = 0; i < SS; i++) { vec2 o = SS == 1 ? vec2(0.0) : i == 0 ? vec2(0.25, 0.125) : vec2(-0.25, -0.125); vec2 q = vP.xy + jx * o.x + jy * o.y, gq = clamp(grid(q) - c, lo, hi) + c; vec3 P = vec3(gq.x - 16.0, 17.0 - gq.y, 0.0), rd = P - uEye; float L = length(rd); v += scene(P, rd / L, L, vec2(0.0)) / float(SS); }
  }
  v = mix(v, uRim, k);
  gl_FragColor = vec4(vec3(pow(v, 1.0 / 2.2)) + (ign(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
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
    vec3 P = P0 + rd * t; n = (P - vC.xyz) / vC.w; vec3 l = turn(n, vQ); float band = smoothstep(0.20, 0.17, abs(l.y)), pole = smoothstep(0.905, 0.925, abs(l.y)), v = 0.0;
    if (uDay > 0.003) { float s = max(dot(n, uSun), 0.0); if (s > 0.0) s *= sunlit(P + n * 0.02); v += uDay * (0.86 - 0.52 * max(band, pole)) * (0.92 * s + 0.36 * (0.5 + 0.5 * n.z) + 0.16 * (0.5 - 0.5 * n.z)); }
    if (uLamp > 0.003) { vec3 rf = reflect(rd, n); float fr = 0.05 + 0.95 * pow(1.0 - max(-dot(n, rd), 0.0), 4.0), G = texture2D(tGlow, baked(P.xy + n.xy * vC.w * 0.9)).r, hi = pow(max(dot(rf, normalize(vec3(-0.36, 0.5, 0.79))), 0.0), 90.0); v += uLamp * (G * (0.10 + 0.95 * pow(0.5 - 0.5 * n.z, 1.4)) * mix(0.32, 1.0, max(band, pole)) + 0.030 + 0.9 * hi + fr * 0.45 * G * step(rf.z, 0.15) + 0.10 * max(band, pole)); }
    sum += vec4(vec3(tone(v)), 1.0) * uFade;
#endif
  }
  sum *= 0.25; if (sum.a < 0.002) discard; vec3 c = sum.rgb / max(sum.a, 1e-3); gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)) * sum.a, sum.a);
}`;
const SIDE_VS = /* glsl */`
attribute vec4 aSeg; attribute float aTone; varying vec2 vS;
void main(){ float z = -position.y * ${DEEP.toFixed(1)}; vS = vec2(aTone, position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(mix(aSeg.xy, aSeg.zw, position.x), z, 1.0); }`;
const SIDE_FS = /* glsl */`varying vec2 vS; void main(){ gl_FragColor = vec4(vec3(pow(vS.x * (1.0 - 0.35 * vS.y), 1.0 / 2.2)), 1.0); }`;
const SHADE_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SHADE_FS = 'uniform sampler2D tShade; uniform float uK; varying vec2 vUv; void main(){ float a = texture2D(tShade, vUv).r * uK; if (a > 0.0004) a += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; gl_FragColor = vec4(0.0, 0.0, 0.0, max(a, 0.0)); }';

export function createCast({ renderer, cells, tier, shade }){
  const on = new Uint8Array(CW * CH), at = (x, y) => (x < 0 || y < 0 || x >= CW || y >= CH ? 0 : on[y * CW + x]); for (const c of cells) on[Math.round(c.gy + 16.5) * CW + Math.round(c.gx + 16.5)] = 1;
  const rnd = rng(7), zi = (i, j) => j * ZW + i, NZ = ZW * ZH;
  /* ── 토막마다 바뀌지 않는 값 ── */
  const frame = new Uint8Array(NZ), planH = new Float32Array(NZ), cityH = new Float32Array(NZ), planId = new Float32Array(NZ), cityId = new Float32Array(NZ), planAt = new Float32Array(NZ), cityAt = new Float32Array(NZ), road = new Uint8Array(NZ);
  const around = (i, j) => { const xs = i & 1 ? [(i - 1) / 2] : [i / 2 - 1, i / 2], ys = j & 1 ? [(j - 1) / 2] : [j / 2 - 1, j / 2], o = []; for (const y of ys) for (const x of xs) o.push([x, y]); return o; };   /* 토막에 닿은 칸들 */
  for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) frame[zi(i, j)] = around(i, j).every(([x, y]) => at(x, y)) ? 0 : 1;
  /* 기획 · 연출: 방 나누기 → 벽 → 문 */
  const room = new Int8Array(CW * CH).fill(-1), rm = (x, y) => (at(x, y) ? room[y * CW + x] : -1);
  PLAN.forEach(([x, y, w, h], k) => { for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) if (at(c, r) && room[r * CW + c] < 0) room[r * CW + c] = k; });
  for (let again = 1; again;) { again = 0; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (at(x, y) && room[y * CW + x] < 0) { const n = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].map(([a, b]) => rm(a, b)).find((v) => v >= 0); if (n !== undefined) { room[y * CW + x] = n; again = 1; } } }
  const kinds = PLAN.map((p) => p[4]); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (at(x, y) && room[y * CW + x] < 0) { const k = kinds.length, q = [[x, y]]; kinds.push([0, 2, 6, 7][k % 4]); room[y * CW + x] = k; while (q.length) { const [a, b] = q.pop(); for (const [c, d] of [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]]) if (at(c, d) && room[d * CW + c] < 0) { room[d * CW + c] = k; q.push([c, d]); } } }   /* 어느 방에도 닿지 않는 토막은 저마다 방 하나 */
  const info = kinds.map((kind, k) => { let x0 = 99, x1 = -1, y0 = 99, y1 = -1, n = 0; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (rm(x, y) === k) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); n++; } return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2, h: (y1 - y0) / 2, n, kind, at: 9 }; });
  const doors = []; for (let r = 1; r < ROUTE.length; r++) {
    const a = ROUTE[r - 1], b = ROUTE[r], E = []; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (rm(x, y) === a) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (rm(x + dx, y + dy) === b) E.push([x * 2 + 1 + dx, y * 2 + 1 + dy]);
    if (E.length) { const m = E[Math.floor(E.length / 2)]; doors.push([a, b, m[0], m[1]]); }
  }
  const isDoor = new Set(doors.map((d) => zi(d[2], d[3])));
  ROUTE.forEach((k, r) => { if (info[k].at === 9) info[k].at = r; });
  let rest = ROUTE.length; info.forEach((q) => { if (q.at === 9 && q.n) q.at = 6 + (rest++ - ROUTE.length) * 1.1; });
  const WALL = 2.5;
  for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) {
    const z = zi(i, j), n = around(i, j); if (frame[z]) continue;
    const ks = n.map(([x, y]) => rm(x, y)), same = ks.every((k) => k === ks[0]);
    planId[z] = same ? ks[0] + 1 : 0; planAt[z] = Math.min(...ks.map((k) => info[k].at)); if (!same && !isDoor.has(z)) planH[z] = WALL;
  }
  info.forEach((q, k) => { if (q.kind === 3 && q.n > 8) { const i = Math.round(q.x * 2), j = Math.round(q.y * 2); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const z = zi(i + a, j + b); if (!frame[z] && planId[z] === k + 1) { planH[z] = 1.1; planId[z] = 101 + k; } } } });
  /* 그래픽 · 영상: 큰길을 내고 남은 칸을 건물로 묶는다 */
  const lot = new Int16Array(CW * CH).fill(-1), avenue = (x, y) => ((x === 5 && y > 4 && y < 27) || (x === 12 && y < 12) ? 1 : 0) + ((y === 6 && x < 17) || (y === 12 && x < 12) || (y === 18 && x < 8) || (y === 20 && x > 17 && x < 23) ? 2 : 0), blocks = [];
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (at(x, y) && avenue(x, y)) lot[y * CW + x] = -2;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (at(x, y) && lot[y * CW + x] === -1) {
    const c = rnd(), [w, h] = (c < 0.30 ? [[2, 2], [2, 1], [1, 2], [1, 1]] : c < 0.5 ? [[2, 1], [1, 1]] : c < 0.72 ? [[1, 2], [1, 1]] : [[1, 1]]).find(([w, h]) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (!at(x + a, y + b) || lot[(y + b) * CW + x + a] !== -1) return false; return true; });
    const d = ((x + w / 2 - 9) ** 2 + (y + h / 2 - 9.5) ** 2) / 52, k = blocks.length, top = Math.min(D - 0.35, 0.55 + 0.9 * rnd() + (3.9 * Math.exp(-d) + 0.8) * (0.35 + 0.65 * rnd())); blocks.push({ x, y, w, h, top, at: Math.sqrt(d) * 0.55 + rnd() * 0.5 });
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) lot[(y + b) * CW + x + a] = k;
  }
  for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) {
    const z = zi(i, j); if (frame[z]) continue; const ks = around(i, j).map(([x, y]) => lot[y * CW + x]), same = ks.every((k) => k === ks[0]);
    if (same && ks[0] >= 0) { cityH[z] = blocks[ks[0]].top; cityId[z] = 200 + ks[0]; cityAt[z] = blocks[ks[0]].at; } else if (ks.some((k) => k === -2)) road[z] = Math.max(...around(i, j).map(([x, y]) => (lot[y * CW + x] === -2 ? avenue(x, y) : 0)));
  }
  const hz = (H, gx, gy) => { const cx = Math.floor(gx), cy = Math.floor(gy); if (!at(cx, cy)) return D; const fx = gx - cx, fy = gy - cy, z = zi(cx * 2 + 1 - (fx < R) + (fx > 1 - R), cy * 2 + 1 - (fy < R) + (fy > 1 - R)); return frame[z] ? D : H[z]; };
  const tex = (a, w, h, f, near) => { const t = new DataTexture(a, w, h, f, FloatType); t.magFilter = t.minFilter = near ? NearestFilter : LinearFilter; if (!near) t.internalFormat = f === RedFormat ? 'R16F' : 'RGBA16F'; t.needsUpdate = true; return t; };
  const zone = new Float32Array(NZ * 4), glow = new Float32Array(BW * BH), tZone = tex(zone, ZW, ZH, RGBAFormat, true), tGlow = tex(glow, BW, BH, RedFormat);
  const roomA = new Float32Array(info.length * 8); info.forEach((q, k) => { roomA.set([q.x - 16, 17 - q.y, q.w, q.h], k * 4); roomA.set([q.kind, k * 1.7, 0, 0], (info.length + k) * 4); }); const tRoom = tex(roomA, info.length, 2, RGBAFormat, true);
  /* 방마다의 불빛이 벽과 바닥에 닿는 모양 (벽은 막고 문으로는 샌다) */
  const lamps = info.map(() => null), lampOf = (k) => {
    const q = info[k], S = 7, x0 = Math.max(0, Math.floor((q.x - q.w - S) * Q)), x1 = Math.min(BW, Math.ceil((q.x + q.w + S) * Q)), y0 = Math.max(0, Math.floor((q.y - q.h - S) * Q)), y1 = Math.min(BH, Math.ceil((q.y + q.h + S) * Q)), w = x1 - x0, a = new Float32Array(w * (y1 - y0)), pts = [[0, 0], [-0.45, -0.4], [0.45, 0.4], [0.45, -0.4], [-0.45, 0.4]].map(([u, v]) => [q.x + u * q.w, q.y + v * q.h]).filter(([u, v]) => rm(Math.floor(u), Math.floor(v)) === k), hh = 1.5;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const gx = (x + 0.5) / Q, gy = (y + 0.5) / Q; if (!at(Math.floor(gx), Math.floor(gy))) continue; const own = rm(Math.floor(gx), Math.floor(gy)) === k; let s = 0;
      for (const [lx, ly] of pts) { const dx = lx - gx, dy = ly - gy, d2 = dx * dx + dy * dy; if (d2 > S * S * 1.6) continue; let v = 1; if (!own) for (let n = Math.ceil(Math.sqrt(d2) / 0.17), i = 1; i < n; i++) if (hz(planH, gx + dx * i / n, gy + dy * i / n) > 1.6) { v = 0; break; } if (v) s += hh * hh * hh / Math.pow(d2 + hh * hh, 1.5); }
      a[(y - y0) * w + x - x0] = s / pts.length * 2.1;
    }
    return { x0, y0, w, h: y1 - y0, a };
  };
  /* 거리에서 번지는 빛 */
  const street = new Float32Array(BW * BH); { const t = new Float32Array(BW * BH); for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) t[y * BW + x] = lot[Math.floor(y / Q) * CW + Math.floor(x / Q)] === -2 ? 1 : 0; const r = 5, b = new Float32Array(BW * BH); let s = t; for (let k = 0; k < 2; k++) { for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { let v = 0; for (let i = -r; i <= r; i++) v += x + i >= 0 && x + i < BW ? s[y * BW + x + i] : 0; b[y * BW + x] = v / (2 * r + 1); } for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { let v = 0; for (let i = -r; i <= r; i++) v += y + i >= 0 && y + i < BH ? b[(y + i) * BW + x] : 0; street[y * BW + x] = v / (2 * r + 1); } s = Float32Array.from(street); } }

  const form = new Float32Array(NZ * 4); for (let z = 0; z < NZ; z++) form.set(frame[z] ? [D, D, D, 1] : [0, planH[z], cityH[z], 0], z * 4);
  const tForm = tex(form, ZW, ZH, RGBAFormat, true), sky = new WebGLRenderTarget(CW * 8, CH * 8, { type: HalfFloatType, depthBuffer: false }), quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: BAKE_FS, uniforms: { tForm: { value: tForm } }, depthTest: false, depthWrite: false })), flat = new Scene(); quad.frustumCulled = false; flat.add(quad);
  const sea = new WebGLRenderTarget(CW * 14, CH * 14, { type: HalfFloatType, depthBuffer: false }), skyMat = quad.material, seaMat = new ShaderMaterial({ vertexShader: skyMat.vertexShader, fragmentShader: SEA_FS, uniforms: { uT: { value: 0 } }, depthTest: false, depthWrite: false });

  /* ── 그릴 것 ── */
  const U = { tZone: { value: tZone }, tBake: { value: sky.texture }, tGlow: { value: tGlow }, tRoom: { value: tRoom }, tForm: { value: tForm }, uFade: { value: 1 }, tSea: { value: sea.texture }, uSea: { value: 0 }, uEye: { value: new Vector3() }, uSun: { value: new Vector3(-0.44, 0.58, 0.95).normalize() }, uW: { value: new Float32Array(4) }, uPx: { value: 1e-3 }, uT: { value: 0 }, uDay: { value: 1 }, uLamp: { value: 0 }, uRim: { value: 0.395 } };
  const house = new Group(), mats = [], geos = [], add = (g, m, o = 0) => { const q = new Mesh(g, m); q.frustumCulled = false; q.renderOrder = o; house.add(q); mats.push(m); geos.push(g); return q; };
  const runs = []; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (at(x, y)) { const a = x; while (at(x, y)) x++; runs.push((a + x) / 2 - 16, 16.5 - y, (x - a) / 2, 0.5); }
  const fg = new InstancedBufferGeometry(), pl = new PlaneGeometry(1, 1); fg.setAttribute('position', pl.getAttribute('position')); fg.setIndex(pl.getIndex()); fg.instanceCount = runs.length / 4; fg.setAttribute('aBox', new InstancedBufferAttribute(new Float32Array(runs), 4));
  add(fg, new ShaderMaterial({ vertexShader: BOX_VS, fragmentShader: BOX_FS, uniforms: U, defines: { SS: tier > 1 ? 2 : 1, NS: 26, NL: tier > 0 ? 16 : 10, NF: tier > 0 ? 22 : 14 } }));
  const seg = [], tones = []; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (at(x, y)) for (const [dx, dy, a, b, c, d, t] of [[0, -1, x, y, x + 1, y, 0.50], [-1, 0, x, y + 1, x, y, 0.30], [1, 0, x + 1, y, x + 1, y + 1, 0.115], [0, 1, x + 1, y + 1, x, y + 1, 0.085]]) if (!at(x + dx, y + dy)) { seg.push(a - 16, 17 - b, c - 16, 17 - d); tones.push(t); }
  const sg = new InstancedBufferGeometry(); sg.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); sg.setIndex([0, 1, 2, 0, 2, 3]); sg.instanceCount = tones.length; sg.setAttribute('aSeg', new InstancedBufferAttribute(new Float32Array(seg), 4)); sg.setAttribute('aTone', new InstancedBufferAttribute(new Float32Array(tones), 1));
  add(sg, new ShaderMaterial({ vertexShader: SIDE_VS, fragmentShader: SIDE_FS }));
  if (shade) { const g = new PlaneGeometry(shade.w, shade.h); g.translate(shade.w / 2 - 26, 25 - shade.h / 2, PAPER); add(g, new ShaderMaterial({ vertexShader: SHADE_VS, fragmentShader: SHADE_FS, uniforms: { tShade: { value: shade.tex }, uK: { value: 0.52 } }, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor }), -1); }
  const scene = new Scene(); scene.add(house); const cam = new PerspectiveCamera(), inv = new Matrix4();
  { const rt = renderer.getRenderTarget(); renderer.setRenderTarget(sky); renderer.render(flat, cam); renderer.setRenderTarget(rt); }

  /* ── 공: 판이 기운 쪽으로 구른다 (반지름만큼 벽에서 떨어지고, 서로 밀어낸다) ── */
  const balls = [], tile = new Float32Array(CW * CH), free = (x, y, r) => { for (let b = Math.floor(y - r - 1); b <= y + r + 1; b++) for (let a = Math.floor(x - r - 1); a <= x + r + 1; a++) if (!at(a, b)) { const u = x - Math.max(a, Math.min(a + 1, x)), v = y - Math.max(b, Math.min(b + 1, y)); if (u * u + v * v < (r + R) * (r + R)) return false; } return balls.every((q) => (q.x - x) ** 2 + (q.y - y) ** 2 > (q.r + r) ** 2); };
  for (const [r, n] of tier > 0 ? [[1.7, 1], [1.25, 4], [0.92, 11], [0.66, 26], [0.38, 34]] : [[1.7, 1], [1.25, 3], [0.92, 8], [0.66, 16], [0.38, 18]]) for (let k = 0, t = 0; k < n && t < 4000; t++) { const x = rnd() * CW, y = rnd() * CH; if (free(x, y, r)) { balls.push({ x, y, x0: x, y0: y, u: 0, v: 0, r, q: [0, 0, 0, 1], at: rnd() * 0.5 }); k++; } }
  const nB = balls.length, bG = new InstancedBufferGeometry(), aBall = new InstancedBufferAttribute(new Float32Array(nB * 4), 4), aSpin = new InstancedBufferAttribute(new Float32Array(nB * 4), 4); bG.setAttribute('position', pl.getAttribute('position')); bG.setIndex(pl.getIndex()); bG.instanceCount = nB; bG.setAttribute('aBall', aBall); bG.setAttribute('aSpin', aSpin);
  const ballMat = (d) => new ShaderMaterial({ vertexShader: BALL_VS, fragmentShader: BALL_FS, uniforms: U, defines: { NS: 26, NL: tier > 0 ? 12 : 8, ...d }, transparent: true, premultipliedAlpha: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, depthTest: false, depthWrite: false });
  const shades = add(bG, ballMat({ BIG: '2.6', SHADOW: 1 }), 1), marbles = add(bG, ballMat({ BIG: '1.25' }), 2);
  function roll(dt, ax, ay){
    const n = Math.max(1, Math.ceil(dt / 0.007)), h = dt / n, fr = Math.exp(-h * 0.55);
    for (let s = 0; s < n; s++) {
      for (const b of balls) { b.u = (b.u + ax * h) * fr; b.v = (b.v + ay * h) * fr; b.x += b.u * h; b.y += b.v * h; }
      for (let i = 0; i < nB; i++) for (let j = i + 1, a = balls[i]; j < nB; j++) { const b = balls[j], dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= m * m || d2 < 1e-9) continue; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, wa = b.r ** 3 / (a.r ** 3 + b.r ** 3), o = m - d, vn = (b.u - a.u) * nx + (b.v - a.v) * ny; a.x -= nx * o * wa; a.y -= ny * o * wa; b.x += nx * o * (1 - wa); b.y += ny * o * (1 - wa); if (vn < 0) { const k = 1.25 * vn; a.u += k * nx * wa; a.v += k * ny * wa; b.u -= k * nx * (1 - wa); b.v -= k * ny * (1 - wa); } }
      for (const b of balls) for (let y = Math.floor(b.y - b.r - 1), y1 = b.y + b.r + 1; y <= y1; y++) for (let x = Math.floor(b.x - b.r - 1), x1 = b.x + b.r + 1; x <= x1; x++) if (!at(x, y)) { const dx = b.x - Math.max(x, Math.min(x + 1, b.x)), dy = b.y - Math.max(y, Math.min(y + 1, b.y)), d2 = dx * dx + dy * dy, m = b.r + R; if (d2 >= m * m || d2 < 1e-9) continue; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, vn = b.u * nx + b.v * ny; b.x += nx * (m - d); b.y += ny * (m - d); if (vn < 0) { b.u -= 1.25 * vn * nx; b.v -= 1.25 * vn * ny; } }
    }
    for (const b of balls) {                                                                     /* 굴러간 만큼 돌린다 (아래로 갈수록 y 가 커지는 칸 좌표 → 건물 좌표) */
      const vx = b.u, vy = -b.v, sp = Math.hypot(vx, vy); if (sp > 1e-3) { const a = -sp * dt / b.r / 2, k = Math.sin(a) / sp, q = [vy * -k, vx * k, 0, Math.cos(a)], [x, y, z, w] = b.q; b.q = [x * q[3] + w * q[0] + y * q[2] - z * q[1], y * q[3] + w * q[1] + z * q[0] - x * q[2], z * q[3] + w * q[2] + x * q[1] - y * q[0], w * q[3] - x * q[0] - y * q[1] - z * q[2]]; const l = Math.hypot(...b.q); b.q = b.q.map((v) => v / l); }
      const w = b.r * 0.34; for (let y = Math.floor(b.y - w); y <= b.y + w; y++) for (let x = Math.floor(b.x - w); x <= b.x + w; x++) if (at(x, y)) tile[y * CW + x] = 1;
    }
    const f = Math.exp(-dt * 1.7); for (let i = 0; i < tile.length; i++) tile[i] *= tile[i] < 0.004 ? 0 : f;
  }
  const KS = 13, kern = new Float32Array((KS * 2 + 1) ** 2); for (let y = -KS; y <= KS; y++) for (let x = -KS; x <= KS; x++) { const d2 = (x * x + y * y) / (Q * Q); kern[(y + KS) * (KS * 2 + 1) + x + KS] = 0.30 * Math.pow(1 / (1 + d2 * 0.9), 1.5) * cl(4 - Math.sqrt(x * x + y * y) / KS * 4); }

  /* 지금 모습: s = { plan, city: 저마다 들어선 뒤 흐른 시간(없으면 -1) · day, lamp · t } */
  function build(s){
    const p = s.plan, c = s.city, b = s.ball; U.uW.value[0] = p >= 0 ? 1 : 0; U.uW.value[1] = c >= 0 ? 1 : 0; U.uW.value[2] = b >= 0 ? 1 : 0; glow.fill(0);
    for (let z = 0; z < NZ; z++) {
      const o = z * 4; if (frame[z]) { zone[o] = D; zone[o + 1] = 0; continue; } let h = 0, id = 0, e = 0, a = 0;
      if (p >= 0) { h = planH[z] * out3((p - 0.35 - planAt[z] * 0.045) / 0.6); id = planId[z]; const k = id > 100 ? id - 101 : id - 1; a = k >= 0 ? s.on(info[k].at) : 0; }
      if (c >= 0) { h = cityH[z] * out3((c - 0.3 - cityAt[z] * 0.35) / 0.8); id = cityId[z]; e = road[z]; a = ss(0, 0.5, s.sweep - cityAt[z] * 0.5); }
      if (b >= 0) { const i = z % ZW, j = (z - i) / ZW; if (i & 1 && j & 1) { e = tile[(j - 1) / 2 * CW + (i - 1) / 2]; h = 0.16 * ss(0, 0.5, b) * (1 - 0.8 * e); a = 1; } }
      zone[o] = h; zone[o + 1] = id; zone[o + 2] = e; zone[o + 3] = a;
    }
    U.uW.value[3] = s.sea >= 0 ? 1 : 0; if (s.sea >= 0) { U.uSea.value = out3((s.sea - 0.25) / 1.3); seaMat.uniforms.uT.value = s.t; quad.material = seaMat; const rt = renderer.getRenderTarget(); renderer.setRenderTarget(sea); renderer.render(flat, cam); renderer.setRenderTarget(rt); }
    shades.visible = marbles.visible = b >= 0;
    if (b >= 0) {
      const e = [U.uEye.value.x + 16, 17 - U.uEye.value.y, U.uEye.value.z + D], ord = balls.map((q, i) => [i, (q.x - e[0]) ** 2 + (q.y - e[1]) ** 2 + (q.r - e[2]) ** 2]).sort((u, v) => v[1] - u[1]);
      ord.forEach(([i], k) => { const q = balls[i], g = out3((b - 0.25 - q.at) / 0.5); aBall.setXYZW(k, q.x - 16, 17 - q.y, -D + 0.1 + q.r * (2 * g - 1), q.r); aSpin.setXYZW(k, ...q.q); }); aBall.needsUpdate = aSpin.needsUpdate = true;
      for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const v = tile[y * CW + x]; if (v < 0.02) continue; const cx = x * Q + 2, cy = y * Q + 2; for (let j = Math.max(-KS, -cy); j <= KS && cy + j < BH; j++) for (let i = Math.max(-KS, -cx), o = (cy + j) * BW + cx, k = (j + KS) * (KS * 2 + 1) + KS; i <= KS && cx + i < BW; i++) glow[o + i] += v * kern[k + i]; }
    }
    if (p >= 0) info.forEach((q, k) => { const v = q.n ? s.on(q.at) : 0; if (v < 0.004) return; const l = lamps[k] || (lamps[k] = lampOf(k)); for (let y = 0; y < l.h; y++) for (let x = 0, i = y * l.w, o = (y + l.y0) * BW + l.x0; x < l.w; x++) glow[o + x] += v * l.a[i + x]; });
    if (c >= 0) for (let i = 0; i < glow.length; i++) glow[i] += street[i] * ss(0, 0.8, s.sweep);
    tZone.needsUpdate = tGlow.needsUpdate = true; U.uDay.value = s.day; U.uLamp.value = s.lamp; U.uT.value = s.t;
  }
  return {
    build, info, doors, blocks, balls, roll, tile,
    draw(st){
      const W = st.view[0], H = st.view[1], ez = st.f / st.k; cam.position.set((st.vx - st.cx) / st.k, (st.cy - st.vy) / st.k, ez);
      const near = Math.max(0.02, ez * 0.12), far = ez + 40; cam.projectionMatrix.set(2 * st.f / W, 0, 1 - 2 * st.vx / W, 0, 0, 2 * st.f / H, 2 * st.vy / H - 1, 0, 0, 0, -(far + near) / (far - near), -2 * far * near / (far - near), 0, 0, -1, 0);
      house.rotation.set(st.rx, st.ry, 0); house.updateMatrixWorld(true); U.uEye.value.copy(cam.position).applyMatrix4(inv.copy(house.matrixWorld).invert()); U.uPx.value = 1 / (st.f * renderer.getPixelRatio()); renderer.render(scene, cam);
    },
    dispose(){ for (const x of [tZone, tForm, sky, sea, tGlow, tRoom, ...mats, ...geos]) x.dispose(); }
  };
}
