/* 메인 홈 3D 씬 (three.js) — 로고 픽셀 530칸을 각각 작은 픽셀 큐브 여러 개로 채운다.
   · 첫 입장 (사용자 지정): 초점이 살짝 나간 화면에 크기·깊이가 제각각인 큐브가 떠 있고, 초점이 맞아 가는 동안(0.15초부터) 카메라가 z축으로 천천히 출발해 → 1.7초 동안 일정한 양이
     가속하며 카메라를 스치고(z축, 가까이 지나가는 큐브는 초점 밖이라 흐리고 잔상이 남는다) → 0.45초 동안 촥 빨려 들며 다 지나가 버린다.
     이어 로고 칸들이 소실점에서 튀어나와 가운데부터 바깥으로 촤라락 펼쳐지며 제자리에 급제동해 박힌다 (옆으로 모이지 않는다).
   · 첫 챕터의 빛은 카메라에 달린 조명 (렌즈 약간 위·왼쪽, 카메라를 따라간다, 가까울수록 밝다).
   · 큐브 모서리는 살짝 깎아(베벨) 빛이 모서리에 걸린다 — 입장 중엔 또렷하게, 다 모이면 옅게.
     챕터가 바뀌면 큐브가 GPU 에서 힘으로 새 자리로 날아간다 (날 때만 기운다). 나는 동안엔 속도만큼 짧은 꼬리 + 화면에 옅은 잔상이 남아
     픽셀이 코드·블럭으로 바뀌고 되돌아가는 움직임이 눈에 잘 들어온다.
   · 살아 있는 로고: 칸 단위로 아주 느리게 오르내리는 부드러운 물결 (home.js — 이웃 칸이 함께 움직여 툭 튀지 않는다).
   · 색: 빛을 정면으로 받는 앞면 = 로고 파일 색 #A0A0A0 그대로. 그늘·옆면만 밝기가 달라진다.
   · 빛: 천천히 도는 키 라이트 + 하늘·바닥 반사광. 그림자는 빛에서 본 깊이 지도에서
     가리는 큐브를 찾아 거리만큼 번지게 하는 PCSS — 가까우면 또렷하고 멀면 퍼진다.
   · 배경은 페이지 색 그대로(잉크 = 검정). 페이퍼 챕터에서만 로고 뒤 투명한 벽에 그림자가 남는다.
   · 좌표는 home.js 의 옛 투영(카메라 거리 D, 초점 F px, 화면 중심 cx·cy)과 똑같이 맞춰 frameFor 배치를 그대로 쓴다.
     옛 좌표는 y 아래·z 화면 안쪽, three 는 y 위·z 화면 바깥 → (x, -y, -z)
   · 리뉴얼 (2026-12-25, 시안 B 무대 + C 유리):
     무대 — 잉크 챕터에서 조형물 아래 검은 바닥. 바닥에 깔린 큰 글자(캔버스 텍스처)가 위에서 떨어지는 빛 웅덩이를 받고, 조형물은 바닥에 비친다
            (비친 모습은 바닥에서 튕긴 시선이 조형물 평면에 닿는 자리를 방금 그린 화면에서 읽는다 — 거울처럼 뒤집힌 상, 멀수록 흐리게).
     유리 — DOM 의 유리판 자리(css px)를 받아, 방금 그린 화면을 유리 모양대로 꺾어 다시 그린다. 시선이 유리 앞면에서 꺾여 들어가(스넬 법칙, 굴절률 1.5)
            두께를 지나 뒷면에서 다시 꺾여 나와 조형물 평면에 닿는 자리를 읽는다. 맑은 유리판은 살짝 볼록한 두꺼운 판, 세로 골 유리는 골마다 둥근 기둥 렌즈. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, BoxGeometry, InstancedBufferGeometry,
  InstancedBufferAttribute, Mesh, PlaneGeometry, ShaderMaterial, WebGLRenderTarget, DepthTexture, UnsignedIntType,
  DataTexture, FramebufferTexture, RGBAFormat, FloatType, HalfFloatType, NearestFilter, LinearFilter, LinearMipmapLinearFilter, NoBlending, Vector2, Vector3, Vector4, Matrix4, Euler,
  BufferGeometry, BufferAttribute, CanvasTexture, DoubleSide
} from 'three';
import { Color, gradient } from 'spectral.js';
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js';

const INTRO_END = 3.3, INTRO_RATE = 1.2;   /* 입장 시계 배율: 모든 입장 시각(초)을 이만큼 빨리 — 1.2 = 전체가 같은 비율로 약 0.5초 짧게 (사용자 2026-10-07) */
const NOISE = /* glsl */`
vec4 permute(vec4 x){ return mod(((x * 34.0) + 1.0) * x, 289.0); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy)), x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz), l = 1.0 - g, i1 = min(g.xyz, l.zxy), i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx, x2 = x0 - i2 + C.yyy, x3 = x0 - D.yyy;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  vec3 ns = 0.142857142857 * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z), x_ = floor(j * ns.z), y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy, y = y_ * ns.x + ns.yyyy, h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy), b1 = vec4(x.zw, y.zw), s0 = floor(b0) * 2.0 + 1.0, s1 = floor(b1) * 2.0 + 1.0, sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy, a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x), p1 = vec3(a0.zw, h.y), p2 = vec3(a1.xy, h.z), p3 = vec3(a1.zw, h.w);
  vec4 nr = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= nr.x; p1 *= nr.y; p2 *= nr.z; p3 *= nr.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0); m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
vec3 snoise3(vec3 x){ return vec3(snoise(x), snoise(vec3(x.y - 19.1, x.z + 33.4, x.x + 47.2)), snoise(vec3(x.z + 74.2, x.x - 124.5, x.y + 99.4))); }
vec3 curl(vec3 p){
  const float e = 0.1; vec3 dx = vec3(e, 0.0, 0.0), dy = vec3(0.0, e, 0.0), dz = vec3(0.0, 0.0, e);
  vec3 x0 = snoise3(p - dx), x1 = snoise3(p + dx), y0 = snoise3(p - dy), y1 = snoise3(p + dy), z0 = snoise3(p - dz), z1 = snoise3(p + dz);
  vec3 c = vec3(y1.z - y0.z - z1.y + z0.y, z1.x - z0.x - x1.z + x0.z, x1.y - x0.y - y1.x + y0.x);
  return c * inversesqrt(dot(c, c) + 1e-4);
}`;

/* 목표: A(이전 자리, w = 첫 입장 때 붙잡히기 시작하는 시각) → B(새 자리, w = 바꾸는 시각). 큐브마다 바꾸는 시각이 달라 물결처럼 옮겨 간다 */
const VEL = /* glsl */`
uniform float uTime, uDt, uSnap, uRamp;
uniform sampler2D tA, tB;
${NOISE}
void main(){
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  if (uSnap > 0.5) { gl_FragColor = vec4(0.0); return; }
  vec4 P = texture2D(texturePosition, uv), V = texture2D(textureVelocity, uv), A = texture2D(tA, uv), B = texture2D(tB, uv);
  vec3 T = uTime < B.w ? A.xyz : B.xyz, p = P.xyz, v = V.xyz, d = T - p;
  float hold = smoothstep(A.w, A.w + uRamp, uTime);                                    /* 붙잡히기 전엔 제자리 (화면 격자) */
  float swirl = min(1.0, length(d) * 0.1) * hold;                                     /* 날아가는 동안만 살짝 소용돌이 */
  vec3 desired = d * 7.5 * hold;
  float dl = length(desired); if (dl > 70.0) desired *= 70.0 / dl;
  if (swirl > 0.01) desired += curl(p * 0.05 + vec3(0.0, 0.0, uTime * 0.1)) * 2.5 * swirl;
  gl_FragColor = vec4(v + (desired - v) * (1.8 + 12.0 * hold) * uDt, 0.0);
}`;

const POS = /* glsl */`
uniform float uTime, uDt, uSnap, uRamp;
uniform sampler2D tA, tB;
void main(){
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 P = texture2D(texturePosition, uv), V = texture2D(textureVelocity, uv), A = texture2D(tA, uv), B = texture2D(tB, uv);
  if (uSnap > 0.5) { gl_FragColor = vec4(uTime < B.w ? A.xyz : B.xyz, 1.0); return; }
  gl_FragColor = vec4(P.xyz + V.xyz * uDt, smoothstep(A.w, A.w + uRamp, uTime));      /* w: 붙잡힌 정도 */
}`;

/* 빛·그림자 공용 */
const LIGHT = /* glsl */`
uniform sampler2D tShadow;
uniform mat4 uLVP;
uniform float uLRange, uSoft, uShadowW, uTexel, uLI, uPoolR, uMode;
uniform vec3 uL, uLCol;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec2 vogel(int i, int n, float phi){ float r = sqrt((float(i) + 0.5) / float(n)), t = float(i) * 2.39996323 + phi; return r * vec2(cos(t), sin(t)); }
float pcss(vec3 pW, float bias){
  vec3 sc = (uLVP * vec4(pW, 1.0)).xyz * 0.5 + 0.5;
  if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0) return 1.0;
  float dr = sc.z - bias / uLRange, phi = ign(gl_FragCoord.xy) * 6.2831853, sr = uSoft * 9.0 / uShadowW, sum = 0.0, cnt = 0.0;
  for (int i = 0; i < NB; i++) { float d = texture2D(tShadow, sc.xy + vogel(i, NB, phi) * sr).r; if (d < dr) { sum += d; cnt += 1.0; } }
  if (cnt < 0.5) return 1.0;
  float pen = clamp((dr - sum / cnt) * uLRange * uSoft / uShadowW, uTexel * 1.5, sr), lit = 0.0;
  for (int i = 0; i < NP; i++) lit += step(dr, texture2D(tShadow, sc.xy + vogel(i, NP, phi + 1.7) * pen).r);
  return lit / float(NP);
}
float spot(vec3 pW){ vec3 a = pW - uL * dot(pW, uL); return exp(-dot(a, a) / (uPoolR * uPoolR)); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 outColor(vec3 c){ return pow(aces(c * 1.1), vec3(1.0 / 2.2)) + (ign(gl_FragCoord.xy + 17.0) - 0.5) / 255.0; }`;

/* 첫 입장 (위치는 시간으로 바로 계산 — 시뮬레이션 밖, 큐브는 이미 제자리에 있다):
   field — 큐브 5% 가 크기 제각각인 정육면체로 굴러가며 0.15초 떠 있다가 1.7초 가속(속도 ∝ 진행² — 초점이 맞아 가는 동안 이미 앞으로 나아간다). 카메라를 지나치면 저 멀리서
           새 자리·새 크기로 다시 나타나 양이 일정하다. 막판 0.45초는 촥 빨려 들며(∝ 진행²) 다시 나타나지 않고 다 지나가 버린다.
           꼬리 = 큐브가 직전 0.08초 동안 실제로 지나온 길 (그 시각 위치를 다시 계산해 뒷면을 그곳에 둔다) → 프레임 사이가 끊기지 않는 잔상.
   land  — 로고 칸(4×4 큐브 한 덩어리)이 통째로 제자리 바로 뒤 먼 곳(-300)에서 z 축을 따라 날아와 급제동(진행⁴)하며 박힌다.
           원근 때문에 소실점에서 튀어나와 바깥으로 펼쳐지는 것처럼 보이고, 순서도 가운데부터 바깥으로. 박히는 순간 살짝 번쩍이며 툭 */
const FIELD = /* glsl */`
const float F_FLOAT = 0.15, F_ACC = 1.7, F_SUCK = 0.45, F_RANGE = 240.0, F_VMAX = 480.0, F_VTOP = 1700.0;
const float L_START = 2.05, L_SPREAD = 0.38, L_DUR = 0.6, L_DEPTH = 300.0, TRAIL = 0.08, INTRO_END = ${INTRO_END.toFixed(2)};
float fh(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fh(i), fh(i + vec2(1.0, 0.0)), f.x), mix(fh(i + vec2(0.0, 1.0)), fh(i + 1.0), f.x), f.y); }
float fdist(float T){                                                                     /* 카메라가 앞으로 나아간 거리 (떠 있다가 가속 → 빨려 듦) */
  float ta = clamp(T, 0.0, F_FLOAT + F_ACC), ua = clamp((ta - F_FLOAT) / F_ACC, 0.0, 1.0), us = clamp((T - F_FLOAT - F_ACC) / F_SUCK, 0.0, 1.0);
  return 3.0 * ta + (F_VMAX - 3.0) * F_ACC * ua * ua * ua / 3.0 + F_VMAX * F_SUCK * us + (F_VTOP - F_VMAX) * F_SUCK * us * us * us / 3.0;
}
vec3 field(vec2 id, float T, out vec3 size, out float bright, out vec4 rot, out float cyc){   /* T: 입장 시각 (꼬리는 조금 전 시각으로 다시 부른다) */
  float dist = fdist(T);
  float r0 = fh(id * 297.0 + 3.3), c = r0 * F_RANGE + dist, k = floor(c / F_RANGE), fr = fract(c / F_RANGE);
  float ks = floor((r0 * F_RANGE + 3.0 * (F_FLOAT + F_ACC) + (F_VMAX - 3.0) * F_ACC / 3.0) / F_RANGE);   /* 빨려 들기 시작할 때의 바퀴 */
  float z = uCamZ + 1.0 - F_RANGE + fr * F_RANGE;                                         /* 멀리서 카메라 뒤까지 한 바퀴 */
  vec2 kid = id + k * 0.137;
  float r1 = fh(kid * 711.0), r2 = fh(kid * 1373.0 + 7.1), r5 = fh(kid * 419.0 + 5.5), r4 = fh(id * 911.0 + 1.9), r6 = fh(kid * 157.0 + 2.7), r7 = fh(kid * 883.0 + 9.4);
  float spawn = k < 0.5 ? max(F_RANGE * (1.0 - r0), 3.0) : F_RANGE;                      /* 처음엔 제 깊이에(렌즈 바로 앞까지), 다음 바퀴부턴 맨 끝에서 화면 고르게 */
  vec2 xy = (vec2(r1, r2) * 2.0 - 1.0) * spawn * uTanH * vec2(uAsp, 1.0) * 1.1
          + (vec2(r6, r7) - 0.5) * (0.12 * fr * F_RANGE + 1.2 * sin(T * 0.7 + r6 * 6.28));   /* 큐브마다 조금씩 비스듬히 흘러 결이 다양하다 */
  size = vec3(0.25 * (0.7 + 2.6 * r5 * r5) * step(r4, 0.05) * step(k, ks));             /* 빨려 든 뒤엔 다시 나타나지 않는다 */
  if (k < 0.5 && r0 > 0.85) size *= step(r6, 0.15);                                          /* 렌즈 바로 앞 큰 큐브는 몇 개만 (초점 밖이라 흐린 덩어리) */
  size *= smoothstep(2.0, 16.0, uCamZ - z);                                                /* 렌즈에 가까울수록 작아져 화면을 덮지 않는다 (구멍 뚫는 점묘는 첫 화면에 치직거려 뺐다) */
  bright = smoothstep(0.0, 0.3, T); cyc = k;
  rot = vec4(normalize(vec3(r1, r2, r5) - 0.5 + 1e-3), (r5 - 0.5) * 6.0 + uTime * (0.6 + 1.6 * r1));   /* 굴러가는 축·각 */
  return vec3(xy, z);
}
/* 모니터 속으로 (?intro=pc): 어둠 속 작은 화면에 로고 픽셀 → 브라운관처럼 가로줄로 켜졌다 위아래로 열림 → 카메라가 다가가 화면을 뚫고 들어가면
   회로처럼 격자로 늘어선 큐브 벽의 데이터 복도(깊을수록 넓어진다, 라임 패킷이 흐르고 빛 고리가 깊은 쪽으로 퍼진다) → 복도를 빠져나오면 로고가 날아와 박힌다.
   복도는 화면을 뚫은 뒤에만 보인다 (앞에서 보이면 화면 둘레가 지저분한 덩어리였다) */
const float S_DIST = 80.0, S_H = 6.5, S_W = 8.7, S_K = 0.33, TUN_L = 274.0, TG = 1.1;
vec3 pcPose(vec2 id, float front, vec3 gp, float T, float inside, inout vec3 size, out float glow, out float dim){
  float zs = uCamZ - S_DIST + fdist(T);                                                    /* 화면 면 */
  glow = 0.0; dim = 1.0;
  if (front > 0.5) { size *= S_K; return vec3(gp.xy * S_K, zs); }                          /* 앞면 큐브 = 화면 속 로고 픽셀 */
  float r0 = fh(id * 131.0 + 0.7), r1 = fh(id * 517.0 + 2.3), r2 = fh(id * 271.0 + 9.1), r3 = fh(id * 733.0 + 4.4), on = step(fh(id * 977.0 + 3.3), 0.08);
  if (inside < 0.5) {                                                                      /* 화면을 뚫기 전: 로고 뒤 꺼진 화면 픽셀 격자 + 밝은 테두리 */
    vec2 g = floor(vec2((r2 * 2.0 - 1.0) * S_W, (r1 * 2.0 - 1.0) * S_H) / 0.55 + 0.5) * 0.55;
    float edge = step(S_W - 0.6, abs(g.x)) + step(S_H - 0.6, abs(g.y));
    size = vec3(0.16 + 0.12 * min(edge, 1.0)) * on; dim = mix(0.2, 0.9, min(edge, 1.0));
    return vec3(g, zs - 0.8);
  }
  float di = floor(r0 * TUN_L / TG) * TG, fl = 1.0 + 2.2 * smoothstep(0.0, 60.0, di);       /* 화면 바로 뒤는 화면 크기, 깊을수록 넓어진다 */
  float u = r2 * 2.0 - 1.0, o = r3 * 0.8;
  vec2 xy = r1 < 0.25 ? vec2(S_W * fl + o, u * S_H * fl) : r1 < 0.5 ? vec2(-S_W * fl - o, u * S_H * fl) : r1 < 0.75 ? vec2(u * S_W * fl, S_H * fl + o) : vec2(u * S_W * fl, -S_H * fl - o);
  xy = floor(xy / TG + 0.5) * TG;                                                          /* 회로판처럼 격자에 맞춘다 */
  float pk = step(fh(id * 389.0 + 1.1), 0.07);
  size = vec3(TG * (0.38 + 0.3 * r3)) * on;                                               /* 옆면 큐브 8% 가 (화면 격자 →) 복도 벽 */
  glow = pk * 0.85 + 0.6 * exp(-pow((mod(di - T * 150.0, 40.0) - 20.0) / 1.6, 2.0));      /* 라임 패킷 + 깊은 쪽으로 퍼지는 빛 고리 */
  return vec3(xy, zs - di + pk * max(T - 1.2, 0.0) * 60.0);                                /* 패킷은 복도에 들어선 뒤 벽보다 빨리 흘러온다 */
}
float cellT(vec2 p){ vec2 c = floor(p) + 0.5; return L_START + L_SPREAD * clamp(0.7 * length(c) / 23.0 + 0.3 * vn2(c * 0.21 + 3.1), 0.0, 1.0); }`;

/* 큐브 하나 = 픽셀 하나. 위치는 시뮬레이션, 칸 단위 움직임(숨쉬기·튀어나옴·물결·빛)은 칸 텍스처에서 */
/* 01 ② (3D·애니메이션·VFX) 폭발 시뮬레이션 — 로고 여기저기서 시차를 두고 열 번 터진다. 폭발마다 반경 안의 큐브만 부서지고(가운데일수록 세게),
   반경 밖은 충격파(후폭풍)에 들썩였다 제자리, 이미 날던 파편은 다음 폭발에 한 번 더 밀린다. 파편은 세 종류:
   덩어리(무겁게 날아 땅에 떨어져 살짝 튀고 쌓임) · 불티(빠른 포물선, 오래 빛남, 긴 잔상). 연기는 큐브가 아니라 부드러운 연기 덩어리(SMOKE_*).
   터지는 순간의 빛이 주변 큐브를 비춘다. 불꽃 색은 Spectral.js(물감처럼 섞는 Kubelka-Munk 혼합) 띠: 백열 → 노랑 → 주황 → 빨강 → 잿빛.
   어느 폭발에도 안 닿은 큐브는 마지막에 무너진다 → 로고가 남지 않으면 시뮬레이션 시계를 거꾸로 돌려 한꺼번에 되감는다.
   시뮬레이션 위치(tPos)는 건드리지 않는 화면용 변위라 세기(uBoom.y)가 0 이 되면 언제든 제자리.
   uBoom: x 경과 초 · y 세기 0–1 · z 되감기 시작 초 · w 되감기 길이 / uBl[i]: xy 폭발 지점(로고 좌표) · z 터지는 초 · w 반경 */
const BOOM = /* glsl */`
#ifndef B_SPREAD
#define B_SPREAD 1.0
#endif
#define B_N 10
#ifndef B_FLOOR
#define B_FLOOR -18.0
#endif
uniform vec4 uBoom;
uniform vec4 uBl[B_N];
const float B_VW = 24.0, B_VS = 38.0;
float boomClock(float a){ return a < uBoom.z ? a : uBoom.z * (1.0 - smoothstep(0.0, 1.0, (a - uBoom.z) / uBoom.w)); }
float bdr(float x, float k){ return x > 0.0 ? (1.0 - exp(-k * x)) / k : 0.0; }   /* 공기 저항을 받는 이동 거리 (속도 1 기준) */
/* tau: 이 큐브가 터진 뒤 지난 초 · k: 폭발 가운데에 가까운 정도 · kind: 0 덩어리 · 1 불티 · lit: 폭발 빛 */
vec3 boomOff(vec2 p, float s, float ae, out float tau, out float k, out float kind, out float lit){
  float tg = 1e9, R = 6.0, tmax = 0.0, dn = 1e9; vec2 c = vec2(0.0), cn = vec2(0.0);
  for (int i = 0; i < B_N; i++) {
    vec4 b = uBl[i]; float d = distance(p, b.xy);
    tmax = max(tmax, b.z);
    if (d < b.w) { float ti = b.z + d / B_VW; if (ti < tg) { tg = ti; c = b.xy; R = b.w; } }
    if (d - b.w < dn) { dn = d - b.w; cn = b.xy; }
  }
  float rr = fract(s * 41.3), crumble = step(1e8, tg);
  if (crumble > 0.5) { tg = tmax + 0.3 + rr * 0.6; c = cn; }                               /* 남은 조각은 마지막에 무너진다 */
  tg += rr * 0.12;                                                                         /* 같은 폭발 안에서도 엇갈려 터진다 */
  tau = max(ae - tg, 0.0);
  vec2 d = p - c; float r = length(d), q = fract(s * 91.7);
  k = crumble > 0.5 ? 0.12 : clamp(1.0 - r / R, 0.0, 1.0);
  kind = q < 0.12 ? 1.0 : 0.0;
  vec3 off = vec3(0.0); lit = 0.0;
  for (int i = 0; i < B_N; i++) {                                                          /* 후폭풍: 지나간 폭발마다 */
    vec4 b = uBl[i]; if (b.z > ae) continue;
    vec2 dv = p - b.xy; float dd = length(dv), E = b.w / 6.0;
    lit += exp(-(ae - b.z) * 5.0) * exp(-dd * dd / (1.6 * b.w * b.w)) * E;                 /* 터지는 빛이 주변을 비춘다 */
    float x = ae - b.z - dd / B_VS;
    if (x <= 0.0 || dd < b.w * 0.5) continue;
    vec2 dir = dv / dd; float fall = exp(-dd * dd / (2.4 * b.w * b.w)) * E;
    if (b.z + dd / B_VS < tg) off += vec3(dir, 0.7) * sin(x * 22.0) * exp(-x * 7.0) * 0.6 * fall;   /* 서 있던 큐브: 들썩였다 제자리 */
    else off += vec3(dir * 5.0, 1.6) * bdr(x, 2.5) * fall;                                  /* 날던 파편: 한 번 더 밀린다 */
  }
  if (tau > 0.0) {
    vec2 dir = normalize((r > 1e-3 ? d / r : vec2(1.0, 0.0)) + (vec2(fract(s * 13.3), fract(s * 29.1)) - 0.5) * 1.0);
    float E = crumble > 0.5 ? 0.5 : R / 6.0, rv = fract(s * 57.3), zf = 2.0 + 7.0 * fract(s * 7.7);
    if (kind > 0.5) {                                                                      /* 불티: 가볍고 빠른 포물선 */
      float dr = bdr(tau, 0.9);
      off += vec3(dir * (9.0 + 11.0 * rv) * (0.5 + 0.5 * k) * E * dr + vec2(0.6 * tau, 0.0), zf * 1.3 * dr) - vec3(0.0, 9.0 / 0.9 * (tau - dr), 0.0);   /* 바람에 조금 밀린다 */
    } else {                                                                               /* 덩어리: 옆으로는 공기 저항, 아래로는 중력 그대로 (땅까지 떨어진다) */
      float dr = bdr(tau, 2.0);
      off += vec3(dir * (1.5 + 10.0 * rv * rv) * (0.6 + 0.4 * k) * E * dr, zf * (0.5 + 0.5 * k) * dr) - vec3(0.0, 3.5 * tau * tau, 0.0);   /* 느린 조각이 많고 빠른 조각은 드물게 → 꽉 찬 불덩이 */
    }
  }
  vec3 o = off * B_SPREAD;
  float pen = B_FLOOR + fract(s * 61.7) * 0.6 - (p.y + o.y);                               /* 땅: 닿으면 멈추고 한 번 살짝 튄다 (쌓인 높이는 조금씩 다르게). 폰 배율을 곱한 뒤에 재야 평평하다 */
  if (tau > 0.0 && pen > 0.0) o.y += pen + pen * 0.35 * exp(-pen * 0.6);
  return o;
}
float boomSize(float s, float tau, float kind){
  float f = kind > 0.5 ? mix(1.0, 0.22, smoothstep(0.0, 0.15, tau)) * (1.0 - smoothstep(1.3, 2.2, tau))              /* 불티: 작고 곧 꺼진다 */
          : mix(1.0, 0.45 + 0.3 * fract(s * 17.9), smoothstep(0.2, 1.6, tau));                                      /* 덩어리: 타면서 작아진다 */
  return mix(1.0, f, uBoom.y);
}`;

/* 01 ② 연기: 폭발마다 부드러운 연기 덩어리(빌보드) 여러 장 — 밀려 퍼졌다가 부력으로 가속하며 피어오르고, 부풀고, 천천히 돌며 흩어진다.
   흐름: 약한 바람(위로 갈수록 세다 — 땅 마찰) + 돌풍 + 컬 노이즈 난류 + 부력을 6 단계로 적분 → 연기 기둥이 바람 쪽으로 휘며 소용돌이친다.
   바람은 오른쪽으로 (왼쪽 글 칸을 피해서).
   모양은 처음에 한 번 만든 노이즈 연기 그림 넷(SMOKE 아틀라스)을 돌려 쓴다. 갓 피어난 연기는 아래 불빛을 받아 주황. 되감기 땐 거꾸로 빨려 든다 */
const SMOKE_VS = /* glsl */`
uniform mat4 uModel;
uniform float uScale, uSA;
attribute vec4 aP;   /* x 폭발 번호 · yzw 무작위 */
varying vec2 vUv;
varying float vA, vHot, vQ, vAge, vRot;
${NOISE}
${BOOM}
void main(){
  vec4 b = uBl[int(aP.x)];
  float age = boomClock(uBoom.x) - b.z - aP.y * 0.4;                                        /* 덩어리마다 조금씩 늦게 피어난다 */
  if (uBoom.y <= 0.0 || age <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float ang = aP.z * 6.2832, life = 4.2 + 2.0 * fract(aP.z * 5.7);
  vec2 dir = vec2(cos(ang), sin(ang));
  vec3 c = vec3(b.xy + dir * (sqrt(aP.w) * b.w * 0.55 + b.w * 0.55 * bdr(age, 1.6)), (aP.w - 0.5) * 7.0 + 2.5);   /* 터진 자리에서 밀려 퍼진다 (폭압 + 공기 저항) */
  float buoy = 0.6 + 0.8 * fract(aP.y * 7.3), h = max(age - 0.15, 0.0) / 6.0;
  for (int i = 0; i < 6; i++) {                                                             /* 바람 · 부력 · 난류를 따라 흘러간다 */
    float ai = 0.15 + h * (float(i) + 0.5), ti = b.z + ai;
    float wind = (0.85 + 0.45 * sin(ti * 0.37) + 0.25 * sin(ti * 1.13 + 1.7)) * smoothstep(B_FLOOR - 2.0, B_FLOOR + 28.0, c.y);
    c += (vec3(wind, (1.1 + 0.24 * ai) * buoy, 0.0) + curl(c * 0.07 + vec3(0.0, 0.0, ti * 0.15)) * (0.5 + 0.7 * smoothstep(0.0, 2.0, ai))) * h;
  }
  c.xy *= B_SPREAD;
  float sz = b.w * (0.75 + 0.5 * fract(aP.y * 13.1)) * (0.6 + 1.7 * smoothstep(0.0, 3.5, age)) * B_SPREAD;   /* 크게 겹쳐 짙어진다 */
  vA = smoothstep(0.0, 0.3, age) * (1.0 - smoothstep(life * 0.5, life, age)) * uBoom.y * uSA * (0.3 + 0.25 * fract(aP.w * 9.1));   /* uSA: ③ 으로 넘어갈 때 걷힘 */
  vHot = exp(-age * 2.0) * (1.0 - step(uBoom.z, uBoom.x)); vAge = age;
  float rot = aP.y * 6.2832 + age * (fract(aP.z * 3.3) - 0.5) * 0.7; vRot = age * 0.35 + aP.z * 6.2832;
  vec2 q = vec2(position.x * cos(rot) - position.y * sin(rot), position.x * sin(rot) + position.y * cos(rot));
  vUv = position.xy + 0.5; vQ = floor(fract(aP.w * 3.7) * 4.0);
  vec4 mv = viewMatrix * uModel * vec4(c * uScale, 1.0);
  mv.xy += q * sz * uScale * vec2(1.12, 0.94);                                              /* 바람 방향으로 살짝 늘어진다 */
  gl_Position = projectionMatrix * mv;
}`;
const SMOKE_FS = /* glsl */`
uniform sampler2D tSmoke;
varying vec2 vUv;
varying float vA, vHot, vQ, vAge, vRot;
void main(){
  vec4 t = texture2D(tSmoke, (vUv + vec2(mod(vQ, 2.0), floor(vQ * 0.5))) * 0.5);
  vec2 r = vUv - 0.5; r = vec2(r.x * cos(vRot) - r.y * sin(vRot), r.x * sin(vRot) + r.y * cos(vRot)) * 0.8 + 0.5;   /* 다른 그림을 반대로 돌려 겹친다 → 안쪽 결이 계속 바뀐다 */
  float q2 = mod(vQ + 1.0, 4.0), t2 = texture2D(tSmoke, (clamp(r, 0.0, 1.0) + vec2(mod(q2, 2.0), floor(q2 * 0.5))) * 0.5).a;
  float a = t.a * (0.55 + 0.6 * t2) * vA;
  if (a < 0.004) discard;
  vec3 col = mix(vec3(0.24, 0.23, 0.22), vec3(0.64, 0.62, 0.6), t.r) * mix(0.75, 1.0, smoothstep(0.0, 2.5, vAge));   /* 아래는 그늘, 위는 빛 · 갓 나온 연기는 더 짙다 */
  col = mix(col, vec3(1.0, 0.5, 0.16), vHot * 0.65 * (1.0 - 0.5 * t.r));                    /* 불빛 */
  gl_FragColor = vec4(col * a, a);                                                          /* 미리 곱한 알파 */
}`;
/* 연기 그림 넷 (2×2, 128px): 여러 겹 노이즈로 뭉게뭉게한 덩어리 — R 위쪽 빛, A 짙기 */
function smokeAtlas(){
  const S = 128, A = 256, d = new Uint8Array(A * A * 4), r = rng(7), L = new Float32Array(64 * 64).map(() => r());
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v), g = (a, b) => L[(b & 63) * 64 + (a & 63)];
    return (g(i, j) * (1 - su) + g(i + 1, j) * su) * (1 - sv) + (g(i, j + 1) * (1 - su) + g(i + 1, j + 1) * su) * sv; };
  for (let q = 0; q < 4; q++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S * 2 - 1, v = y / S * 2 - 1, e = Math.max(0, 1 - Math.sqrt(u * u + v * v));
    let f = 0, a = 0.5, fr = 2.5;
    for (let o = 0; o < 5; o++) { f += a * vn(u * fr + q * 17.3, v * fr + q * 29.1); a *= 0.5; fr *= 2; }
    const k = ((q >> 1) * S + y) * A + (q & 1) * S + x;
    d[k * 4] = Math.round(255 * Math.min(1, Math.max(0, 0.55 + (f - 0.5) * 1.4 - v * 0.35)));   /* 위가 밝다 (텍스처 v 는 아래로 갈수록 +) */
    const m = Math.pow(e, 0.9) * (0.1 + 1.8 * f), sm = Math.min(1, Math.max(0, (m - 0.18) / 0.6));   /* 노이즈로 가장자리를 갉아 낸 뭉게뭉게한 모양 (동그란 점처럼 보이지 않게) */
    d[k * 4 + 3] = Math.round(255 * sm * sm * (3 - 2 * sm));
  }
  const t = new DataTexture(d, A, A, RGBAFormat); t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

const CUBE_VS = /* glsl */`
uniform sampler2D tPos, tVel, tCell;
uniform mat4 uModel;
uniform float uScale, uTime, uIT, uCamZ, uTanH, uAsp, uPC, uFlat;
uniform vec2 uExt;     /* 납작한 로고 → 입체: [시작 초, 칸마다 걸리는 초] (로딩 로고가 걷힌 뒤 가운데부터 솟는다) */
attribute vec4 aRef;   /* xy 시뮬레이션 uv · z 칸 u · w 깊이 AO */
attribute vec4 aSize;  /* xyz 큐브 크기 · w 무작위 */
attribute vec3 aLoc;   /* 칸 가운데에서 이 알갱이까지 */
attribute float aAppear;
varying vec3 vN, vW, vBox, vAx, vAy, vAz;
varying float vAo, vGlow, vSeed, vRise, vFlash, vBev, vTail, vStr, vEmis, vBurn, vLit, vFl, vTone;
varying vec3 vFire;
uniform vec3 uFire[24];
${FIELD}
${BOOM}
mat3 rotAxis(vec3 a, float t){ float c = cos(t), s = sin(t), o = 1.0 - c;
  return mat3(c + a.x * a.x * o, a.y * a.x * o + a.z * s, a.z * a.x * o - a.y * s, a.x * a.y * o - a.z * s, c + a.y * a.y * o, a.z * a.y * o + a.x * s, a.x * a.z * o + a.y * s, a.y * a.z * o - a.x * s, c + a.z * a.z * o); }
void main(){
  vec4 P = texture2D(tPos, aRef.xy), V = texture2D(tVel, aRef.xy);
  vec4 C0 = texture2D(tCell, vec2(aRef.z, 0.25)), C1 = texture2D(tCell, vec2(aRef.z, 0.75));
  float s = aSize.w, tilt = clamp(length(V.xyz) * 0.04, 0.0, 1.0);                    /* 나는 동안만 기울고, 멈추면 반듯하게 */
  float u = clamp((uTime - aAppear) / 0.6, 0.0, 1.0), e = 1.0 - (1.0 - u) * (1.0 - u) * (1.0 - u), lit = step(aAppear, uTime);
  vec3 base = vec3(P.xy, P.z * e) + C0.xyz, size = aSize.xyz * vec3(mix(0.8, 1.0, e), mix(0.8, 1.0, e), mix(0.04, 1.0, e)) * lit * (1.0 - C1.x);   /* C1.x: 칸이 작아짐 (코드 조각으로 바뀌며 사라짐 · 01 ① 하프톤 등) */
  base -= aLoc * C1.x;                                                                    /* 알갱이마다 제자리에서 줄면 사이로 # 모양 틈이 났다 → 칸 가운데로 모이며 줄어 칸 하나가 통째로 작아진다 */
  base.z -= (C1.w - aLoc.z) * (1.0 - C1.x) * C1.z; size.z *= 1.0 + C1.z;                 /* C1.z: 칸 높이 늘이기 — 윗면은 그대로 두고 아래로 (02 ① 벽·기둥이 바닥에서 솟는다) · C1.w = 칸 반깊이 */
  float bright = smoothstep(0.0, 0.4, u) * lit, flash = 0.0, bev = 0.3, glowV = C0.w;
  vec3 tailB = base - V.xyz * 0.008;                                                      /* 꼬리 끝: 챕터 전환 땐 반 프레임 전 자리 (180° 셔터) (멈추면 꼬리 없음), 입장 땐 아래에서 */
  vec3 ax = normalize(vec3(fract(s * 7.13), fract(s * 3.37), fract(s * 5.71)) - 0.5 + 1e-3);
  mat3 R = rotAxis(ax, tilt * ((s - 0.5) * 5.0 + sin(uTime * (1.5 + s * 2.5) + s * 40.0) * 1.2));
  if (uIT >= 0.0 && uIT < INTRO_END) {
    float tl = cellT(P.xy);
    if (uIT < tl && uPC > 0.5) {                                                          /* 모니터 속으로 */
      float front = step(0.999, aRef.w), wO = smoothstep(0.1, 0.2, uIT), hO = smoothstep(0.2, 0.5, uIT), g2, dm, d2; vec3 st = size, gp = base;
      float inside = step(uCamZ - 0.4, uCamZ - S_DIST + fdist(uIT));                     /* 화면 면이 카메라를 지나쳤으면 1 = 화면을 뚫고 들어옴 (머리·꼬리 같은 역할로) */
      base = pcPose(aRef.xy, front, gp, uIT, inside, size, glowV, dm);
      tailB = mix(base, pcPose(aRef.xy, front, gp, uIT - TRAIL, inside, st, g2, d2), 0.4);   /* 꼬리는 짧게 (다가갈 때 로고가 깔때기처럼 번졌다) */
      float m = front > 0.5 || inside < 0.5 ? step(abs(base.x), wO * S_W + 0.01) * step(abs(base.y), max(hO * S_H, 0.25 * wO) + 0.01) : 1.0;   /* 브라운관 켜짐: 가운데 가로줄이 옆으로 → 위아래로 */
      bright = dm * (1.0 + 2.5 * (1.0 - hO) * wO * (1.0 - inside));                       /* 가로줄일 땐 밝게 번쩍 */
      size *= m * step(base.z, uCamZ - 0.6); bev = 1.0;                                    /* 가린 큐브·지나친 큐브는 크기 0 (밝기만 0 이면 반사광·라임이 샜다) */
      if (inside < 0.5) glowV = 0.0;
    } else if (uIT < tl) {                                                                /* 스쳐 가는 큐브 */
      vec4 rot, rt; vec3 st; float bt, k0, k1;
      base = field(aRef.xy, uIT, size, bright, rot, k0);
      tailB = field(aRef.xy, uIT - TRAIL, st, bt, rt, k1);
      if (k1 != k0) tailB = base;                                                         /* 막 다시 나타난 큐브는 꼬리 없이 */
      R = rotAxis(rot.xyz, rot.w * (1.0 - smoothstep(0.5, 3.0, distance(base, tailB) / max(size.x, 1e-3))));   /* 빨라질수록 굴림이 풀려 진행 방향으로 반듯하게 (꼬리가 비틀리지 않게) */
      bev = 1.0;
    } else {                                                                              /* 로고 칸: 뒤에서 날아와 급제동하며 박힌다 */
      float p = clamp((uIT - tl) / L_DUR, 0.0, 1.0), q = 1.0 - p, a = uIT - tl - L_DUR, zo = -L_DEPTH * q * q * q * q;
      float qt = 1.0 - clamp((uIT - tl - TRAIL) / L_DUR, 0.0, 1.0);
      tailB = base - vec3(0.0, 0.0, L_DEPTH * qt * qt * qt * qt);
      if (a > 0.0) { zo += 0.22 * sin(min(a / 0.3, 1.0) * 3.14159) * exp(-a * 6.0); flash = exp(-a * 11.0); }
      base.z += zo; bev = mix(1.0, 0.3, smoothstep(0.0, 0.25, a)); bright *= smoothstep(0.0, 0.12, p);
    }
  }
  vFire = vec3(0.0); vEmis = 0.0; vBurn = 0.0; vLit = 0.0;
  if (uBoom.y > 0.0 && uIT < 0.0) {                                                     /* 01 ② 폭발: 머리는 지금, 꼬리는 조금 전 자리 → 날아가는 길에 잔상 */
    float tau, bk, kd, lit, t2, k2, d2, l2, rw = step(uBoom.z, uBoom.x), rp = smoothstep(0.0, 0.8, (uBoom.x - uBoom.z) / uBoom.w) * rw;
    base += boomOff(P.xy, s, boomClock(uBoom.x), tau, bk, kd, lit) * uBoom.y;
    tailB += boomOff(P.xy, s, boomClock(uBoom.x - (kd > 0.5 ? 0.04 : 0.016) * (1.0 - 0.75 * rw)), t2, k2, d2, l2) * uBoom.y;   /* 불티는 잔상이 길다 · 되감기는 빨라서 잔상을 줄인다 (빗줄기처럼 보였다) */
    R = rotAxis(ax.zxy, tau * (3.0 + 9.0 * fract(s * 3.1)) * (0.4 + 0.6 * bk) * uBoom.y) * R;
    size *= boomSize(s, tau, kd);
    float rv = fract(s * 23.1), life = kd > 0.5 ? 1.8 : 1.0 + 0.7 * rv;                  /* 불이 식는 시간: 불티는 오래 */
    float h0 = kd > 0.5 ? 0.04 : (1.0 - bk) * 0.3;                                         /* 가운데는 백열, 가장자리는 주황부터 */
    float u = mix(h0 + (1.0 - h0) * pow(clamp(tau / life, 0.0, 1.0), 0.75), 1.0, rw);       /* 되감기 땐 불 없이 */
    float x = u * 23.0; int fi = int(min(floor(x), 22.0));
    vFire = mix(uFire[fi], uFire[fi + 1], x - float(fi));
    vEmis = pow(1.0 - u, 1.4) * (0.8 + 0.2 * sin(uTime * 37.0 + s * 113.0)) * (kd > 0.5 ? 1.25 : 1.0);   /* 불꽃이 일렁인다 */
    vBurn = step(1e-4, tau) * uBoom.y * (1.0 - rp);
    vLit = min(lit, 1.5) * uBoom.y * (1.0 - rw);
  }
  float fz = mix(1.0, 0.05, uFlat); base.z *= fz; tailB.z *= fz;                         /* 2D(01): 알갱이 층의 깊이 자리도 납작하게 — 전엔 두께만 줄고 자리는 앞뒤로 퍼져 앞면이 카메라 쪽으로 나와 원근만큼 커 보였다 (01 ① 격자·윤곽과 칸이 어긋남) */
  float xe = clamp((uTime - uExt.x - length(P.xy) * 0.028) / uExt.y, 0.0, 1.0);
  vFl = max(uFlat, 1.0 - xe * xe * (3.0 - 2.0 * xe)); vTone = C1.y;                     /* 납작함: 2D(01) 이거나 아직 솟지 않은 입장 로고 — 깊이를 거의 없애고 로고 색 하나로 */
  size.z *= mix(1.0, 0.05, vFl);
  vec3 lp = R * (position * size);
  float hd = step(0.0, position.z);                                                       /* 앞면 꼭짓점은 지금 자리, 뒷면은 꼬리 끝 → 지나온 길을 덮는 기둥. 회전 전 좌표로 나눠 굴러도 꼭짓점이 앞뒤를 오가지 않는다 (꼬리가 갑자기 뒤집히던 버그) */
  vTail = hd; vStr = clamp(distance(base, tailB) / (3.0 * max(size.x, 1e-3)), 0.0, 0.95);   /* 꼬리 끝일수록 어둡게 = 잔상 */
  vec4 w = uModel * vec4((mix(tailB, base, hd) + lp) * uScale, 1.0);
  mat3 MR = mat3(uModel) * R;
  vW = w.xyz; vN = MR * normal; vBox = position; vAx = MR[0]; vAy = MR[1]; vAz = MR[2];
  vAo = aRef.w; vGlow = glowV; vSeed = s; vRise = bright; vFlash = flash; vBev = bev;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const CUBE_FS = /* glsl */`
uniform vec3 uAlb, uKey;
uniform float uNOff, uBias, uRef, uAmb, uHead, uCamD, uShK, uFade;
uniform vec3 uHeadOff;
varying vec3 vN, vW, vBox, vAx, vAy, vAz;
varying float vAo, vGlow, vSeed, vRise, vFlash, vBev, vTail, vStr, vEmis, vBurn, vLit, vFl, vTone;
varying vec3 vFire;
${LIGHT}
void main(){
  vec3 q = vBox * 2.0, f = smoothstep(vec3(0.8), vec3(1.0), abs(q)) * sign(q);         /* 베벨: 모서리 쪽으로 법선을 기울여 모서리에 빛이 걸린다 */
  vec3 n = normalize(normalize(vN) + (f.x * vAx + f.y * vAy + f.z * vAz) * 0.55 * vBev);
  vec3 V = normalize(cameraPosition - vW), Lw = normalize(mix(uL, normalize(V + uHeadOff), uHead));   /* uHead: 카메라에 달린 조명 (첫 챕터) */
  float att = mix(1.0, clamp(pow(uCamD / max(distance(cameraPosition, vW), 1.0), 2.0), 0.0, 1.8), uHead);   /* 헤드라이트: 가까울수록 밝다 */
  float sh = mix(1.0, pcss(vW + normalize(vN) * uNOff, uBias), uShK), ndl = max(dot(n, Lw), 0.0);
  ndl = mix(ndl, max(ndl, 0.8), vStr);                                                    /* 꼬리 옆면도 앞면만큼 밝게 (움직임 흐림 = 물체 색이 고르게 번진 것) — 끊긴 구슬처럼 보이지 않게 */
  float hemi = uAmb * (0.6 + 0.4 * (n.y * 0.5 + 0.5)) * vAo;
  float shade = (uLI * ndl * sh * spot(vW) * att + hemi * mix(1.0, min(att, 1.0), uHead)) / uRef * vRise;   /* 빛을 정면으로 받는 앞면 = 1 → 로고 파일 색 그대로 */
  vec3 H = normalize(Lw + V);
  float spec = pow(max(dot(n, H), 0.0), 60.0) * (0.08 + 0.25 * vBev) * ndl * sh;
  vec3 col = (uAlb * uLCol * shade * (0.98 + 0.04 * fract(vSeed * 13.71)) + spec * uLCol) * (1.0 + vFlash * 0.4) * mix(1.0, smoothstep(0.0, 1.0, vTail), vStr);
  if (vBurn > 0.001) col = mix(col, mix(vFire * shade + spec * 0.2, vFire * (1.0 + 2.2 * vEmis), vEmis), vBurn);
  col += vec3(1.0, 0.48, 0.16) * vLit * (0.25 + 0.5 * ndl);                              /* 폭발 빛을 받는 면 */   /* 01 ② 불: 뜨거울수록 스스로 빛나고, 식으면 그을린 색에 빛을 받는다 */
  col = mix(col, uAlb, vFl) * (1.0 + vTone);                                             /* 2D: 모든 면을 로고 파일 색 하나로 (#A7A7A7) · 01 ① 미디어 파사드 밝기 */
  col = mix(col, uKey * (1.0 + 0.4 * mix(ndl, 1.0, vFl)), clamp(vGlow, 0.0, 0.85));      /* 데이터 패킷 · 01 ① 빛 */
  vec3 c = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)) + (ign(gl_FragCoord.xy + 17.0) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0) * uFade;   /* uFade: 글 뒤로 물러난 조형물 (검정 위에선 어둑하게, 흰 바탕 위에선 옅게) — premultiplied */
}`;

const WALL_VS = /* glsl */`
uniform mat4 uModel;
uniform float uScale, uWallZ;
varying vec3 vW, vN;
void main(){
  vec4 w = uModel * vec4(vec3(position.xy, uWallZ) * uScale, 1.0);
  vW = w.xyz; vN = mat3(uModel) * vec3(0.0, 0.0, 1.0);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/* 벽: 페이퍼 챕터에서만 그림자를 남기는 투명한 벽 (잉크 챕터는 검정 그대로) — premultiplied */
const WALL_FS = /* glsl */`
uniform float uFlat, uBiasW, uFade;
varying vec3 vW, vN;
${LIGHT}
void main(){
  float a = (1.0 - pcss(vW, uBiasW)) * 0.3 * (1.0 - uFlat) * (1.0 - uMode) * uFade;   /* 2D 에선 그림자 없음 */
  if (a < 0.002) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}`;

const DEPTH_VS = /* glsl */`
uniform sampler2D tPos, tVel, tCell;
uniform mat4 uModel;
uniform float uScale, uTime, uIT;
attribute vec4 aRef;
attribute vec4 aSize;
attribute vec3 aLoc;
attribute float aAppear;
${BOOM}
void main(){
  if (uIT >= 0.0 && uIT < ${INTRO_END.toFixed(2)}) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }      /* 입장 중엔 그림자 없음 (끝나면 서서히 드러난다) */
  vec4 P = texture2D(tPos, aRef.xy), C0 = texture2D(tCell, vec2(aRef.z, 0.25)), C1 = texture2D(tCell, vec2(aRef.z, 0.75));
  float u = clamp((uTime - aAppear) / 0.6, 0.0, 1.0), e = 1.0 - (1.0 - u) * (1.0 - u) * (1.0 - u);
  vec3 grow = vec3(mix(0.8, 1.0, e), mix(0.8, 1.0, e), mix(0.04, 1.0, e)) * step(aAppear, uTime);
  vec3 bo = vec3(0.0); float bt, bk, bs, bl, bz = 1.0;
  if (uBoom.y > 0.0) { bo = boomOff(P.xy, aSize.w, boomClock(uBoom.x), bt, bk, bs, bl) * uBoom.y; bz = boomSize(aSize.w, bt, bs); }   /* 폭발 큐브도 그림자를 따라 */
  vec3 sz = aSize.xyz * grow * bz * (1.0 - C1.x); sz.z *= 1.0 + C1.z;
  gl_Position = projectionMatrix * viewMatrix * uModel * vec4((vec3(P.xy, P.z * e) + C0.xyz + bo - aLoc * C1.x - vec3(0.0, 0.0, (C1.w - aLoc.z) * (1.0 - C1.x) * C1.z) + position * sz) * uScale, 1.0);
}`;

/* 입장 화면 효과 (입장 동안만): 초점 + 빨려 들 때 소실점으로 모이는 방사 블러 + 잔상.
   초점 — 화면 전체가 고르게 살짝 흐렸다가 1초 안에 맞는다 (밉맵에서 미리 흐린 이미지를 몇 번 읽어 섞는다 — 무작위 표본이 없어 치직거리지 않는다).
          지나가는 큐브의 흐림은 큐브 꼬리(지나온 길)가 맡는다.
   잔상 — 지난 화면을 조금씩 어둡게 해 지금 화면과 밝은 쪽을 남긴다 (사람 눈의 잔상처럼 지나간 자리에 빛이 남는다) */
const QUAD_VS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const POST_FS = /* glsl */`
uniform sampler2D tC, tPrev;
uniform vec2 uPx, uVP;
uniform float uBlur, uZoom, uDamp, uFZ;
varying vec2 vUv;
vec2 vogel(int i, int n){ float r = sqrt((float(i) + 0.5) / float(n)), t = float(i) * 2.39996323; return r * vec2(cos(t), sin(t)); }
void main(){
  vec4 col = texture2D(tC, vUv);
  if (uBlur > 0.3 || uZoom > 1e-4) {
    float lod = log2(max(uBlur * 0.5, 1.0));
    col = textureLod(tC, vUv, lod);
    for (int i = 0; i < NT; i++) col += textureLod(tC, vUv + vogel(i, NT) * uBlur * uPx + (uVP - vUv) * uZoom * (float(i) + 0.5) / float(NT), lod);
    col /= float(NT + 1);
  }
  gl_FragColor = max(col, max(texture2D(tPrev, uVP + (vUv - uVP) * (1.0 - uFZ)) * uDamp - 0.002, 0.0));   /* 지난 화면을 소실점에서 바깥으로 살짝 키워 흘려보낸다 (피드백) */
}`;

/* ── 무대 바닥 (리뉴얼 · 시안 B): 조형물 아래를 지나는 평면. 바닥 좌표 vF = (오른쪽, 카메라 쪽) — 카메라가 살짝 내려다보는 만큼(uFT) 기울어 있다 ── */
const FLOOR_VS = /* glsl */`
uniform vec3 uFO;
uniform vec2 uFT;
varying vec3 vW;
varying vec2 vF;
void main(){
  vF = position.xy;
  vW = uFO + vec3(position.x, -position.y * uFT.y, position.y * uFT.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
const FLOOR_FS = /* glsl */`
uniform sampler2D tWord, tScene;
uniform mat4 uVP;
uniform vec4 uWord, uPool, uBlob;
uniform vec3 uFN, uSN;
uniform vec2 uYaw;
uniform float uK, uWordK, uReflK, uFar;
varying vec3 vW;
varying vec2 vF;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  vec3 V = normalize(vW - cameraPosition);
  vec2 pd = (vF - uPool.xy) / uPool.zw;
  float pool = exp(-dot(pd, pd));                                                        /* 위에서 떨어지는 빛 웅덩이 */
  vec2 bq = vec2(vF.x * uYaw.x - vF.y * uYaw.y, vF.x * uYaw.y + vF.y * uYaw.x) / uBlob.xy;   /* 떠 있는 조형물 바로 아래의 그늘 — 조형물이 돌면 같이 돈다 */
  float shade = 1.0 - uBlob.z * exp(-dot(bq, bq));
  vec2 wuv = (vF - uWord.xy) * uWord.zw;
  float wm = (wuv.x > 0.0 && wuv.x < 1.0 && wuv.y > 0.0 && wuv.y < 1.0) ? texture2D(tWord, wuv).r * uWordK : 0.0;
  float lit = 0.05 + 0.95 * pool * shade;
  vec3 col = mix(vec3(0.014), vec3(0.86), wm) * lit;                                     /* 바닥은 거의 검정, 글자는 흰 페인트 */
  /* 비친 조형물: 바닥에서 튕긴 시선이 조형물 평면(uSN)에 닿는 자리를 화면에서 읽는다. 닿기까지 멀수록(= 조형물의 높은 곳일수록) 흐리고 옅다 */
  vec3 R = reflect(V, uFN);
  float dn = dot(R, uSN), tz = dn < -1e-3 ? -dot(vW, uSN) / dn : -1.0;
  if (tz > 0.0 && uReflK > 0.0) {
    float fr = 0.04 + 0.96 * pow(1.0 - max(dot(-V, uFN), 0.0), 5.0), rough = 0.006 + 0.022 * smoothstep(0.0, 60.0, tz), ph = ign(gl_FragCoord.xy) * 6.2832;
    vec3 acc = vec3(0.0);
    for (int i = 0; i < NR; i++) {
      float a = ph + float(i) * 2.39996, rr = sqrt((float(i) + 0.5) / float(NR)) * rough * tz;
      vec4 q = uVP * vec4(vW + R * tz + vec3(cos(a) * rr, sin(a) * rr * 1.6, 0.0), 1.0);
      vec2 uv = q.xy / q.w * 0.5 + 0.5;
      if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) acc += pow(texture2D(tScene, uv).rgb, vec3(2.2));
    }
    col += acc / float(NR) * fr * uReflK * exp(-tz / uFar) * (1.0 - 0.6 * wm);
  }
  col *= exp(-max(-vF.y, 0.0) / (uFar * 3.0));                                           /* 먼 바닥은 어둠 속으로 (지평선이 보이지 않게) */
  vec3 c = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)) + (ign(gl_FragCoord.xy + 17.0) - 0.5) / 255.0;
  gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)) * uK;   /* 빛만 얹는다 (premultiplied): 빛이 닿지 않는 바닥은 비워 둬 흰 바탕 챕터로 넘어갈 때 검은 바닥면이 드러나지 않는다 */
}`;

/* ── 유리 (리뉴얼 · 시안 C): 판 하나 = 네모 하나(인스턴스). 방금 그린 화면(tScene)을 유리 모양대로 꺾어 읽어 그 자리에 다시 쓴다 (섞지 않고 덮어쓴다 — 가장자리 1px 만 원래 화면과 섞음).
   aRect: 판 자리 css px (x, y, w, h) · aPar: 종류(0 맑은 판 · 1 세로 골) · 보이는 정도 · 모서리 둥글기 px · 볼록한 정도(판) 또는 골 너비 px
   aPar2: 두께 · 조형물까지 거리(로고 칸 단위 × 배율) · 유리 기운(옅은 안개) · 테두리 깎은 폭 px
   aPar3: 흐림 반경 css px (샌드블라스트 유리 = 글이 놓이는 판. 0 이면 또렷) ── */
const GLASS_VS = /* glsl */`
attribute vec4 aRect, aPar, aPar2, aPar3;
uniform vec2 uView;
varying vec2 vP;
varying vec4 vRect, vPar, vPar2, vPar3;
void main(){
  vec2 p = aRect.xy - 3.0 + (position.xy + 0.5) * (aRect.zw + 6.0);
  vP = p; vRect = aRect; vPar = aPar; vPar2 = aPar2; vPar3 = aPar3;
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
}`;
const GLASS_FS = /* glsl */`
uniform sampler2D tScene;
uniform vec2 uView;
uniform vec3 uCam, uLg;      /* uCam: 화면 중심(로고 중심) css px · 초점 F px / uLg: 빛이 오는 쪽 (보는 좌표) */
uniform float uD, uMode, uPxK;   /* uPxK: css 1px 이 화면 텍스처 몇 칸인지 (밉맵이 없으면 0 → 흐림 없이) */
varying vec2 vP;
varying vec4 vRect, vPar, vPar2, vPar3;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec4 scene(vec2 px){
  vec2 uv = vec2(px.x / uView.x, 1.0 - px.y / uView.y);
  return (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) ? vec4(0.0) : texture2D(tScene, uv);
}
vec4 sceneL(vec2 px, float lod){                                                         /* 미리 흐려 둔 화면(밉맵)에서 읽는다 — 표본 몇 개로도 고운 안개 */
  vec2 uv = clamp(vec2(px.x / uView.x, 1.0 - px.y / uView.y), 0.0, 1.0);
  return textureLod(tScene, uv, lod);
}
float sdRR(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
/* 시선 하나를 유리에 통과시킨다: 앞면(법선 N)에서 꺾여 들어가 → 두께 T 를 지나 → 평평한 뒷면에서 꺾여 나와 → G 만큼 떨어진 조형물 평면에 닿는 화면 자리 */
vec2 through(vec2 px, vec3 N, float ior, float T, float G, out float tir){
  vec3 I = normalize(vec3((px.x - uCam.x) / uCam.z, -(px.y - uCam.y) / uCam.z, -1.0));
  vec3 P = I * ((uD - G - T) / -I.z);
  vec3 A = refract(I, N, 1.0 / ior);
  P += A * (T / max(-A.z, 0.08));
  vec3 B = refract(A, vec3(0.0, 0.0, 1.0), ior);
  tir = dot(B, B) < 0.5 ? 1.0 : 0.0;                                                     /* 뒷면에서 못 빠져나온 빛 (전반사) */
  if (tir > 0.5) B = A;
  P += B * (G / max(-B.z, 0.08));
  return vec2(uCam.x + uCam.z * P.x / uD, uCam.y - uCam.z * P.y / uD);
}
void main(){
  vec2 hb = vRect.zw * 0.5, l = vP - (vRect.xy + hb);
  float d = sdRR(l, hb, vPar.z), cov = clamp(0.5 - d, 0.0, 1.0) * vPar.y;
  if (cov < 0.004) discard;
  vec4 base = scene(vP);
  float T = vPar2.x, G = vPar2.y, veil = vPar2.z, bw = max(vPar2.w, 0.01), tir = 0.0, t2;
  vec2 g = vec2(sdRR(l + vec2(1.0, 0.0), hb, vPar.z) - sdRR(l - vec2(1.0, 0.0), hb, vPar.z), sdRR(l + vec2(0.0, 1.0), hb, vPar.z) - sdRR(l - vec2(0.0, 1.0), hb, vPar.z));
  g = normalize(g + 1e-5);                                                               /* 가장 가까운 테두리 쪽 (화면 좌표, y 아래) */
  float e = clamp(1.0 + d / bw, 0.0, 1.0); e *= e;                                       /* 테두리 깎은 면: 가장자리 bw px 안에서 바깥으로 기운다 */
  vec3 N; float rib = 0.0, xr = 0.0;
  if (vPar.x < 0.5) {                                                                    /* 맑은 판: 가로로 볼록 (세로는 조금만) */
    vec2 q = l / hb;
    N = vec3(q.x * vPar.w, -q.y * vPar.w * 0.3, 1.0);
  } else {                                                                               /* 세로 골: 골마다 둥근 기둥 (가장자리에서 약 41° 기운다) */
    float n = max(1.0, floor(vRect.z / vPar.w + 0.5)); xr = fract((l.x + hb.x) / vRect.z * n) - 0.5; rib = 1.0;
    float sa = clamp(xr * 2.0 * 0.66, -0.66, 0.66);
    N = vec3(sa, 0.0, sqrt(1.0 - sa * sa));
  }
  N = normalize(N + vec3(g.x, -g.y, 0.0) * 1.15 * e);
  vec3 I = normalize(vec3((vP.x - uCam.x) / uCam.z, -(vP.y - uCam.y) / uCam.z, -1.0));
  /* 굴절: 빛깔마다 굴절률이 조금 달라 가장자리에 아주 옅은 번짐이 생긴다 (분산). 골 유리는 표면이 고르지 않은 만큼 가로로 조금 더 흐리다 */
  vec4 acc = vec4(0.0); float jit = (ign(gl_FragCoord.xy) - 0.5) * (rib > 0.5 ? 2.4 : 0.8);
  float blur = vPar3.x * step(1e-4, uPxK), lod = blur > 0.3 ? log2(max(2.0 * blur * uPxK / sqrt(float(NG)), 1.0)) : 0.0;
  for (int i = 0; i < NG; i++) {
    float u = (float(i) + 0.5) / float(NG) - 0.5, ar = float(i) * 2.39996323 + 0.7;
    vec2 off = vec2((u * (rib > 0.5 ? 5.0 : 1.2)) + jit, 0.0);
    vec2 xo = (NG > 1 ? sqrt((float(i) + 0.5) / float(NG)) : 0.0) * blur * vec2(cos(ar), sin(ar));   /* 흐림: 굴절돼 닿은 자리 둘레를 고르게 */
    vec4 sR = sceneL(through(vP + off, N, 1.492, T, G, t2) + xo, lod); tir += t2;
    vec4 sG = sceneL(through(vP + off, N, 1.500, T, G, t2) + xo, lod);
    vec4 sB = sceneL(through(vP + off, N, 1.508, T, G, t2) + xo, lod);
    acc += vec4(sR.r, sG.g, sB.b, (sR.a + sG.a + sB.a) / 3.0);
  }
  acc /= float(NG); tir /= float(NG);
  /* 유리 자체: 옅은 안개(밝은 스튜디오에선 흰 기운 · 어두운 전시장에선 어둑한 기운) + 앞면에 비친 주변 (스튜디오 · 전시장의 조명 하나) */
  float cosI = max(dot(-I, N), 0.0), fr = 0.04 + 0.96 * pow(1.0 - cosI, 5.0);
  vec3 Rv = reflect(I, N), L = normalize(uLg);
  float glint = pow(max(dot(Rv, L), 0.0), 42.0);
  vec3 env = mix(vec3(0.97) * (0.8 + 0.2 * Rv.y), vec3(0.015) + vec3(0.9) * glint, uMode);
  vec4 col = acc * (1.0 - veil) + vec4(mix(vec3(0.975), vec3(0.06), uMode) * veil, veil);
  col = mix(col, vec4(mix(vec3(0.88), vec3(0.05), uMode), 1.0), tir * 0.85);
  col = col * (1.0 - fr) + vec4(env * fr, fr);
  /* 판 앞면을 비스듬히 스치는 빛 (왼쪽 위에서) */
  vec2 q2 = (l + hb) / (vRect.zw);
  float diag = q2.x * 0.42 + q2.y * 0.9, sheen = (smoothstep(0.42, 0.0, diag) * 0.3 + smoothstep(0.86, 1.32, diag) * 0.12) * mix(1.0, 0.16, uMode) * (1.0 - 0.6 * rib);
  col = col * (1.0 - sheen) + vec4(vec3(sheen), sheen);
  if (rib > 0.5) {                                                                       /* 골: 이음매의 가는 그늘 + 빛을 받는 쪽 가는 빛줄 */
    float seam = pow(abs(xr) * 2.0, 14.0), hl = exp(-pow((xr + 0.27) / 0.045, 2.0)) * mix(0.22, 0.5, uMode) + glint * 0.5;
    col = mix(col, vec4(0.0, 0.0, 0.0, 1.0), seam * mix(0.16, 0.5, uMode));
    col = col * (1.0 - hl) + vec4(vec3(hl), hl);
  }
  /* 테두리: 빛을 받는 쪽(위 · 왼쪽)은 밝은 선, 반대쪽은 옅은 그늘선 */
  float rim = smoothstep(1.7, 0.3, abs(d + 1.0)), lf = dot(g, normalize(vec2(-0.55, -0.83)));
  float hi = rim * (0.35 + 0.65 * max(lf, 0.0)) * mix(0.95, 0.55, uMode), lo = rim * max(-lf, 0.0) * mix(0.22, 0.0, uMode);
  col = mix(col, vec4(0.0, 0.0, 0.0, 1.0), lo);
  col = col * (1.0 - hi) + vec4(vec3(hi), hi);
  gl_FragColor = mix(base, col, cov);
}`;

function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function createHomeScene({ canvas, cells, small }){
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  /* 기기 등급 (10-26 최적화): 0 약한 GPU(저가 안드로이드 Mali·Adreno 6xx 이하·PowerVR, 인텔 내장, 소프트웨어, 메모리 3GB 이하) · 1 폰·태블릿 · 2 데스크톱.
     등급이 낮을수록 칸당 알갱이·그림자 지도·그림자 샘플·3D 해상도(home.js)를 줄인다 — 좋은 기기는 예전 그대로 */
  const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), gpuName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  let tier = /Mali-(G[1-5]\d|T\d)|Adreno \(TM\) ([1-5]\d\d|6[01]\d)\b|PowerVR|Intel.*(HD|UHD) Graphics|SwiftShader|llvmpipe/i.test(gpuName) || (navigator.deviceMemory || 8) <= 3 ? 0 : small ? 1 : 2, tierQ = /[?&]tier=([012])/.exec(location.search);
  if (tierQ) tier = +tierQ[1];   /* 검수용: ?tier=0|1|2 */
  const rand = rng(11), N = cells.length, M = tier < 2 ? 3 : 4;   /* 한 칸 = M×M 픽셀 (폰·약한 기기는 3×3 — 알갱이 수가 절반 아래로) */

  /* ── 칸마다 껍데기 큐브(앞면 + 네 옆면). 뒤는 보이지 않아 뺀다 ── */
  const grains = [];
  cells.forEach((c, k) => {
    const nz = Math.max(2, Math.round(2 * c.h * M)), dz = 2 * c.h / nz;
    for (let iz = 0; iz < nz; iz++) for (let iy = 0; iy < M; iy++) for (let ix = 0; ix < M; ix++) {
      if (iz > 0 && ix > 0 && iy > 0 && ix < M - 1 && iy < M - 1) continue;
      grains.push([k, (ix + 0.5) / M - 0.5, -((iy + 0.5) / M - 0.5), c.h - (iz + 0.5) * dz, dz, 1 - 0.55 * iz / nz]);
    }
  });
  const n = grains.length, SX = 256, SY = Math.ceil(n / SX), SM = tier < 2 ? 1024 : 2048;
  const SQ = [[6, 12, 6, 10], [10, 18, 8, 14], [12, 24, 12, 20]][tier];   /* 그림자 샘플: 큐브 막는 것 · 부드러움, 벽 막는 것 · 부드러움 */
  const gpu = new GPUComputationRenderer(SX, SY, renderer);
  if (!renderer.extensions.has('EXT_color_buffer_float')) gpu.setDataType(HalfFloatType);

  const local = new Float32Array(n * 3), cellOf = new Uint16Array(n);
  const aRef = new Float32Array(n * 4), aSize = new Float32Array(n * 4);
  grains.forEach((g, i) => {
    cellOf[i] = g[0]; local[i * 3] = g[1]; local[i * 3 + 1] = g[2]; local[i * 3 + 2] = g[3];
    aRef[i * 4] = (i % SX + 0.5) / SX; aRef[i * 4 + 1] = (Math.floor(i / SX) + 0.5) / SY; aRef[i * 4 + 2] = (g[0] + 0.5) / N; aRef[i * 4 + 3] = g[5];
    aSize[i * 4] = aSize[i * 4 + 1] = 1 / M; aSize[i * 4 + 2] = g[4]; aSize[i * 4 + 3] = rand();
  });
  const tex = (data) => { const t = new DataTexture(data, SX, SY, RGBAFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; };
  const aData = new Float32Array(SX * SY * 4), bData = new Float32Array(SX * SY * 4);
  for (let i = n; i < SX * SY; i++) { aData[i * 4] = bData[i * 4] = 1e5; aData[i * 4 + 1] = bData[i * 4 + 1] = 1e5; aData[i * 4 + 3] = bData[i * 4 + 3] = -1e9; }   /* 텍스처 끝의 남는 칸(알갱이 없음)은 화면 밖 멀리 — 원점(0,0,0)에 두면 로고 한가운데에 알갱이 하나가 점처럼 찍혀 보였다 */
  const tA = tex(aData), tB = tex(bData);
  const pos0 = gpu.createTexture(), vel0 = gpu.createTexture();
  const velVar = gpu.addVariable('textureVelocity', VEL, vel0), posVar = gpu.addVariable('texturePosition', POS, pos0);
  gpu.setVariableDependencies(velVar, [velVar, posVar]); gpu.setVariableDependencies(posVar, [velVar, posVar]);
  const simU = { uTime: { value: 0 }, uDt: { value: 1 / 60 }, uSnap: { value: 1 }, uRamp: { value: 0.15 }, tA: { value: tA }, tB: { value: tB } };
  Object.assign(velVar.material.uniforms, simU);
  Object.assign(posVar.material.uniforms, simU);
  const err = gpu.init();
  if (err) { renderer.dispose(); throw new Error(err); }

  /* 칸 텍스처: 0행 = 움직임(xyz)·빛 패킷, 1행 = 사라짐·반짝임 */
  const cellData = new Float32Array(N * 2 * 4), tCell = new DataTexture(cellData, N, 2, RGBAFormat, FloatType);
  tCell.minFilter = tCell.magFilter = NearestFilter; tCell.needsUpdate = true;

  const shadowRT = new WebGLRenderTarget(SM, SM, { depthTexture: new DepthTexture(SM, SM, UnsignedIntType) });
  const lightCam = new OrthographicCamera(-40, 40, 40, -40, 1, 200);
  const L = new Vector3(-0.42, 0.62, 0.66).normalize(), Lt = new Vector3();
  const model = new Matrix4(), euler = new Euler(0, 0, 0, 'XYZ');
  const posTex = { value: null }, velTex = { value: null };
  const common = {
    tShadow: { value: shadowRT.depthTexture }, uLVP: { value: new Matrix4() }, uLRange: { value: 160 }, uSoft: { value: 0.09 }, uShadowW: { value: 80 },
    uTexel: { value: 1 / SM }, uLI: { value: 2.6 }, uPoolR: { value: 30 }, uMode: { value: 1 }, uL: { value: L }, uLCol: { value: new Vector3(1.0, 0.96, 0.9) },
    uModel: { value: model }, uScale: { value: 1 }, uTime: { value: 0 }, uFlat: { value: 0 }, uFade: { value: 1 }
  };

  const box = new BoxGeometry(1, 1, 1), geo = new InstancedBufferGeometry();
  geo.index = box.index; geo.setAttribute('position', box.getAttribute('position')); geo.setAttribute('normal', box.getAttribute('normal'));
  const appear = new InstancedBufferAttribute(new Float32Array(n).fill(-10), 1);
  geo.setAttribute('aRef', new InstancedBufferAttribute(aRef, 4)); geo.setAttribute('aSize', new InstancedBufferAttribute(aSize, 4)); geo.setAttribute('aAppear', appear); geo.setAttribute('aLoc', new InstancedBufferAttribute(local, 3));
  geo.instanceCount = n;
  const BDEF = { B_SPREAD: small ? '0.7' : '1.0', B_FLOOR: (-Math.max(...cells.map((c) => c.gy)) - 1.5).toFixed(2) };   /* 폭발 정의: 폰은 덜 퍼지게 · 땅 = 로고 맨 아래보다 1.5칸 아래 */
  const uBoom = { value: new Vector4() }, uBl = { value: Array.from({ length: 10 }, () => new Vector4(0, 0, 1e9, 0)) };   /* 01 ② 연쇄 폭발 (BOOM) — 큐브·그림자가 같이 쓴다 */
  const FIRE = [['#FFFBEA', 0], ['#FFE36B', 0.1], ['#FFA21F', 0.26], ['#F2541B', 0.44], ['#A3170E', 0.62], ['#4A2A20', 0.8], ['#6E6762', 1]].map(([h, p]) => [new Color(h), p]);
  const uFire = { value: Array.from({ length: 24 }, (_, i) => new Vector3().fromArray(gradient(i / 23, ...FIRE).lRGB)) };   /* 불꽃 색 띠 (Spectral.js 물감 혼합, 선형 RGB) */
  const cubeMat = new ShaderMaterial({
    vertexShader: CUBE_VS, fragmentShader: CUBE_FS, defines: { NB: SQ[0], NP: SQ[1], ...BDEF },
    uniforms: { ...common, tPos: posTex, tVel: velTex, tCell: { value: tCell }, uNOff: { value: 0.1 }, uBias: { value: 0.03 }, uHead: { value: 0 }, uCamD: { value: 72 }, uShK: { value: 1 }, uHeadOff: { value: new Vector3(-0.3, 0.42, 0) }, uIT: { value: -1 }, uPC: { value: /[?&]intro=pc\b/.test(location.search) ? 1 : 0 }, uCamZ: { value: 72 }, uTanH: { value: 0.35 }, uAsp: { value: 1.6 },
      uAlb: { value: new Vector3(0.3864, 0.3864, 0.3864) }, uRef: { value: 2 }, uAmb: { value: 0.35 },   /* uAlb = #A7A7A7 (선형) — 전공 키컬러 rgb(167,167,167) */
      uKey: { value: new Vector3(1, 1, 1) }, uBoom, uBl, uFire, uExt: { value: new Vector2(-1e9, 0.9) } }
  });
  const cubes = new Mesh(geo, cubeMat); cubes.frustumCulled = false;
  const wallMat = new ShaderMaterial({
    vertexShader: WALL_VS, fragmentShader: WALL_FS, defines: { NB: SQ[2], NP: SQ[3] }, transparent: true, premultipliedAlpha: true, depthWrite: false,
    uniforms: { ...common, uWallZ: { value: -5.5 }, uBiasW: { value: 0.05 } }
  });
  const wall = new Mesh(new PlaneGeometry(600, 400), wallMat); wall.frustumCulled = false; wall.renderOrder = -1;
  const NEUTRAL = new Vector3(1, 1, 1);
  let introS = null, post = null;
  const quadMat = { depthTest: false, depthWrite: false, blending: NoBlending };
  const postMat = new ShaderMaterial({ ...quadMat, vertexShader: QUAD_VS, fragmentShader: POST_FS, defines: { NT: [6, 8, 12][tier] },
    uniforms: { tC: { value: null }, tPrev: { value: null }, uPx: { value: new Vector2() }, uVP: { value: new Vector2() }, uBlur: { value: 0 }, uZoom: { value: 0 }, uDamp: { value: 0 }, uFZ: { value: 0 } } });
  const copyMat = new ShaderMaterial({ ...quadMat, vertexShader: QUAD_VS, fragmentShader: 'uniform sampler2D tC; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tC, vUv); }', uniforms: { tC: { value: null } } });
  const quad = new Mesh(new PlaneGeometry(2, 2), postMat); quad.frustumCulled = false;
  const quadScene = new Scene(); quadScene.add(quad);
  const dbs = new Vector2(), vp = new Vector3();
  /* 챕터 전환 잔상: 지난 화면을 반쯤 어둡게 먼저 깔고 그 위에 지금 장면 → 화면을 복사해 다음 프레임의 잔상으로 (지금 큐브 뒤로만 남는다) */
  let ghost = null;
  const ghostMat = new ShaderMaterial({ ...quadMat, vertexShader: QUAD_VS, fragmentShader: 'uniform sampler2D tC; uniform float uDamp; varying vec2 vUv; void main(){ gl_FragColor = max(texture2D(tC, vUv) * uDamp - 1.0 / 255.0, 0.0); }', uniforms: { tC: { value: null }, uDamp: { value: 0 } } });
  function freePost(){ if (post) { [post.scene, ...post.acc].forEach(r => r.dispose()); post = null; } }
  const PUFF = small ? 14 : 26, sGeo = new InstancedBufferGeometry().copy(new PlaneGeometry(1, 1)), aP = new Float32Array(10 * PUFF * 4), sr = rng(5);
  for (let i = 0; i < 10 * PUFF; i++) { aP[i * 4] = Math.floor(i / PUFF); aP[i * 4 + 1] = sr(); aP[i * 4 + 2] = sr(); aP[i * 4 + 3] = sr(); }
  sGeo.setAttribute('aP', new InstancedBufferAttribute(aP, 4)); sGeo.instanceCount = 10 * PUFF;
  const smokeMat = new ShaderMaterial({ vertexShader: SMOKE_VS, fragmentShader: SMOKE_FS, defines: BDEF, transparent: true, premultipliedAlpha: true, depthWrite: false,
    uniforms: { uModel: common.uModel, uScale: common.uScale, uBoom, uBl, uSA: { value: 1 }, tSmoke: { value: smokeAtlas() } } });
  const smoke = new Mesh(sGeo, smokeMat); smoke.frustumCulled = false; smoke.renderOrder = 2; smoke.visible = false;   /* 01 ② 연기 */
  const scene = new Scene(); scene.add(wall, cubes, smoke);
  const depthMat = new ShaderMaterial({ vertexShader: DEPTH_VS, defines: BDEF, fragmentShader: 'void main(){ gl_FragColor = vec4(1.0); }', colorWrite: false,
    uniforms: { tPos: posTex, tVel: velTex, tCell: { value: tCell }, uModel: common.uModel, uScale: common.uScale, uTime: common.uTime, uIT: { value: -1 }, uBoom, uBl } });
  const shadowCubes = new Mesh(geo, depthMat); shadowCubes.frustumCulled = false;
  const shadowScene = new Scene(); shadowScene.add(shadowCubes);

  /* ── 무대 바닥 · 유리 (리뉴얼) ── */
  const TILT = 0.2, CT = Math.cos(TILT), ST = Math.sin(TILT);   /* 바닥이 카메라 쪽으로 기운 각 = 객석에서 무대를 내려다보는 각 (약 11.5°) */
  const fGeo = new BufferGeometry();
  fGeo.setAttribute('position', new BufferAttribute(new Float32Array([-600, -800, 0, 600, -800, 0, 600, 66, 0, -600, 66, 0]), 3)); fGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const wordTex = { value: null }; let wordAsp = 8, grab = null;
  const floorMat = new ShaderMaterial({ vertexShader: FLOOR_VS, fragmentShader: FLOOR_FS, defines: { NR: [4, 6, 10][tier] }, transparent: true, premultipliedAlpha: true, depthWrite: false, side: DoubleSide,
    uniforms: { tWord: wordTex, tScene: { value: null }, uVP: { value: new Matrix4() }, uFO: { value: new Vector3() }, uFT: { value: new Vector2(CT, ST) }, uFN: { value: new Vector3(0, CT, ST) }, uSN: { value: new Vector3(0, 0, 1) },
      uWord: { value: new Vector4(0, 0, 1, 1) }, uPool: { value: new Vector4(0, 0, 1, 1) }, uBlob: { value: new Vector4(1, 1, 0.8, 0) }, uYaw: { value: new Vector2(1, 0) },
      uK: { value: 0 }, uWordK: { value: 0 }, uReflK: { value: 1 }, uFar: { value: 30 } } });
  const floor = new Mesh(fGeo, floorMat); floor.frustumCulled = false;
  const floorScene = new Scene(); floorScene.add(floor);
  const MAXG = 16, gGeo = new InstancedBufferGeometry().copy(new PlaneGeometry(1, 1));
  const gRect = new InstancedBufferAttribute(new Float32Array(MAXG * 4), 4), gPar = new InstancedBufferAttribute(new Float32Array(MAXG * 4), 4), gPar2 = new InstancedBufferAttribute(new Float32Array(MAXG * 4), 4), gPar3 = new InstancedBufferAttribute(new Float32Array(MAXG * 4), 4);
  gGeo.setAttribute('aRect', gRect); gGeo.setAttribute('aPar', gPar); gGeo.setAttribute('aPar2', gPar2); gGeo.setAttribute('aPar3', gPar3); gGeo.instanceCount = 0;
  const glassMat = new ShaderMaterial({ ...quadMat, side: DoubleSide, vertexShader: GLASS_VS, fragmentShader: GLASS_FS, defines: { NG: [1, 3, 5][tier] },
    uniforms: { tScene: { value: null }, uView: { value: new Vector2(1, 1) }, uCam: { value: new Vector3() }, uLg: { value: L }, uD: { value: 72 }, uMode: { value: 0 }, uPxK: { value: 0 } } });
  const glass = new Mesh(gGeo, glassMat); glass.frustumCulled = false;
  const glassScene = new Scene(); glassScene.add(glass);
  /* 방금 그린 화면을 텍스처로 (바닥의 비친 상 · 유리의 굴절이 읽는다). 유리용(gmip)은 밉맵까지 — 흐린 유리가 미리 흐려 둔 단계를 읽는다 (약한 기기는 밉맵 없이 또렷한 유리만) */
  const MIP = tier > 0;
  const fbTex = (v, old, mip) => { if (old && old.image.width === v.x && old.image.height === v.y) return old; if (old) old.dispose(); const t = new FramebufferTexture(v.x, v.y); t.magFilter = LinearFilter; t.minFilter = mip ? LinearMipmapLinearFilter : LinearFilter; return t; };
  const mipmap = (t) => { const wt = renderer.properties.get(t).__webglTexture; if (!wt) return; renderer.state.bindTexture(gl.TEXTURE_2D, wt); gl.generateMipmap(gl.TEXTURE_2D); renderer.state.unbindTexture(); };
  let gmip = null;

  const camera = new PerspectiveCamera(30, 1, 1, 600);
  /* 셰이더를 미리 준비 (첫 장면 다음 프레임이 0.2초 멈춰 입장이 튀었다) */
  smoke.visible = true; renderer.compile(scene, camera); smoke.visible = false; renderer.compile(shadowScene, lightCam);   /* 연기 셰이더도 미리 (처음 터질 때 멈칫하지 않게) */
  for (const m of [copyMat, ghostMat, postMat]) { quad.material = m; renderer.compile(quadScene, camera); }
  renderer.compile(floorScene, camera); renderer.compile(glassScene, camera);
  let W = 1, H = 1, radius = 24, simUntil = 0, snapNext = true;

  /* 칸 목표 → 큐브 목표 (옛 좌표 → three 좌표) */
  const cellPos = new Float32Array(N * 3), cellDelay = new Float32Array(N);
  function writeTargets(dst, wOf){
    let r = 0;
    for (let i = 0; i < n; i++) {
      const k = cellOf[i], x = cellPos[k * 3] + local[i * 3], y = -cellPos[k * 3 + 1] + local[i * 3 + 1], z = -cellPos[k * 3 + 2] + local[i * 3 + 2];
      dst[i * 4] = x; dst[i * 4 + 1] = y; dst[i * 4 + 2] = z; dst[i * 4 + 3] = wOf(i, k);
      const d = x * x + y * y; if (d > r) r = d;
    }
    radius = Math.sqrt(r) + 2;
  }


  let lite = false;
  return {
    tier,
    /* 해상도를 1배까지 내려도 버거우면 마지막으로 그림자를 가볍게 (한 번만 — 셰이더를 다시 만든다) */
    isLite(){ return lite; },
    lite(){ if (lite) return; lite = true; Object.assign(cubeMat.defines, { NB: 4, NP: 8 }); Object.assign(wallMat.defines, { NB: 4, NP: 6 }); cubeMat.needsUpdate = wallMat.needsUpdate = true; },   /* 그림자 지도 크기는 그대로 — RenderTarget.setSize 가 깊이 텍스처 크기는 안 바꿔 그림자가 깨졌다(큐브가 검게) */
    grains: n, maxGlass: MAXG, glassBlur: MIP,
    /* 바닥 글자: 흰 글자를 그린 캔버스 (home.js 가 글꼴이 준비되면 그려서 넘긴다) */
    setWord(cv){ if (wordTex.value) wordTex.value.dispose(); const t = new CanvasTexture(cv); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); wordTex.value = t; wordAsp = cv.width / cv.height; },
    resize(w, h, dpr){ W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); },
    /* 챕터 전환: pos = 칸 목표(옛 좌표, N×3), delay = 칸마다 출발 지연(초). snap = 날지 않고 바로 */
    setTargets(pos, delay, t, snap){
      for (let i = 0; i < n; i++) { aData[i * 4] = bData[i * 4]; aData[i * 4 + 1] = bData[i * 4 + 1]; aData[i * 4 + 2] = bData[i * 4 + 2]; }   /* A.w(첫 입장에 붙잡힌 시각)는 그대로 */
      cellPos.set(pos); cellDelay.set(delay);
      writeTargets(bData, (i, k) => t + cellDelay[k] + (snap ? -1 : aSize[i * 4 + 3] * 0.06));
      if (snap) { for (let i = 0; i < n; i++) aData[i * 4 + 3] = bData[i * 4 + 3] = -1e9; snapNext = true; }
      tA.needsUpdate = tB.needsUpdate = true;
      simUntil = Math.max(simUntil, t + Math.max(...delay) + 2.5);
    },
    /* 첫 화면 테두리 → 픽셀 (index.html 의 테두리 로고를 누르면): hide() 로 숨겨 두었다가 cascade(t, 칸마다 지연) 로 칸이 차례로 톡톡 나타난다 */
    hide(){ appear.array.fill(1e9); appear.needsUpdate = true; },
    cascade(t, delay){ for (let i = 0; i < n; i++) appear.array[i] = t + delay[cellOf[i]]; appear.needsUpdate = true; },
    /* 첫 입장: 모두 셰이더가 시간으로 그린다 (큐브는 setTargets snap 으로 이미 제자리). 반환: land = 제목·헤더가 올라오는 시각 */
    intro(t){
      appear.array.fill(-10); appear.needsUpdate = true;
      introS = { t0: t, clock: 0, last: null };
      const v = renderer.getDrawingBufferSize(dbs), rt = (o) => new WebGLRenderTarget(v.x, v.y, o);
      freePost(); post = { scene: rt({ samples: 4, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }), acc: [rt({ type: HalfFloatType }), rt({ type: HalfFloatType })], i: 0 };
      return { land: t + 2.65 / INTRO_RATE, end: t + INTRO_END / INTRO_RATE };
    },
    /* 매 프레임: st = g (cx·cy·s·yaw·pitch·mode·flat·wall) + 빛 방향, cellFx = 칸마다 [dx,dy,dz,glow] (옛 좌표), cellM = [사라짐, 반짝임], cellZ = 칸 높이 늘이기 (없으면 0), boom = { v: [경과 초, 세기, 되감기 시작, 되감기 길이], bl: 폭발 10개 [x, y, 터지는 초, 반경] (새 좌표) } (01 ②)
       리뉴얼: fade = 조형물 세기 (1 = 그대로) · key = 빛 알갱이 색 [r,g,b] (선형) · stage = { k 바닥 0~1, word 글자 0~1, wx·wy·ww 글자 자리(css px: 가운데 x · 앞쪽 끝 y · 앞쪽 끝 너비), squash, y 바닥까지 칸 수, refl } · glass = { n, rect, par, par2 } (GLASS_VS 주석) */
    render(st){
      const t = st.t, dt = Math.min(Math.max(st.dt, 0), 1 / 30);
      const F = st.F, D = st.D;
      camera.fov = 2 * Math.atan(H / 2 / F) * 180 / Math.PI; camera.aspect = W / H;
      camera.setViewOffset(W, H, -(st.cx - W / 2), -(st.cy - H / 2), W, H);
      camera.position.set(0, 0, D); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      model.makeRotationFromEuler(euler.set(st.pitch, -st.yaw, 0, 'XYZ'));
      common.uScale.value = st.s; common.uMode.value = st.mode; common.uFlat.value = st.flat; common.uTime.value = t;
      common.uFade.value = st.fade === undefined ? 1 : st.fade; if (st.key) cubeMat.uniforms.uKey.value.fromArray(st.key);
      smoke.visible = !!(st.boom && st.boom.v[1] > 0); smokeMat.uniforms.uSA.value = (st.boom && st.boom.sa !== undefined ? st.boom.sa : 1) * common.uFade.value;
      if (st.boom) { uBoom.value.fromArray(st.boom.v); for (let i = 0; i < 10; i++) uBl.value[i].fromArray(st.boom.bl, i * 4); } else uBoom.value.y = 0;
      wallMat.uniforms.uWallZ.value = st.wall;
      common.uPoolR.value = 45 * st.s + 2000 * (1 - st.mode) * (1 - st.mode);
      Lt.set(st.light[0], st.light[1], st.light[2]).normalize();
      common.uLI.value = 2.6; common.uLCol.value.copy(NEUTRAL);
      if (introS) { if (introS.last !== null) introS.clock += Math.min(Math.max(t - introS.last, 0), 1 / 15) * INTRO_RATE; introS.last = t; }   /* 입장 시계는 프레임마다 최대 1/15초씩 — 멈칫한 프레임이 있어도 장면을 크게 건너뛰지 않고, 초당 15장 이상이면 제 속도 */
      const cu = cubeMat.uniforms, it = introS ? introS.clock : -1;
      cu.uIT.value = depthMat.uniforms.uIT.value = it; cu.uCamZ.value = D / st.s; cu.uTanH.value = H / 2 / F; cu.uAsp.value = W / H;
      if (introS && it > INTRO_END + 0.5) introS = null;
      if (post && !(it < INTRO_END)) freePost();
      cu.uExt.value.x = st.ext !== undefined ? st.ext : -1e9;
      cu.uHead.value = st.head || 0; cu.uCamD.value = D; cu.uShK.value = it < 0 ? 1 : Math.min(1, Math.max(0, (it - INTRO_END) / 0.5));   /* 입장 뒤 그림자가 서서히 */
      L.lerp(Lt.set(st.light[0], st.light[1], st.light[2]).normalize(), st.snapLight ? 1 : 1 - Math.exp(-dt * 3)).normalize();
      /* 기준 밝기: 이 각도의 앞면이 빛을 받을 때 = 1 (로고 색 그대로) */
      const Lr = Lt.set(st.light[0], st.light[1], st.light[2]).normalize().clone(), fN = Lt.set(0, 0, 1).applyMatrix4(model), am = cubeMat.uniforms.uAmb.value;
      cubeMat.uniforms.uRef.value = 2.6 * Math.max(fN.dot(Lr), 0.25) + am * (0.6 + 0.4 * (fN.y * 0.5 + 0.5));   /* 쉬는 빛 기준 — 입장 중엔 어둑했다가 로고 색으로 */


      for (let k = 0; k < N; k++) {
        const fx = st.cellFx, cm = st.cellM, o = k * 4, o2 = (N + k) * 4;
        cellData[o] = fx[o]; cellData[o + 1] = -fx[o + 1]; cellData[o + 2] = -fx[o + 2]; cellData[o + 3] = fx[o + 3];
        cellData[o2] = cm[k * 2]; cellData[o2 + 1] = cm[k * 2 + 1]; cellData[o2 + 2] = st.cellZ ? st.cellZ[k] : 0; cellData[o2 + 3] = cells[k].h;
      }
      tCell.needsUpdate = true;

      if (snapNext || t < simUntil) {
        simU.uTime.value = t; simU.uDt.value = dt; simU.uSnap.value = snapNext ? 1 : 0;
        gpu.compute(); snapNext = false;
      }
      posTex.value = gpu.getCurrentRenderTarget(posVar).texture; velTex.value = gpu.getCurrentRenderTarget(velVar).texture;

      /* 그림자 카메라: 로고(세계 원점)를 감싸는 정사영 */
      const hw = (radius * st.s + 8) * 1.2, dist = hw * 2 + 40;
      Object.assign(lightCam, { left: -hw, right: hw, top: hw, bottom: -hw, near: dist - hw * 2, far: dist + hw * 2 }); lightCam.updateProjectionMatrix();
      lightCam.position.copy(L).multiplyScalar(dist); lightCam.lookAt(0, 0, 0); lightCam.updateMatrixWorld();
      common.uLVP.value.multiplyMatrices(lightCam.projectionMatrix, lightCam.matrixWorldInverse);
      common.uLRange.value = hw * 4; common.uShadowW.value = hw * 2;
      cubeMat.uniforms.uNOff.value = 0.08 * st.s; cubeMat.uniforms.uBias.value = 0.03 * st.s;

      /* 무대 바닥: 조형물 아래 (17 + 띄운 칸)·배율. 글자 자리는 화면 좌표로 받아 바닥 좌표로 옮긴다 (조형물이 움직이거나 커져도 글자는 화면의 제자리) */
      const sg = st.stage, fk = sg && !post ? sg.k : 0, gls = st.glass, gn = gls && !post ? Math.min(gls.n, MAXG) : 0;
      if (fk > 0.002) {
        const fu = floorMat.uniforms, Y0 = (sg.y || 20) * st.s, wk = wordTex.value ? sg.word || 0 : 0;
        const v1 = ((sg.wy - st.cy) * D - F * Y0) / (F * ST + (sg.wy - st.cy) * CT), k1 = (D - v1 * CT) / F;          /* 화면 y → 바닥에서 카메라 쪽으로 간 거리 · 그 자리의 1px 이 몇 칸인지 */
        const wu = sg.ww * k1, uc = (sg.wx - st.cx) * k1, wd = wu / wordAsp * (sg.squash || 0.85) * (D - v1 * CT) / (D * ST + Y0 * CT);   /* 눕힌 글자는 세로가 눌려 보인다 → 그만큼 길게 그려 (도로 위 글자처럼) 객석에서 제 비례로 읽힌다 */
        fu.uFO.value.set(0, -Y0, 0); fu.uK.value = fk; fu.uWordK.value = wk; fu.uReflK.value = sg.refl === undefined ? 2.2 : sg.refl; fu.uFar.value = 30 * st.s;
        fu.uWord.value.set(uc - wu / 2, v1, 1 / wu, -1 / wd);
        const m = (a, b) => a + (b - a) * wk;
        fu.uPool.value.set(m(0, uc), m(9 * st.s, v1 - wd * 0.5), m(30 * st.s, wu * 0.62), m(17 * st.s, Math.max(wd * 1.7, 14 * st.s)));
        fu.uBlob.value.set(18 * st.s, 6 * st.s, 0.8, 0); fu.uYaw.value.set(Math.cos(st.yaw), -Math.sin(st.yaw));
        fu.uSN.value.set(0, 0, 1).transformDirection(model);
        fu.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      }
      if (gn > 0) {
        gRect.array.set(gls.rect.subarray(0, gn * 4)); gPar.array.set(gls.par.subarray(0, gn * 4)); gPar2.array.set(gls.par2.subarray(0, gn * 4)); if (gls.par3) gPar3.array.set(gls.par3.subarray(0, gn * 4));
        gRect.needsUpdate = gPar.needsUpdate = gPar2.needsUpdate = gPar3.needsUpdate = true; gGeo.instanceCount = gn;
        const gu = glassMat.uniforms; gu.uView.value.set(W, H); gu.uCam.value.set(st.cx, st.cy, F); gu.uD.value = D; gu.uMode.value = st.mode;
      }

      renderer.setRenderTarget(shadowRT); renderer.render(shadowScene, lightCam);
      if (!post) {
        renderer.setRenderTarget(null);
        const v = renderer.getDrawingBufferSize(dbs), gk = Math.min(1, Math.max(0, (simUntil - 0.8 - t) / 0.6)), trail = gk > 0 && it < 0;   /* 잔상: 큐브가 나는 동안만, 다 내려앉을 즈음 서서히 꺼진다 */
        renderer.autoClear = false; renderer.clear();
        if (trail) {
          const fresh = !ghost || ghost.image.width !== v.x || ghost.image.height !== v.y;
          ghost = fbTex(v, ghost);
          ghostMat.uniforms.uDamp.value = fresh ? 0 : Math.pow(0.4, dt * 60) * gk;            /* 아주 약하게: 한 프레임마다 60%씩 사라진다 */
          ghostMat.uniforms.tC.value = ghost; quad.material = ghostMat; renderer.render(quadScene, camera);
        } else if (ghost) { ghost.dispose(); ghost = null; }
        renderer.render(scene, camera);
        if (trail) renderer.copyFramebufferToTexture(ghost);                                  /* 잔상에는 조형물만 (바닥·유리는 그 뒤에 그린다) */
        if (fk > 0.002) {
          if (!trail) { grab = fbTex(v, grab); renderer.copyFramebufferToTexture(grab); }
          floorMat.uniforms.tScene.value = trail ? ghost : grab; renderer.render(floorScene, camera);
        }
        if (gn > 0) {
          gmip = fbTex(v, gmip, MIP); renderer.copyFramebufferToTexture(gmip); if (MIP) mipmap(gmip);
          glassMat.uniforms.tScene.value = gmip; glassMat.uniforms.uPxK.value = MIP ? v.x / W : 0; renderer.render(glassScene, camera);
        }
        renderer.autoClear = true;
        return;
      }
      /* 입장: 장면 → 초점·방사 블러·잔상 → 화면 */
      const v = renderer.getDrawingBufferSize(dbs), ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
      if (post.scene.width !== v.x || post.scene.height !== v.y) [post.scene, ...post.acc].forEach(r => r.setSize(v.x, v.y));
      renderer.setRenderTarget(post.scene); renderer.render(scene, camera);
      const pu = postMat.uniforms, src = post.acc[post.i], dst = post.acc[1 - post.i];
      const sk = Math.max(0, Math.min(1, (it - 1.85) / 0.55));
      pu.tC.value = post.scene.texture; pu.tPrev.value = src.texture; pu.uPx.value.set(1 / v.x, 1 / v.y);
      pu.uBlur.value = v.y * 0.0065 * (1 - ss(0.1, 1.1, it));                                                       /* 초점: 화면 전체가 살짝 나갔다가(약 5px) 1초 안에 맞는다 */
      pu.uZoom.value = 0.09 * Math.pow(Math.sin(Math.PI * sk), 1.5);                                                  /* 빨려 들 때 소실점으로 */
      const dm = 0.55 + 0.33 * ss(0.4, 1.85, it) + 0.06 * Math.sin(Math.PI * sk), fade = 1 - ss(2.4, 3.0, it), f60 = dt * 60;
      pu.uDamp.value = Math.pow(Math.min(0.62, Math.max(0, 1 - (1 - dm) / 0.6)), f60) * fade;     /* 화면 잔상은 은은하게만 (길이는 큐브 꼬리가 맡는다 — 끊기지 않게), 로고가 서면 사라진다. 120Hz 화면에서도 같게 */
      pu.uFZ.value = (0.002 + 0.007 * ss(0.6, 1.85, it) + 0.012 * Math.sin(Math.PI * sk)) * f60 * fade;            /* 피드백이 흐르는 속도 = 날아가는 속도를 따라 */
      vp.set(0, 0, -1).transformDirection(model).multiplyScalar(1e4).add(camera.position).project(camera); pu.uVP.value.set(vp.x * 0.5 + 0.5, vp.y * 0.5 + 0.5);
      quad.material = postMat; renderer.setRenderTarget(dst); renderer.render(quadScene, camera);
      copyMat.uniforms.tC.value = dst.texture; quad.material = copyMat; renderer.setRenderTarget(null); renderer.render(quadScene, camera);
      post.i = 1 - post.i;
    },
    dispose(){
      gpu.dispose(); shadowRT.dispose(); tA.dispose(); tB.dispose(); tCell.dispose(); box.dispose(); geo.dispose();
      cubeMat.dispose(); wallMat.dispose(); depthMat.dispose(); wall.geometry.dispose(); freePost(); if (ghost) ghost.dispose(); if (grab) grab.dispose(); if (wordTex.value) wordTex.value.dispose();
      fGeo.dispose(); floorMat.dispose(); gGeo.dispose(); glassMat.dispose(); if (gmip) gmip.dispose(); ghostMat.dispose(); postMat.dispose(); copyMat.dispose(); quad.geometry.dispose(); renderer.dispose();
    }
  };
}
