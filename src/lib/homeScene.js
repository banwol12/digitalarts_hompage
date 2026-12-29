/* 메인 홈 3D 씬 (three.js) — 로고 픽셀 530칸을 각각 작은 픽셀 큐브 여러 개로 채운다.
   · 첫 입장 (사용자 지정): 초점이 살짝 나간 화면에 크기·깊이가 제각각인 큐브가 떠 있고, 초점이 맞아 가는 동안(0.15초부터) 카메라가 z축으로 천천히 출발해 → 1.7초 동안 일정한 양이
     가속하며 카메라를 스치고(z축, 가까이 지나가는 큐브는 초점 밖이라 흐리고 잔상이 남는다) → 0.45초 동안 촥 빨려 들며 다 지나가 버린다.
     이어 로고 칸들이 소실점에서 튀어나와 가운데부터 바깥으로 촤라락 펼쳐지며 제자리에 급제동해 박힌다 (옆으로 모이지 않는다).
   · 첫 챕터의 빛은 카메라에 달린 조명 (렌즈 약간 위·왼쪽, 카메라를 따라간다, 가까울수록 밝다).
   · 큐브 모서리는 살짝 깎아(베벨) 빛이 모서리에 걸린다 — 입장 중엔 또렷하게, 다 모이면 옅게.
     챕터가 바뀌면 큐브가 GPU 에서 힘으로 새 자리로 날아간다 (날 때만 기운다). 나는 동안엔 속도만큼 짧은 꼬리 + 화면에 옅은 잔상이 남아
     픽셀이 다른 모습으로 바뀌고 되돌아가는 움직임이 눈에 잘 들어온다.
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
            두께를 지나 뒷면에서 다시 꺾여 나와 조형물 평면에 닿는 자리를 읽는다. 맑은 유리판은 살짝 볼록한 두꺼운 판, 세로 골 유리는 골마다 둥근 기둥 렌즈.
   · 로고 플레이 다시 만들기 (2026-12-28): 폭발·연기·불꽃을 걷어내고, 같은 픽셀 526칸이 화면마다 다른 것이 된다 (연출은 home.js 의 renderSC). 여기서 맡는 것:
     영상 (MEDIA · screen) — 픽셀이 스스로 빛나는 화면이 된다. 흐르는 결 위로 로고가 아래에서 타오르고, 휜 벽(uArc)의 영상은 바닥에 거울처럼 비친다 (바닥에서 튕긴 시선이 원기둥에 닿는 자리를 읽는다).
     땅 (buildLand · SHAPE) — 로고 모양의 높이 지도. 앞면 알갱이가 저마다 제 높이의 기둥이 되고, 이웃보다 높은 만큼만 옆면을 그린다. 경계(uWire) 오른쪽은 아직 종이 위의 선 그림.
     기울기 (tiltOf) — 칸마다 제 가운데를 축으로 돌아선다 (커서를 바라보는 조각 · 휜 벽). 빛나는 픽셀 하나(uPt)가 빛이 되어 나머지를 비춘다.
     겉면만 (aFace) — 내려앉은 알갱이는 칸의 겉으로 드러나는 면만 그린다. 알갱이끼리 맞닿은 속면이 가는 띠로 새어 나와 면마다 자글자글한 줄이 지던 것을 없앤다.
   · 셋째 판 (2026-12-28 저녁)에서 더한 것:
     자유 상자 (SWARM · S3D.swarm) — 로고 칸에 매이지 않은 상자들. 자리 · 크기 · 방향을 home.js 가 프레임마다 채운다 (코드 글자의 픽셀과 거기서 풀려난 알갱이 · 학년의 알갱이 · 픽셀 커서 · 비틀린 줄의 뒷면). 바닥에 비친 상은 뒤집어 한 번 더 그린다 (MIRROR).
     물감 (FLOW_FS · st.flow) — 휘저은 흑백 물감을 작은 판에 풀어 땅처럼 솟게 한다. 솟은 결의 기울기대로 빛이 흐른다.
     여러 화면 (st.frames) — 같은 무대를 화면 조각마다 다른 카메라로 찍는다.
     천 (CLOTH_VS · CLOTH_FS · st.cloth, 12-29) — 01 ④ 의 흰 화면. 움직임은 homeCloth.js 가 계산하고, 여기서는 점 사이를 매끈하게 이어 빛과 그림자를 입힌다. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, BoxGeometry, InstancedBufferGeometry,
  InstancedBufferAttribute, Mesh, PlaneGeometry, ShaderMaterial, WebGLRenderTarget, DepthTexture, UnsignedIntType,
  DataTexture, FramebufferTexture, RGBAFormat, FloatType, HalfFloatType, NearestFilter, LinearFilter, LinearMipmapLinearFilter, NoBlending, Vector2, Vector3, Vector4, Matrix3, Matrix4, Euler, RedFormat, UnsignedByteType, Color, SRGBColorSpace,
  BufferGeometry, BufferAttribute, CanvasTexture, DoubleSide, BackSide, CustomBlending, OneFactor, DynamicDrawUsage, ClampToEdgeWrapping
} from 'three';
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js';
import { createCloth, VEIL } from './homeCloth.js';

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
uniform float uLRange, uSoft, uSearch, uShadowW, uTexel, uLI, uPoolR, uMode;    /* uSearch: 가리는 것을 찾는 둘레 — 가리는 것이 바닥에서 높이 뜰수록 넓어야 한다. 낮게 뜬 작은 것(글자의 픽셀)은 좁혀야 빠뜨리지 않는다 (그림자에 흰 점이 박히지 않게) */
uniform vec3 uL, uLCol;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec2 vogel(int i, int n, float phi){ float r = sqrt((float(i) + 0.5) / float(n)), t = float(i) * 2.39996323 + phi; return r * vec2(cos(t), sin(t)); }
float pcss(vec3 pW, float bias){
  vec3 sc = (uLVP * vec4(pW, 1.0)).xyz * 0.5 + 0.5;
  if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0) return 1.0;
  float dr = sc.z - bias / uLRange, phi = ign(gl_FragCoord.xy) * 6.2831853, sr = uSoft * uSearch / uShadowW, sum = 0.0, cnt = 0.0;
  for (int i = 0; i < NB; i++) { float d = texture2D(tShadow, sc.xy + vogel(i, NB, phi) * sr).r; if (d < dr) { sum += d; cnt += 1.0; } }
  if (cnt < 0.5) return 1.0;
  float pen = clamp((dr - sum / cnt) * uLRange * uSoft / uShadowW, uTexel * 1.5, sr), lit = 0.0;
  for (int i = 0; i < NP; i++) lit += step(dr, texture2D(tShadow, sc.xy + vogel(i, NP, phi + 1.7) * pen).r);
  return lit / float(NP);
}
float spot(vec3 pW){ vec3 a = pW - uL * dot(pW, uL); return exp(-dot(a, a) / (uPoolR * uPoolR)); }
uniform float uScale;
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

/* ── 로고 플레이 (12-28): 칸마다 상태를 섞는다 — 영상(C0.w) · 기울기(C2.xy) · 땅(C2.z). 칸 텍스처 세 줄: C0 dx·dy·dz·영상 / C1 작아짐·밝기·높이 늘이기·칸 반깊이 / C2 기울기 x·y축·땅·빛남 ── */
/* 영상 (01 ① 공간): 벽(픽셀 판)과 바닥을 함께 흐르는 빛의 결. uMed: x 흐른 시간 · y 로고가 켜진 높이(칸 — 아래에서 위로 타오른다. -50 아래면 로고 없이 결만, 더 밝게) · z 칸 간격 · w 바닥 영상 세기 */
const MEDIA = /* glsl */`
uniform vec4 uMed;
float silk(vec2 p){
  float t = uMed.x; vec2 w = p + 1.7 * vec2(sin(p.y * 0.31 + t * 0.5), sin(p.x * 0.23 - t * 0.37 + 1.0));
  return 0.5 + 0.5 * sin(w.x * 0.36 + w.y * 0.62 - t * 0.9 + 1.4 * sin(w.y * 0.21 + t * 0.23));
}`;
/* 모양: 그림과 그림자가 같은 식을 쓴다. tLand = 로고 모양의 땅 (알갱이마다 높이 — 로고 밖은 0) */
const SHAPE = /* glsl */`
uniform sampler2D tLand, tFlow;
uniform float uFlow;   /* 03 미디어아트: 1 = 땅 대신 흐르는 물감 (FLOW_FS 가 그린 높이가 그대로 솟는다) */
uniform vec4 uWire;    /* 01 ② 선 그림 → 땅: y 경계 자리(칸 — 그 왼쪽이 솟은 땅) · z 경계 폭(칸) · w 경계가 기운 정도 */
attribute vec2 aHome;  /* 로고에서 이 알갱이의 자리 (칸, y 위쪽) */
float landAt(vec2 h){ vec2 uv = vec2((h.x + 17.0) / 32.0, (17.0 - h.y) / 34.0); return uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0 ? textureLod(tLand, uv, 0.0).r : 0.0; }
float lineAt(vec2 h){ return 1.0 - smoothstep(-uWire.z, uWire.z, uWire.y - h.x - uWire.w * h.y); }
float dyeAt(vec2 h){ return textureLod(tFlow, vec2((h.x + 17.0) / 32.0, (h.y + 17.0) / 34.0), 0.0).r; }
float riseAt(vec2 h){
  if (uFlow > 0.5) return step(0.01, landAt(h)) * (0.5 + 4.6 * dyeAt(h));                  /* 물감은 끊지 않고 매끄럽게 — 끊으면 흐를 때 알갱이가 톡톡 튄다 */
  return floor(landAt(h) * (1.0 - lineAt(h)) * float(GM) + 0.5) / float(GM);               /* 땅의 높이는 알갱이 단위로 끊는다 — 복셀로 쌓은 땅 */
}
mat3 tiltOf(vec2 a){ float cx = cos(a.x), sx = sin(a.x), cy = cos(a.y), sy = sin(a.y); return mat3(cy, 0.0, -sy, sy * sx, cx, cy * sx, sy * cx, -sx, cy * cx); }`;

/* 큐브 하나 = 픽셀 하나. 위치는 시뮬레이션, 칸 단위 움직임(숨쉬기·튀어나옴·물결·빛)은 칸 텍스처에서 */
const CUBE_VS = /* glsl */`
uniform sampler2D tPos, tVel, tCell;
uniform mat4 uModel;
uniform float uScale, uTime, uIT, uCamZ, uTanH, uAsp, uPC, uFlat;
uniform vec2 uExt;     /* 납작한 로고 → 입체: [시작 초, 칸마다 걸리는 초] (로딩 로고가 걷힌 뒤 가운데부터 솟는다) */
attribute vec4 aRef;   /* xy 시뮬레이션 uv · z 칸 u · w 깊이 AO */
attribute vec4 aSize;  /* xyz 큐브 크기 · w 무작위 */
attribute vec3 aLoc;   /* 칸 가운데에서 이 알갱이까지 */
attribute float aFace; /* 이 알갱이의 면 가운데 칸의 겉면인 것 (1 왼쪽 · 2 오른쪽 · 4 위 · 8 아래 · 16 앞) */
attribute vec4 aOff;   /* 칸을 상자 하나로 그릴 때만 (아래 lod): 알갱이 자리 → 칸 가운데 · w 0. 알갱이로 그릴 때는 이 속성이 없어 (0, 0, 0, 1) */
uniform float uPxU;    /* 조형물 자리에서 화면 1px 이 몇 칸인지 */
attribute float aAppear, aEdge;   /* aEdge: 이 칸의 바깥 변 (왼 1 · 오른 2 · 위 4 · 아래 8) — 선 그림의 윤곽선 */
varying vec3 vN, vW, vBox, vAx, vAy, vAz;
varying float vAo, vGlow, vSeed, vRise, vFlash, vBev, vTail, vStr, vFl, vTone, vWire, vEdge;
varying vec2 vCell, vMed;
varying float vWet;
${FIELD}
${MEDIA}
${SHAPE}
/* 벽에 흐르는 영상 (p: 판 좌표, 칸): 어두운 결 위로 로고가 밝게 타오른다. 로고 픽셀 하나 = 판 반 칸 */
float screen(vec2 p){
  float s = silk(p), g = 0.25 / float(GM), on = smoothstep(0.0, 1.6, uMed.y - p.y + 0.9 * sin(p.x * 0.8 + uMed.x * 1.7)), m = 0.0;
  vec2 h = vec2(p.x * 2.0 - 1.0, p.y * 2.0);
  if (on > 0.0) m = on * 0.25 * (step(0.01, landAt(h + 2.0 * vec2(g, g))) + step(0.01, landAt(h + 2.0 * vec2(-g, g))) + step(0.01, landAt(h + 2.0 * vec2(g, -g))) + step(0.01, landAt(h - 2.0 * vec2(g, g))));
  return mix(0.035 + (uMed.y < -50.0 ? 0.62 : 0.36) * s * s * s, 0.68 + 0.32 * silk(p * 1.15 + vec2(9.0, 4.0)), m);
}
mat3 rotAxis(vec3 a, float t){ float c = cos(t), s = sin(t), o = 1.0 - c;
  return mat3(c + a.x * a.x * o, a.y * a.x * o + a.z * s, a.z * a.x * o - a.y * s, a.x * a.y * o - a.z * s, c + a.y * a.y * o, a.z * a.y * o + a.x * s, a.x * a.z * o + a.y * s, a.y * a.z * o - a.x * s, c + a.z * a.z * o); }
void main(){
  vec4 P = texture2D(tPos, aRef.xy), V = texture2D(tVel, aRef.xy);
  vec4 C0 = texture2D(tCell, vec2(aRef.z, 0.1667)), C1 = texture2D(tCell, vec2(aRef.z, 0.5)), C2 = texture2D(tCell, vec2(aRef.z, 0.8333));
  float s = aSize.w, big = smoothstep(0.35, 1.2, -C1.x), tilt = clamp(length(V.xyz) * 0.04, 0.0, 1.0) * (1.0 - big);   /* 나는 동안만 기울고, 멈추면 반듯하게. 여러 칸 크기로 커진 덩어리는 기울지 않는다 (구르면 어지럽다) */
  P.xyz = mix(P.xyz + aOff.xyz, vec3(aHome, aLoc.z), big); V *= 1.0 - big;                          /* 덩어리의 알갱이들은 저마다 날아오지 않고 한 몸으로 있는다 (따로 도착하면 덩어리에 금이 간다) */
  float u = clamp((uTime - aAppear) / 0.6, 0.0, 1.0), e = 1.0 - (1.0 - u) * (1.0 - u) * (1.0 - u), lit = step(aAppear, uTime);
  vec3 sh = vec3(vec2(C1.x * mix(clamp(0.5 + 0.5 * (aLoc.z + position.z * aSize.z) / C1.w, 0.0, 1.0), 1.0, smoothstep(0.03, 0.06, abs(C1.x)))), C1.x);   /* C1.x: 칸이 작아짐 (코드 조각으로 바뀌며 사라짐 · 01 ① 하프톤 등). 3% 이하의 틈은 앞쪽만 벌어진 홈 — 뒤까지 뚫으면 밝은 바탕이 흰 줄로 새어 보인다 (03 인터랙션·테크) */
  vec3 base = vec3(P.xy, P.z * e) + C0.xyz, size = aSize.xyz * vec3(mix(0.8, 1.0, e), mix(0.8, 1.0, e), mix(0.04, 1.0, e)) * lit * (1.0 - sh);
  base -= aLoc * sh;                                                                      /* 알갱이마다 제자리에서 줄면 사이로 # 모양 틈이 났다 → 칸 가운데로 모이며 줄어 칸 하나가 통째로 작아진다 */
  base.z -= (C1.w - aLoc.z) * (1.0 - C1.x) * C1.z; size.z *= 1.0 + C1.z;                 /* C1.z: 칸 높이 늘이기 — 윗면은 그대로 두고 아래로 (02 ① 벽·기둥이 바닥에서 솟는다) · C1.w = 칸 반깊이 */
  float bright = smoothstep(0.0, 0.4, u) * lit, flash = 0.0, bev = 0.3, glowV = 0.0;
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
  float fm = C2.z, wk = fm > 0.002 ? fm * lineAt(aHome) : 0.0, fz = mix(1.0, 0.05, uFlat);
  base.z *= fz; tailB.z *= fz;                                                            /* 2D(납작): 알갱이 층의 깊이 자리도 납작하게 — 두께만 줄이면 앞면이 카메라 쪽으로 나와 원근만큼 커 보인다 */
  float xe = clamp((uTime - uExt.x - length(P.xy) * 0.028) / uExt.y, 0.0, 1.0);
  vFl = max(uFlat, 1.0 - xe * xe * (3.0 - 2.0 * xe)); vTone = C1.y;                       /* 납작함: 2D 이거나 · 아직 솟지 않은 입장 로고 */
  size.z *= mix(1.0, 0.05, vFl);
  vMed = vec2(C0.w, C0.w > 0.002 ? screen((P.xy - aLoc.xy) / uMed.z + aLoc.xy) : 0.0);
  vWire = wk; vEdge = aEdge; vCell = aLoc.xy + position.xy * aSize.xy;
  vec3 lp = R * (position * size);
  float hd = step(0.0, position.z);                                                       /* 앞면 꼭짓점은 지금 자리, 뒷면은 꼬리 끝 → 지나온 길을 덮는 기둥. 회전 전 좌표로 나눠 굴러도 꼭짓점이 앞뒤를 오가지 않는다 (꼬리가 갑자기 뒤집히던 버그) */
  vWet = 0.0; bev *= (1.0 - big) * aOff.w;                  /* 여러 칸 크기로 커진 덩어리: 알갱이 사이의 모서리 띠와 밝기 얼룩을 지워 한 덩이로 보이게 */
  vTail = hd; vStr = clamp(distance(base, tailB) / (3.0 * max(size.x, 1e-3)), 0.0, 0.95);   /* 꼬리 끝일수록 어둡게 = 잔상 */
  vec3 pm = mix(tailB, base, hd) + lp, nrm = normal; float off = 0.0, ao = aRef.w * mix(0.725 + 0.55 * position.z, 1.0, aOff.w);
  /* 01 ② 땅: 앞면 알갱이마다 제 높이의 기둥이 된다. 옆면은 이웃보다 높은 만큼만 그린다 (맞닿은 면은 아예 없다). 경계 오른쪽은 종이 위의 납작한 선 그림 — 경계가 지나가며 선이 땅으로 솟는다 */
  if (fm > 0.002) {
    float fr = step(16.0, aFace), top = max(riseAt(aHome), 0.04), nb = normal.z > 0.5 ? 0.0 : riseAt(aHome + normal.xy / float(GM));
    if (fm > 0.98 && (fr < 0.5 || normal.z < -0.5 || (normal.z < 0.5 && nb > top - 0.01))) off = 1.0;
    float lz = fr > 0.5 ? mix(nb, top, position.z + 0.5) : 0.0;
    pm.z = mix(pm.z, C0.z + lz, fm); vec4 hh = vec4(riseAt(aHome + vec2(1.6, 0.0)), riseAt(aHome - vec2(1.6, 0.0)), riseAt(aHome + vec2(0.0, 1.6)), riseAt(aHome - vec2(0.0, 1.6))); float hi = 0.25 * (hh.x + hh.y + hh.z + hh.w); ao = mix(ao, (0.45 + 0.55 * smoothstep(0.0, 2.0, lz)) * clamp(1.0 - 0.3 * (hi - lz), 0.45, 1.25), fm); 
    if (uFlow > 0.5) {                                                                    /* 물감: 먹빛에서 흰빛까지. 알갱이 윗면을 결의 기울기대로 눕혀 젖은 물감처럼 빛이 흐른다 */
      float d = dyeAt(aHome); vTone += fm * mix(-0.94, 1.25, d * d * (3.0 - 2.0 * d)); vWet = fm;
      if (normal.z > 0.5) nrm = normalize(vec3((hh.y - hh.x) * 0.34 * fm, (hh.w - hh.z) * 0.34 * fm, 1.0));
    } else vTone += fm * (1.0 - wk) * mix(-0.2, 0.34, smoothstep(0.6, 6.2, top));          /* 높을수록 밝다 — 눈 덮인 봉우리 */
  }
  mat3 Q = tiltOf(C2.xy); vec3 pv = vec3(P.xy - aLoc.xy + C0.xy, (P.z - aLoc.z) * e + C0.z - C1.w * (1.0 - C1.x) * C1.z);   /* 칸이 제 가운데를 축으로 기운다 */
  pm = pv + Q * (pm - pv);
  vec4 w = uModel * vec4(pm * uScale, 1.0);
  mat3 MR = mat3(uModel) * Q * R;
  vW = w.xyz; vN = MR * nrm; vBox = position; vAx = MR[0]; vAy = MR[1]; vAz = MR[2];
  vAo = ao; vGlow = max(glowV, C2.w); vSeed = mix(s, 0.03647, big); vRise = bright; vFlash = flash; vBev = bev;
  gl_Position = projectionMatrix * viewMatrix * w;
  if (off > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  /* 제자리에 내려앉은 알갱이는 칸의 겉면만 그린다. 알갱이끼리 맞닿은 속면은 가려져야 하는데, 화면에서 한 픽셀도 안 되는 가는 띠라
     깊이 보간 오차만큼 이웃 앞면을 뚫고 새어 나와 면마다 자글자글한 세로줄이 생겼다 (옆에서 비추는 빛에서는 그 띠가 그늘이라 더 도드라진다).
     날아다니는 동안은 알갱이가 흩어져 있으니 여섯 면을 다 그린다 */
  if (fm < 0.002 && length(V.xyz) < 0.05 && u >= 1.0 && (uIT < 0.0 || uIT >= INTRO_END)) {
    float keep = normal.z > 0.5 ? step(16.0, aFace) : normal.x < -0.5 ? mod(aFace, 2.0) : normal.x > 0.5 ? mod(floor(aFace * 0.5), 2.0)
               : normal.y > 0.5 ? mod(floor(aFace * 0.25), 2.0) : normal.y < -0.5 ? mod(floor(aFace * 0.125), 2.0) : 0.0;
    if (keep < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    if (normal.z < 0.5) {                                                                 /* 칸의 옆면: 같은 높이의 이웃 칸과 맞닿은 자리에서도 새지 않게, 가늘게 보일수록 깊이만 뒤로 민다 (화면 자리는 그대로) */
      float c = abs(dot(normalize(vN), normalize(w.xyz - cameraPosition)));
      float e = min(uPxU * sqrt(max(1.0 - c * c, 0.0)) / max(c, 0.02), 2.0 * uScale) / max(gl_Position.w, 1.0);
      gl_Position.z -= projectionMatrix[3][2] * e / (1.0 + e);
    }
  }
}`;

const CUBE_FS = /* glsl */`
uniform vec3 uAlb, uKey;
uniform float uNOff, uBias, uRef, uAmb, uHead, uCamD, uShK, uFade, uPxR;
uniform vec3 uHeadOff;
uniform vec4 uPt;       /* 빛나는 픽셀 하나 (01 ③ 반응): 자리(세계) · 세기 — 조각들이 이 빛을 받는다 */
varying vec3 vN, vW, vBox, vAx, vAy, vAz;
varying float vAo, vGlow, vSeed, vRise, vFlash, vBev, vTail, vStr, vFl, vTone, vWire, vEdge;
varying vec2 vCell, vMed;
varying float vWet;
${LIGHT}
void main(){
  vec3 q = vBox * 2.0, f = smoothstep(vec3(0.8), vec3(1.0), abs(q)) * sign(q);         /* 베벨: 모서리 쪽으로 법선을 기울여 모서리에 빛이 걸린다 */
  vec2 qw = fwidth(q.xy) * uPxR;                                                          /* 알갱이 하나가 css 1px 에 얼마나 지나가는지: 알갱이가 서너 px 뿐이면(1배 화면) 모서리 띠가 1px 도 안 돼 면이 자글자글해진다 → 그땐 베벨을 끈다 */
  float bvk = vBev * (1.0 - smoothstep(0.28, 0.5, max(qw.x, qw.y)));
  vec3 n = normalize(normalize(vN) + (f.x * vAx + f.y * vAy + f.z * vAz) * 0.55 * bvk);
  vec3 V = normalize(cameraPosition - vW), Lw = normalize(mix(uL, normalize(V + uHeadOff), uHead));   /* uHead: 카메라에 달린 조명 (첫 챕터) */
  if (uPt.w > 0.002) Lw = normalize(mix(Lw, normalize(uPt.xyz - vW), uPt.w));
  float att = mix(1.0, clamp(pow(uCamD / max(distance(cameraPosition, vW), 1.0), 2.0), 0.0, 1.8), uHead);   /* 헤드라이트: 가까울수록 밝다 */
  float sh = mix(1.0, pcss(vW + normalize(vN) * uNOff, uBias), uShK * (1.0 - uPt.w)), ndl = max(dot(n, Lw), 0.0);
  ndl = mix(ndl, max(ndl, 0.8), vStr);                                                    /* 꼬리 옆면도 앞면만큼 밝게 (움직임 흐림 = 물체 색이 고르게 번진 것) — 끊긴 구슬처럼 보이지 않게 */
  float hemi = uAmb * (0.6 + 0.4 * (n.y * 0.5 + 0.5)) * vAo;
  float shade = (uLI * ndl * sh * spot(vW) * att + hemi * mix(1.0, min(att, 1.0), uHead)) / uRef * vRise;   /* 빛을 정면으로 받는 앞면 = 1 → 로고 파일 색 그대로 */
  vec3 H = normalize(Lw + V);
  float nh = max(dot(n, H), 0.0), spec = (pow(nh, 60.0) * (0.08 + 0.25 * bvk) + pow(nh, 26.0) * 0.22 * vWet) * ndl * sh;
  vec3 col = (uAlb * uLCol * shade * (0.98 + 0.04 * fract(vSeed * 13.71)) + spec * uLCol) * (1.0 + vFlash * 0.4) * mix(1.0, smoothstep(0.0, 1.0, vTail), vStr);
  col = mix(col, uAlb, vFl * (1.0 - vWire)) * (1.0 + vTone);                              /* 2D: 모든 면을 로고 파일 색 하나로 (#A7A7A7) · vTone 칸 밝기 */
  col = mix(col, uKey * (1.0 + 0.4 * mix(ndl, 1.0, vFl)), clamp(vGlow, 0.0, 0.92));      /* 스스로 빛나는 픽셀 */
  vec3 c = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)) + (ign(gl_FragCoord.xy + 17.0) - 0.5) / 255.0;
  if (vMed.x > 0.002) {                                                                   /* 영상을 띄운 픽셀: 앞면이 스스로 빛난다. 알갱이마다 가는 검은 틈 — 발광 소자를 모아 만든 벽 */
    float gp = 1.0 - smoothstep(0.4, 0.5, max(abs(vBox.x), abs(vBox.y))) * 1.0, gf = 1.0 - smoothstep(0.1, 0.3, max(qw.x, qw.y) * 0.5);
    c = mix(c, mix(c * 0.35, vec3(vMed.y) * mix(1.0, gp, 0.55 * gf), step(0.49, vBox.z)), min(vMed.x, 1.0));
  }
  vec4 oc = vec4(c, 1.0);
  vec2 fw = max(fwidth(vCell), vec2(1e-5)) * uPxR;                                        /* 칸 좌표가 css 1px 에 얼마나 변하는지 (선 굵기를 화면 px 로 맞춘다) */
  if (vWire > 0.002) {
    /* 선 그림: 칸은 비우고(종이가 비친다) 변만 긋는다 — 안쪽 격자는 가늘고 옅게, 로고 윤곽은 굵고 진하게. 솟은 이웃 칸의 그림자는 종이처럼 받는다 */
    vec2 d0 = (vCell + 0.5) / fw, d1 = (0.5 - vCell) / fw;
    float front = step(0.49, vBox.z), e = floor(vEdge + 0.5);
    float grid = 1.0 - smoothstep(0.25, 0.8, min(min(d0.x, d1.x), min(d0.y, d1.y)));
    float sil = max(max(mod(e, 2.0) * (1.0 - smoothstep(0.7, 1.5, d0.x)), mod(floor(e * 0.5), 2.0) * (1.0 - smoothstep(0.7, 1.5, d1.x))),
                    max(mod(floor(e * 0.25), 2.0) * (1.0 - smoothstep(0.7, 1.5, d1.y)), mod(floor(e * 0.125), 2.0) * (1.0 - smoothstep(0.7, 1.5, d0.y))));
    float la = max(grid * 0.2, sil * 0.8) * front, sa = (1.0 - sh) * 0.3 * (1.0 - uMode) * front;
    oc = mix(oc, vec4(vec3(uMode) * la, la + (1.0 - la) * sa), vWire);                    /* premultiplied: 흰 바탕에선 먹선, 검정 위에선 흰 선 */
  }
  gl_FragColor = oc * uFade;   /* uFade: 글 뒤로 물러난 조형물 (검정 위에선 어둑하게, 흰 바탕 위에선 옅게) — premultiplied */
}`;

/* 자유 상자 (로고 플레이 셋째 판, 12-28): 로고 칸에 매이지 않는 상자들 — 흘러와 쌓이는 알갱이(02) · 잔상 여러 겹과 픽셀 커서(03).
   자리·크기·방향은 home.js 가 프레임마다 정해 넘긴다. 빛과 재질은 로고 큐브와 같은 셰이더(CUBE_FS)라 섞여도 한 물질로 보인다.
   MIRROR: 무대 바닥에 비친 상 — 같은 상자를 바닥 아래로 뒤집어 어둡게 한 번 더 그린다 (바닥에서 높을수록 옅다) */
const SWARM_VS = /* glsl */`
uniform mat4 uModel;
uniform float uScale, uSwW, uSwB;     /* uSwW 1 = 조형물이 돌아도 따라 돌지 않는다 (무대 좌표) · uSwB 모서리에 걸리는 빛 */
uniform vec4 uMir;                    /* 바닥: x 세기 · y 조형물 가운데에서 바닥까지 · zw 바닥의 법선 */
attribute vec4 iPos, iSize, iRot;     /* 자리(칸) · 밝기 / 크기 · 스스로 빛남(-1 = 바닥에 비친 상만) / 방향(쿼터니언) */
varying vec3 vN, vW, vBox, vAx, vAy, vAz;
varying float vAo, vGlow, vSeed, vRise, vFlash, vBev, vTail, vStr, vFl, vTone, vWire, vEdge, vWet;
varying vec2 vCell, vMed;
vec3 qrot(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  mat4 M = uSwW > 0.5 ? mat4(1.0) : uModel; mat3 R = mat3(M);
  vec4 w = M * vec4((iPos.xyz + qrot(iRot, position * iSize.xyz)) * uScale, 1.0);
  vW = w.xyz; vN = R * qrot(iRot, normal); vBox = position;
  vAx = R * qrot(iRot, vec3(1.0, 0.0, 0.0)); vAy = R * qrot(iRot, vec3(0.0, 1.0, 0.0)); vAz = R * qrot(iRot, vec3(0.0, 0.0, 1.0));
  vAo = 1.0; vGlow = max(iSize.w, 0.0); vSeed = 0.03647; vRise = 1.0; vFlash = 0.0; vBev = uSwB; vTail = 1.0; vStr = 0.0; vFl = 0.0; vTone = iPos.w; vWire = 0.0; vEdge = 0.0; vWet = 0.0; vCell = vec2(0.0); vMed = vec2(0.0);
#ifdef MIRROR
  float h = dot(w.xyz + vec3(0.0, uMir.y, 0.0), vec3(0.0, uMir.zw)); w.xyz -= 2.0 * h * vec3(0.0, uMir.zw);
  vRise = uMir.x * exp(-max(h, 0.0) / (15.0 * uScale)) * step(0.0, h);
#endif
  gl_Position = projectionMatrix * viewMatrix * w;
#ifndef MIRROR
  if (iSize.w < -0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);                             /* 비친 상만 그리는 상자 */
#endif
  if (iSize.x < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const SWARM_DEPTH_VS = /* glsl */`
uniform mat4 uModel;
uniform float uScale, uSwW;
attribute vec4 iPos, iSize, iRot;
vec3 qrot(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  vec4 w = vec4((iPos.xyz + qrot(iRot, position * iSize.xyz)) * uScale, 1.0); if (uSwW < 0.5) w = uModel * w;
  gl_Position = iSize.x < 0.004 || iSize.w < -0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * w;
}`;

/* 흐르는 물감 (03 미디어아트): 소용돌이치는 흐름(컬 노이즈)에 먹과 흰 물감을 실어 보낸다. 지난 장면을 흐름만큼 되짚어 읽으니(이류) 결이 늘어나고 접히며 스스로 무늬가 된다.
   섞여 회색으로 뭉개지지 않게 새 물감이 조금씩 배어들고(uInit 1 = 처음부터 새로) 대비를 살짝 되살린다 */
const FLOW_FS = /* glsl */`
uniform sampler2D tC;
uniform float uT, uDt, uInit;
varying vec2 vUv;
${NOISE}
float psi(vec2 p){ return snoise(vec3(p * 0.85, uT * 0.045)) + 0.42 * snoise(vec3(p * 1.9 + 7.0, uT * 0.07 + 3.0)); }
void main(){
  vec2 asp = vec2(32.0, 34.0) / 34.0, p = vUv * asp * 2.0; const float e = 0.02;
  vec2 v = vec2(psi(p + vec2(0.0, e)) - psi(p - vec2(0.0, e)), psi(p - vec2(e, 0.0)) - psi(p + vec2(e, 0.0))) / (2.0 * e);
  float d = texture2D(tC, vUv - (v * 0.062 + vec2(0.018, 0.03)) * uDt / asp).r;
  float b = 0.5 + 0.5 * sin(5.6 * (p.x * 0.55 + p.y) + 2.6 * snoise(vec3(p * 0.9, uT * 0.05 + 9.0)) - uT * 0.32); b = smoothstep(0.2, 0.8, b);
  d = mix(d, b, uInit > 0.5 ? 1.0 : 1.0 - exp(-uDt * 0.42));
  d = clamp(d + (d - 0.5) * uDt * 0.8, 0.0, 1.0);
  gl_FragColor = vec4(d, d, d, 1.0);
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
uniform float uFlat, uBiasW, uFade, uShA;   /* uShA: 종이에 지는 그림자의 짙기 */
uniform vec4 uSlab;    /* 픽셀 판의 뒤판: xy 반너비·반높이(칸) · z 뒷면 자리 · w 세기 */
uniform mat3 uMI;
varying vec3 vW, vN;
${LIGHT}
void main(){
  float a = (1.0 - pcss(vW, uBiasW)) * uShA * (1.0 - uFlat) * (1.0 - uMode) * uFade;   /* 2D 에선 그림자 없음 */
  if (uSlab.w > 0.002) {                                                                  /* 큐브 사이 틈으로 흰 종이가 비치면 흰 격자 줄로 보인다 (사용자 9-28: 싫다) → 판 뒤는 어둡게 */
    vec3 o = uMI * cameraPosition / uScale, d = uMI * (vW - cameraPosition); vec2 p = abs(o.xy + d.xy * (uSlab.z - o.z) / d.z);
    if (p.x < uSlab.x && p.y < uSlab.y) a = max(a, 0.74 * uSlab.w * (1.0 - uMode));
  }
  if (a < 0.002) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}`;

/* 천 (01 ④ 창작 스튜디오 — 움직임은 homeCloth.js): 펼쳐져 있을 때는 종이 색 그대로라 화면과 구별되지 않고, 솟거나 접힌 만큼만 그늘이 진다. 종이보다 밝아질 수는 없으니 빛을 받는 쪽은 아주 조금만 희어진다 */
const CLOTH_VS = /* glsl */`
uniform mat4 uModel;
uniform float uScale, uWallZ;
uniform sampler2D tCl;       /* 점마다 자리(xyz) · 우묵한 정도 */
uniform vec2 uCN;            /* 점의 수 (가로, 세로) */
varying vec3 vW, vN, vP;
varying float vA;
void main(){                 /* position.xy = 몇 번째 점인지(소수까지). 점 사이는 3차 B-스플라인으로 이어 접힌 자리도 매끈하다 */
  vec2 i = min(floor(position.xy), uCN - 2.0), f = position.xy - i, g = 1.0 - f, f2 = f * f, g2 = g * g;
  vec4 wx = vec4(g2.x * g.x, 3.0 * f2.x * f.x - 6.0 * f2.x + 4.0, 3.0 * g2.x * g.x - 6.0 * g2.x + 4.0, f2.x * f.x) / 6.0, wy = vec4(g2.y * g.y, 3.0 * f2.y * f.y - 6.0 * f2.y + 4.0, 3.0 * g2.y * g.y - 6.0 * g2.y + 4.0, f2.y * f.y) / 6.0;
  vec4 dx = vec4(-g2.x, 3.0 * f2.x - 4.0 * f.x, 4.0 * g.x - 3.0 * g2.x, f2.x) * 0.5, dy = vec4(-g2.y, 3.0 * f2.y - 4.0 * f.y, 4.0 * g.y - 3.0 * g2.y, f2.y) * 0.5, p = vec4(0.0), u = vec4(0.0), v = vec4(0.0);
  for (int b = 0; b < 4; b++) {
    vec4 r = vec4(0.0), d = vec4(0.0);
    for (int a = 0; a < 4; a++) { vec4 c = texelFetch(tCl, ivec2(clamp(i + vec2(float(a), float(b)) - 1.0, vec2(0.0), uCN - 1.0)), 0); r += wx[a] * c; d += dx[a] * c; }
    p += wy[b] * r; u += wy[b] * d; v += dy[b] * r;
  }
  vec4 w = uModel * vec4((p.xyz + vec3(0.0, 0.0, uWallZ + 0.03)) * uScale, 1.0);
  vW = w.xyz; vN = mat3(uModel) * cross(u.xyz, v.xyz); vA = p.w; vP = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const CLOTH_FS = /* glsl */`
uniform mat4 uModel;
uniform sampler2D tMark;     /* 로고의 모양 (칸 하나 = 8점, 가장자리를 아주 조금 풀었다) */
uniform float uK, uShA, uSh, uGo, uBk, uTone, uHug;   /* uSh: 그림자를 받는 정도 · uGo: 떠날 때는 솟은 곳만 남기고 펼쳐진 곳부터 비운다 (넘어가는 화면을 다 덮지 못해도 천의 끝이 보이지 않게) · uTone: 움직이는 동안 종이보다 아주 조금 어둑하다 — 빛 받는 결이 희게 드러나고, 떨어질 때 종이와 갈라져 보인다 · uHug: 바짝 달라붙은 정도 */
varying vec3 vW, vN, vP;
varying float vA;
${LIGHT}
float mark(vec2 p){ return texture2D(tMark, p / vec2(40.0, 42.0) + 0.5).r; }
void main(){
  vec3 n = normalize(vN), V = normalize(cameraPosition - vW), up = normalize(mat3(uModel) * vec3(0.0, 0.0, 1.0)); float cav = vA;
  if (uHug > 0.002) {                                                                      /* 바짝 달라붙으면 픽셀의 모서리까지 배어 나온다 (점과 점 사이보다 고운 결은 로고 모양에서 읽는다) */
    const float e = 0.09; float h = uHug * smoothstep(1.2, 3.0, vP.z) * (1.0 - smoothstep(6.5, 7.6, vP.z));
    n = normalize(n - mat3(uModel) * vec3(mark(vP.xy + vec2(e, 0.0)) - mark(vP.xy - vec2(e, 0.0)), mark(vP.xy + vec2(0.0, e)) - mark(vP.xy - vec2(0.0, e)), 0.0) * 1.1 * h);
    cav = max(cav, h * 0.55 * (1.0 - mark(vP.xy)));
  }
  float nv = dot(n, V), back = smoothstep(-0.05, -0.3, nv) * uBk; vec3 m = nv < 0.0 ? normalize(n - V * nv * 1.02) : n;   /* 뒷면은 뒤집어 본다. 접힌 마루에서 딱 자르면 가는 먹선이 새어, 앞면의 결에서 뒷면의 결로 부드럽게 넘긴다. 벽에 붙어 있을 때는 뒷면이 보일 수 없다 (uBk 0 — 윤곽의 끝에 걸린 뒷면이 먹점으로 새지 않게) */
  float sh = mix(1.0, pcss(vW + mix(m, -n, step(0.5, back)) * 0.22 * uScale, 0.05 * uScale), uSh), f = (dot(up, uL) + 0.06) / 1.06, d = mix(max((dot(m, uL) + 0.06) / 1.06, 0.0), max((0.06 - dot(n, uL)) / 1.06, 0.0), back);
  float a = pow(1.0 - uShA, 2.2), amb = a * f / (1.0 - a);                               /* 펼친 천에 진 그림자 = 종이에 진 그림자와 같은 짙기 */
  float k = (amb * (0.55 + 0.45 * abs(dot(mix(m, n, back), up))) * (1.0 - 0.75 * cav) + d * sh) / (amb + f);
  k = k > 1.0 ? 1.0 + (0.075 + 2.4 * (1.0 - uTone)) * (1.0 - exp((1.0 - k) * 1.3)) : k;
  gl_FragColor = vec4(vec3(0.9686, 0.9686, 0.9608) * uTone * pow(k, 1.0 / 2.2) + (ign(gl_FragCoord.xy + 17.0) - 0.5) / 255.0, 1.0) * uK * mix(1.0, smoothstep(0.2, 1.6, vP.z), uGo);
}`;

const DEPTH_VS = /* glsl */`
uniform sampler2D tPos, tVel, tCell;
uniform mat4 uModel;
uniform float uScale, uTime, uIT;
attribute vec4 aRef;
attribute vec4 aSize;
attribute vec3 aLoc;
attribute float aAppear, aFace;
${SHAPE}
void main(){
  if (uIT >= 0.0 && uIT < ${INTRO_END.toFixed(2)}) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }      /* 입장 중엔 그림자 없음 (끝나면 서서히 드러난다) */
  vec4 P = texture2D(tPos, aRef.xy), C0 = texture2D(tCell, vec2(aRef.z, 0.1667)), C1 = texture2D(tCell, vec2(aRef.z, 0.5)), C2 = texture2D(tCell, vec2(aRef.z, 0.8333)); P.xyz = mix(P.xyz, vec3(aHome, aLoc.z), smoothstep(0.35, 1.2, -C1.x));
  float u = clamp((uTime - aAppear) / 0.6, 0.0, 1.0), e = 1.0 - (1.0 - u) * (1.0 - u) * (1.0 - u), fm = C2.z;
  vec3 grow = vec3(mix(0.8, 1.0, e), mix(0.8, 1.0, e), mix(0.04, 1.0, e)) * step(aAppear, uTime);
  vec3 sz = aSize.xyz * grow * (1.0 - C1.x); sz.z *= 1.0 + C1.z;
  vec3 pm = vec3(P.xy, P.z * e) + C0.xyz - aLoc * C1.x - vec3(0.0, 0.0, (C1.w - aLoc.z) * (1.0 - C1.x) * C1.z) + position * sz;
  if (fm > 0.002) {
    if (fm > 0.98 && (aFace < 16.0 || lineAt(aHome) > 0.97)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }   /* 선 그림인 곳은 그림자를 드리우지 않는다 */
    pm.z = mix(pm.z, C0.z + (aFace < 16.0 ? 0.0 : (position.z + 0.5) * riseAt(aHome)), fm);
  }
  vec3 pv = vec3(P.xy - aLoc.xy + C0.xy, (P.z - aLoc.z) * e + C0.z - C1.w * (1.0 - C1.x) * C1.z);
  gl_Position = projectionMatrix * viewMatrix * uModel * vec4((pv + tiltOf(C2.xy) * (pm - pv)) * uScale, 1.0);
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
uniform vec4 uArc;     /* 휜 벽 (01 ① 공간): x 반지름(칸, 0 = 평평) · y 휜 축의 z · z 벽 아래 끝의 y · w 빛 번짐 세기 */
uniform float uLodK;   /* 화면 텍스처 1칸이 세계에서 얼마나 되는지의 역수 (밉맵이 있을 때만, 없으면 0) — 흐릴수록 미리 흐려 둔 단계를 읽는다 */
uniform mat3 uMI;      /* 세계 → 조형물 좌표 */
varying vec3 vW;
varying vec2 vF;
${LIGHT}
void main(){
  vec3 V = normalize(vW - cameraPosition);
  vec2 pd = (vF - uPool.xy) / uPool.zw;
  float pool = exp(-dot(pd, pd));                                                        /* 위에서 떨어지는 빛 웅덩이 */
  vec2 bq = vec2(vF.x * uYaw.x - vF.y * uYaw.y, vF.x * uYaw.y + vF.y * uYaw.x) / uBlob.xy;   /* 떠 있는 조형물 바로 아래의 그늘 — 조형물이 돌면 같이 돈다 */
  float shade = 1.0 - uBlob.z * exp(-dot(bq, bq));
  vec2 wuv = (vF - uWord.xy) * uWord.zw;
  float wt = texture2D(tWord, wuv).r;                                                    /* 갈림길 밖에서 읽는다: 안에서 읽으면 글자판 가장자리에서 미분이 깨져 애플 그래픽 카드에서 글자 끝에 점선이 생긴다 */
  float wm = (wuv.x > 0.0 && wuv.x < 1.0 && wuv.y > 0.0 && wuv.y < 1.0) ? wt * uWordK : 0.0;
  float lit = 0.05 + 0.95 * pool * shade;
  vec3 col = mix(vec3(0.014), vec3(0.86), wm) * lit;                                     /* 바닥은 거의 검정, 글자는 흰 페인트 */
  /* 비친 조형물: 바닥에서 튕긴 시선이 조형물 평면(uSN)에 닿는 자리를 화면에서 읽는다. 닿기까지 멀수록(= 조형물의 높은 곳일수록) 흐리고 옅다 */
  vec3 R = reflect(V, uFN);
  float dn = dot(R, uSN), tz = dn < -1e-3 ? -dot(vW, uSN) / dn : -1.0;
  if (uArc.x > 0.5) {                                                                     /* 휜 벽: 평면 대신 원기둥에 닿는 자리 */
    vec3 om = uMI * vW / uScale, dm = uMI * R; vec2 oc = om.xz - vec2(0.0, uArc.y), r = oc / uArc.x;
    float a = dot(dm.xz, dm.xz), b = dot(oc, dm.xz), k = b * b - a * (dot(oc, oc) - uArc.x * uArc.x);
    tz = k > 0.0 ? (-b + sqrt(k)) / a * uScale : -1.0;
  }
  if (tz > 0.0 && uReflK > 0.0) {
    float fr = 0.04 + 0.96 * pow(1.0 - max(dot(-V, uFN), 0.0), 5.0), rough = 0.006 + 0.022 * smoothstep(0.0, 60.0, tz), ph = ign(gl_FragCoord.xy) * 6.2832;
    float lod = uLodK > 0.0 ? max(log2(max(rough * tz * uLodK * 1.4 / sqrt(float(NR)), 1.0)), 0.0) : 0.0;
    vec3 acc = vec3(0.0);
    for (int i = 0; i < NR; i++) {
      float a = ph + float(i) * 2.39996, rr = sqrt((float(i) + 0.5) / float(NR)) * rough * tz;
      vec4 q = uVP * vec4(vW + R * tz + vec3(cos(a) * rr, sin(a) * rr * 1.6, 0.0), 1.0);
      vec2 uv = q.xy / q.w * 0.5 + 0.5;
      if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) acc += pow(textureLod(tScene, uv, lod).rgb, vec3(2.2));
    }
    acc /= float(NR);
    if (uArc.w > 0.002 && uLodK > 0.0) {                                                  /* 벽이 내는 빛이 바닥에 번진다: 아주 흐린 단계(64px 안팎)를 한 번 더 — 매끈한 바닥에 거친 결이 섞인 콘크리트 */
      vec4 q = uVP * vec4(vW + R * tz, 1.0); vec2 uv = clamp(q.xy / q.w * 0.5 + 0.5, 0.0, 1.0);
      acc = mix(acc, pow(textureLod(tScene, uv, lod + 4.2).rgb, vec3(2.2)) * 1.25, 0.42 * uArc.w);
    }
    col += acc * fr * uReflK * exp(-tz / uFar) * (1.0 - 0.6 * wm);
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

/* 로고 모양의 땅 (01 ② 형태): 로고가 곧 섬이다 — 물가(로고의 가장자리)에서 멀수록 높고, 결이 진 산등성이가 얹힌다. 알갱이 하나가 한 점 (32M × 34M, 첫 줄이 맨 위) */
function buildLand(cells, M){
  const GW = 32 * M, GH = 34 * M, d = new Float32Array(GW * GH), out = new Float32Array(GW * GH);
  for (const c of cells) { const x0 = Math.round(c.gx + 16.5) * M, y0 = Math.round(c.gy + 16.5) * M; for (let y = 0; y < M; y++) d.fill(1e6, (y0 + y) * GW + x0, (y0 + y) * GW + x0 + M); }
  const at = (x, y) => x < 0 || y < 0 || x >= GW || y >= GH ? 0 : d[y * GW + x], Q2 = Math.SQRT2;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x; if (d[i]) d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + Q2, at(x + 1, y - 1) + Q2); }
  for (let y = GH - 1; y >= 0; y--) for (let x = GW - 1; x >= 0; x--) { const i = y * GW + x; if (d[i]) d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + Q2, at(x - 1, y + 1) + Q2); }
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), e = hash(i + 1, j + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + e) * f * g; };
  const ridge = (x, y) => { let a = 0.56, s = 0, w = 1; for (let o = 0; o < 5; o++) { let n = 1 - Math.abs(2 * vn(x, y) - 1); n *= n; s += a * n * w; w = Math.min(1, n * 1.7); const u = 1.6 * x + 1.2 * y + 3.1; y = -1.2 * x + 1.6 * y + 7.7; x = u; a *= 0.48; } return s; };
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x; if (!d[i]) continue;
    const c = (d[i] - 0.5) / M, cx = x / M, cy = y / M, k = 1 - Math.exp(-c / 1.7), wx = vn(cx * 0.21 + 9, cy * 0.21) * 2.2, wy = vn(cx * 0.21, cy * 0.21 + 31) * 2.2;
    out[i] = Math.max(1 / M, Math.round((0.25 + 0.9 * k + 8.6 * k * k * ridge(cx * 0.115 + wx * 0.12 + 4.2, cy * 0.115 + wy * 0.12 + 1.7)) * M) / M);
  }
  const t = new DataTexture(out, GW, GH, RedFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t;
}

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
      grains.push([k, (ix + 0.5) / M - 0.5, -((iy + 0.5) / M - 0.5), c.h - (iz + 0.5) * dz, dz, 1 - 0.55 * iz / nz,
        (ix === 0 ? 1 : 0) + (ix === M - 1 ? 2 : 0) + (iy === 0 ? 4 : 0) + (iy === M - 1 ? 8 : 0) + (iz === 0 ? 16 : 0)]);   /* 칸 겉면: 1 왼쪽 · 2 오른쪽 · 4 위 · 8 아래 · 16 앞 */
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
  const tA = tex(aData), tB = tex(bData);
  const pos0 = gpu.createTexture(), vel0 = gpu.createTexture();
  const velVar = gpu.addVariable('textureVelocity', VEL, vel0), posVar = gpu.addVariable('texturePosition', POS, pos0);
  gpu.setVariableDependencies(velVar, [velVar, posVar]); gpu.setVariableDependencies(posVar, [velVar, posVar]);
  const simU = { uTime: { value: 0 }, uDt: { value: 1 / 60 }, uSnap: { value: 1 }, uRamp: { value: 0.15 }, tA: { value: tA }, tB: { value: tB } };
  Object.assign(velVar.material.uniforms, simU);
  Object.assign(posVar.material.uniforms, simU);
  const err = gpu.init();
  if (err) { renderer.dispose(); throw new Error(err); }

  /* 칸 텍스처: 0행 = 움직임(xyz)·영상, 1행 = 작아짐·밝기·높이 늘이기·반깊이, 2행 = 기울기(x·y축)·땅·스스로 빛남 */
  const cellData = new Float32Array(N * 3 * 4), tCell = new DataTexture(cellData, N, 3, RGBAFormat, FloatType);
  tCell.minFilter = tCell.magFilter = NearestFilter; tCell.needsUpdate = true;

  const shadowRT = new WebGLRenderTarget(SM, SM, { depthTexture: new DepthTexture(SM, SM, UnsignedIntType) });
  const lightCam = new OrthographicCamera(-40, 40, 40, -40, 1, 200);
  const L = new Vector3(-0.42, 0.62, 0.66).normalize(), Lt = new Vector3();
  const model = new Matrix4(), euler = new Euler(0, 0, 0, 'XYZ');
  const posTex = { value: null }, velTex = { value: null };
  const common = {
    tShadow: { value: shadowRT.depthTexture }, uLVP: { value: new Matrix4() }, uLRange: { value: 160 }, uSoft: { value: 0.09 }, uSearch: { value: 9 }, uShadowW: { value: 80 },
    uTexel: { value: 1 / SM }, uLI: { value: 2.6 }, uPoolR: { value: 30 }, uMode: { value: 1 }, uL: { value: L }, uLCol: { value: new Vector3(1.0, 0.96, 0.9) },
    uModel: { value: model }, uScale: { value: 1 }, uTime: { value: 0 }, uFlat: { value: 0 }, uFade: { value: 1 },
    uMed: { value: new Vector4(0, 99, 1, 0) }, tLand: { value: null }, tFlow: { value: null }, uFlow: { value: 0 }, uMI: { value: new Matrix3() }, uPt: { value: new Vector4() }
  };
  const uWire = { value: new Vector4(0, 60, 2, 0) };
  common.tLand.value = buildLand(cells, M);

  const box = new BoxGeometry(1, 1, 1), geo = new InstancedBufferGeometry();
  geo.index = box.index; geo.setAttribute('position', box.getAttribute('position')); geo.setAttribute('normal', box.getAttribute('normal'));
  const appear = new InstancedBufferAttribute(new Float32Array(n).fill(-10), 1);
  geo.setAttribute('aRef', new InstancedBufferAttribute(aRef, 4)); geo.setAttribute('aSize', new InstancedBufferAttribute(aSize, 4)); geo.setAttribute('aAppear', appear); geo.setAttribute('aLoc', new InstancedBufferAttribute(local, 3));
  /* 선 그림의 윤곽선: 칸마다 이웃이 없는 변 (로고 격자에서) */
  const cellAt = new Set(cells.map((c) => Math.round(c.gx * 2) + ',' + Math.round(c.gy * 2)));
  const openOf = cells.map((c) => { const has = (dx, dy) => cellAt.has(Math.round((c.gx + dx) * 2) + ',' + Math.round((c.gy + dy) * 2)); return (has(-1, 0) ? 0 : 1) + (has(1, 0) ? 0 : 2) + (has(0, -1) ? 0 : 4) + (has(0, 1) ? 0 : 8); });
  geo.setAttribute('aEdge', new InstancedBufferAttribute(Float32Array.from(grains, (g) => openOf[g[0]]), 1));
  geo.setAttribute('aHome', new InstancedBufferAttribute(Float32Array.from(grains.flatMap((g) => [cells[g[0]].gx + g[1], -cells[g[0]].gy + g[2]])), 2));
  geo.setAttribute('aFace', new InstancedBufferAttribute(Float32Array.from(grains, (g) => g[6]), 1));
  geo.instanceCount = n;
  /* 칸 하나를 상자 하나로 (03 기획·연출의 여러 화면): 알갱이로 찍으면 화면 수만큼 무거워진다. 재질은 그대로, 칸마다 첫 알갱이의 자리를 빌려 칸 크기의 상자를 그린다 */
  const lod = new InstancedBufferGeometry(), first = []; grains.forEach((g, i) => { if (first[g[0]] === undefined) first[g[0]] = i; });
  lod.index = box.index; lod.setAttribute('position', box.getAttribute('position')); lod.setAttribute('normal', box.getAttribute('normal')); lod.instanceCount = N;
  Object.entries({
    aRef: [4, (i) => [aRef[i * 4], aRef[i * 4 + 1], aRef[i * 4 + 2], 1]], aSize: [4, (i, k) => [1, 1, 2 * cells[k].h, 0.03647]], aAppear: [1, () => [-10]], aLoc: [3, () => [0, 0, 0]], aEdge: [1, (i, k) => [openOf[k]]],
    aHome: [2, (i, k) => [cells[k].gx, -cells[k].gy]], aFace: [1, () => [31]], aOff: [4, (i) => [-local[i * 3], -local[i * 3 + 1], -local[i * 3 + 2], 0]]
  }).forEach(([name, [size, f]]) => lod.setAttribute(name, new InstancedBufferAttribute(Float32Array.from(first.flatMap(f)), size)));
  const cubeMat = new ShaderMaterial({
    vertexShader: CUBE_VS, fragmentShader: CUBE_FS, defines: { NB: SQ[0], NP: SQ[1], GM: M },
    uniforms: { ...common, tPos: posTex, tVel: velTex, tCell: { value: tCell }, uNOff: { value: 0.1 }, uBias: { value: 0.03 }, uHead: { value: 0 }, uCamD: { value: 72 }, uShK: { value: 1 }, uHeadOff: { value: new Vector3(-0.3, 0.42, 0) }, uIT: { value: -1 }, uPC: { value: /[?&]intro=pc\b/.test(location.search) ? 1 : 0 }, uCamZ: { value: 72 }, uTanH: { value: 0.35 }, uAsp: { value: 1.6 },
      uAlb: { value: new Vector3(0.3864, 0.3864, 0.3864) }, uRef: { value: 2 }, uAmb: { value: 0.35 },   /* uAlb = #A7A7A7 (선형) — 전공 키컬러 rgb(167,167,167) */
      uKey: { value: new Vector3(1, 1, 1) }, uExt: { value: new Vector2(-1e9, 0.9) }, uWire, uPxR: { value: 1 }, uPxU: { value: 0.05 } }
  });
  const cubes = new Mesh(geo, cubeMat); cubes.frustumCulled = false;
  /* 자유 상자 무리: 로고 칸마다 알갱이 8개(데스크톱) · 4개(폰·약한 기기)까지. 재질의 값(uniform)은 로고 큐브와 한 벌을 같이 쓴다 */
  const SWN = N * (tier < 2 ? 4 : 8), SWI = ['iPos', 'iSize', 'iRot'].map(() => new InstancedBufferAttribute(new Float32Array(SWN * 4), 4).setUsage(DynamicDrawUsage)), swGeo = new InstancedBufferGeometry();
  swGeo.index = box.index; swGeo.setAttribute('position', box.getAttribute('position')); swGeo.setAttribute('normal', box.getAttribute('normal'));
  ['iPos', 'iSize', 'iRot'].forEach((k, i) => swGeo.setAttribute(k, SWI[i])); swGeo.instanceCount = 0;
  const swU = Object.assign(cubeMat.uniforms, { uSwW: { value: 0 }, uSwB: { value: 0.3 }, uMir: { value: new Vector4() } });
  const swMat = new ShaderMaterial({ vertexShader: SWARM_VS, fragmentShader: CUBE_FS, defines: { ...cubeMat.defines }, uniforms: swU });
  const mirMat = new ShaderMaterial({ vertexShader: SWARM_VS, fragmentShader: CUBE_FS, defines: { ...cubeMat.defines, MIRROR: 1 }, uniforms: swU, side: BackSide });
  const swarm = new Mesh(swGeo, swMat), mirror = new Mesh(swGeo, mirMat); swarm.frustumCulled = mirror.frustumCulled = false; swarm.visible = mirror.visible = false;
  const wallMat = new ShaderMaterial({
    vertexShader: WALL_VS, fragmentShader: WALL_FS, defines: { NB: SQ[2], NP: SQ[3] }, transparent: true, premultipliedAlpha: true, depthWrite: false,
    uniforms: { ...common, uWallZ: { value: -5.5 }, uShA: { value: 0.3 }, uBiasW: { value: 0.05 }, uSlab: { value: new Vector4() }, uMI: common.uMI }
  });
  const wall = new Mesh(new PlaneGeometry(600, 400), wallMat); wall.frustumCulled = false; wall.renderOrder = -1;
  /* 천: 점의 자리와 그늘을 homeCloth.js 가 프레임마다 채우고, 그릴 때는 점 사이를 CR 등분해 매끈하게 잇는다 */
  const CR = tier > 1 ? 3 : 2, cloth = createCloth({ cells, fine: tier > 1 }), clGeo = new BufferGeometry(), clU = { ...common, uWallZ: wallMat.uniforms.uWallZ, uShA: { value: 0.38 }, uSh: { value: 1 }, uGo: { value: 0 }, uBk: { value: 0 }, uK: { value: 1 }, uTone: { value: 1 }, uHug: { value: 0 }, tCl: { value: null }, uCN: { value: new Vector2() }, tMark: { value: null } };
  { const d = cloth.mark(8), t = new DataTexture(d.data, d.w, d.h, RedFormat, UnsignedByteType); t.minFilter = t.magFilter = LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; clU.tMark.value = t; }
  const clMat = new ShaderMaterial({ vertexShader: CLOTH_VS, fragmentShader: CLOTH_FS, defines: { NB: SQ[2], NP: SQ[3] }, uniforms: clU, side: DoubleSide, transparent: true, premultipliedAlpha: true });
  const clDepth = new ShaderMaterial({ vertexShader: CLOTH_VS, fragmentShader: 'void main(){ gl_FragColor = vec4(1.0); }', colorWrite: false, side: DoubleSide, uniforms: clU });
  const veil = new Mesh(clGeo, clMat), shadowVeil = new Mesh(clGeo, clDepth); veil.frustumCulled = shadowVeil.frustumCulled = false; veil.visible = shadowVeil.visible = false;
  function clothFit(e, fresh){
    if (!cloth.fit(e, fresh)) return false;
    const c = cloth.grid, w = (c.nx - 1) * CR + 1, h = (c.ny - 1) * CR + 1, g = new Float32Array(w * h * 3), ix = new Uint32Array((w - 1) * (h - 1) * 6);
    for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 3) { g[o] = i / CR; g[o + 1] = j / CR; }
    for (let j = 0, o = 0; j + 1 < h; j++) for (let i = 0; i + 1 < w; i++, o += 6) { const a = j * w + i, b = a + w; ix[o] = a; ix[o + 1] = a + 1; ix[o + 2] = b; ix[o + 3] = a + 1; ix[o + 4] = b + 1; ix[o + 5] = b; }
    clGeo.dispose(); clGeo.setAttribute('position', new BufferAttribute(g, 3)); clGeo.setIndex(new BufferAttribute(ix, 1));
    if (clU.tCl.value) clU.tCl.value.dispose(); const t = new DataTexture(c.data, c.nx, c.ny, RGBAFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; clU.tCl.value = t; clU.uCN.value.set(c.nx, c.ny); return true;
  }
  clothFit(small ? [-22, 22, -60, 30] : [-62, 26, -26, 26]);
  /* 빛나는 픽셀의 은은한 둘레 빛 (01 ③ 반응) — 픽셀 뒤에 깔려 더해지는 빛 한 겹 */
  const haloMat = new ShaderMaterial({ transparent: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, depthTest: false, depthWrite: false,
    uniforms: { uPt: common.uPt, uScale: common.uScale, uMode: common.uMode },
    vertexShader: 'uniform vec4 uPt; uniform float uScale; varying vec2 vP; void main(){ vP = position.xy * 2.0; vec4 v = viewMatrix * vec4(uPt.xyz, 1.0); v.xy += position.xy * 22.0 * uScale; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform vec4 uPt; uniform float uMode; varying vec2 vP; float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); } void main(){ float r = length(vP), a = 0.3 * uPt.w * uMode * exp(-r * r * 9.0) * smoothstep(1.0, 0.6, r); gl_FragColor = vec4(vec3(a + (ign(gl_FragCoord.xy) - 0.5) / 255.0 * step(0.002, a)), 0.0); }' });
  const halo = new Mesh(new PlaneGeometry(1, 1), haloMat); halo.frustumCulled = false; halo.renderOrder = 2; halo.visible = false;
  const NEUTRAL = new Vector3(1, 1, 1);
  let introS = null, post = null;
  const quadMat = { depthTest: false, depthWrite: false, blending: NoBlending };
  const postMat = new ShaderMaterial({ ...quadMat, vertexShader: QUAD_VS, fragmentShader: POST_FS, defines: { NT: [6, 8, 12][tier] },
    uniforms: { tC: { value: null }, tPrev: { value: null }, uPx: { value: new Vector2() }, uVP: { value: new Vector2() }, uBlur: { value: 0 }, uZoom: { value: 0 }, uDamp: { value: 0 }, uFZ: { value: 0 } } });
  const copyMat = new ShaderMaterial({ ...quadMat, vertexShader: QUAD_VS, fragmentShader: 'uniform sampler2D tC; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tC, vUv); }', uniforms: { tC: { value: null } } });
  const quad = new Mesh(new PlaneGeometry(2, 2), postMat); quad.frustumCulled = false;
  const quadScene = new Scene(); quadScene.add(quad);
  const dbs = new Vector2(), vp = new Vector3(), clr = new Color();
  /* 챕터 전환 잔상: 지난 화면을 반쯤 어둡게 먼저 깔고 그 위에 지금 장면 → 화면을 복사해 다음 프레임의 잔상으로 (지금 큐브 뒤로만 남는다) */
  let ghost = null;
  const ghostMat = new ShaderMaterial({ ...quadMat, vertexShader: QUAD_VS, fragmentShader: 'uniform sampler2D tC; uniform float uDamp; varying vec2 vUv; void main(){ gl_FragColor = max(texture2D(tC, vUv) * uDamp - 1.0 / 255.0, 0.0); }', uniforms: { tC: { value: null }, uDamp: { value: 0 } } });
  function freePost(){ if (post) { [post.scene, ...post.acc].forEach(r => r.dispose()); post = null; } }
  const scene = new Scene(); scene.add(wall, cubes, swarm, mirror, halo, veil);
  const depthMat = new ShaderMaterial({ vertexShader: DEPTH_VS, fragmentShader: 'void main(){ gl_FragColor = vec4(1.0); }', colorWrite: false, defines: { GM: M },
    uniforms: { tPos: posTex, tVel: velTex, tCell: { value: tCell }, uModel: common.uModel, uScale: common.uScale, uTime: common.uTime, uIT: { value: -1 }, uWire, tLand: common.tLand, tFlow: common.tFlow, uFlow: common.uFlow } });
  const shadowCubes = new Mesh(geo, depthMat); shadowCubes.frustumCulled = false;
  const swDepth = new ShaderMaterial({ vertexShader: SWARM_DEPTH_VS, fragmentShader: 'void main(){ gl_FragColor = vec4(1.0); }', colorWrite: false, uniforms: { uModel: common.uModel, uScale: common.uScale, uSwW: swU.uSwW } });
  const shadowSwarm = new Mesh(swGeo, swDepth); shadowSwarm.frustumCulled = false; shadowSwarm.visible = false;
  const shadowScene = new Scene(); shadowScene.add(shadowCubes, shadowSwarm, shadowVeil);
  /* 흐르는 물감 판: 두 장을 번갈아 쓴다 (알갱이보다 조금 곱게) */
  const FW = 32 * (M + 1), FH = 34 * (M + 1), flowRT = [0, 1].map(() => new WebGLRenderTarget(FW, FH, { type: HalfFloatType, magFilter: LinearFilter, minFilter: LinearFilter, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, depthBuffer: false }));
  const flowMat = new ShaderMaterial({ ...quadMat, vertexShader: QUAD_VS, fragmentShader: FLOW_FS, uniforms: { tC: { value: null }, uT: { value: 0 }, uDt: { value: 0 }, uInit: { value: 1 } } });
  let flowI = 0, flowOn = false, flowWarm = 0, flowT0 = 0;
  const flowStep = (t, dt, init) => { const u = flowMat.uniforms; u.tC.value = flowRT[flowI].texture; u.uT.value = t; u.uDt.value = dt; u.uInit.value = init ? 1 : 0; quad.material = flowMat; renderer.setRenderTarget(flowRT[1 - flowI]); renderer.render(quadScene, camera); flowI = 1 - flowI; common.tFlow.value = flowRT[flowI].texture; };

  /* ── 무대 바닥 · 유리 (리뉴얼) ── */
  const TILT = 0.2, CT = Math.cos(TILT), ST = Math.sin(TILT);   /* 바닥이 카메라 쪽으로 기운 각 = 객석에서 무대를 내려다보는 각 (약 11.5°) */
  const fGeo = new BufferGeometry();
  fGeo.setAttribute('position', new BufferAttribute(new Float32Array([-600, -800, 0, 600, -800, 0, 600, 66, 0, -600, 66, 0]), 3)); fGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const wordTex = { value: null }; let wordAsp = 8, grab = null;
  const floorMat = new ShaderMaterial({ vertexShader: FLOOR_VS, fragmentShader: FLOOR_FS, defines: { NR: [4, 6, 10][tier], NB: SQ[2], NP: SQ[3] }, transparent: true, premultipliedAlpha: true, depthWrite: false, side: DoubleSide,
    uniforms: { ...common, tWord: wordTex, tScene: { value: null }, uVP: { value: new Matrix4() }, uFO: { value: new Vector3() }, uFT: { value: new Vector2(CT, ST) }, uFN: { value: new Vector3(0, CT, ST) }, uSN: { value: new Vector3(0, 0, 1) }, uArc: { value: new Vector4() }, uLodK: { value: 0 },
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
  swarm.visible = mirror.visible = shadowSwarm.visible = halo.visible = veil.visible = shadowVeil.visible = true; renderer.compile(scene, camera); renderer.compile(shadowScene, lightCam);
  for (const m of [copyMat, ghostMat, postMat, flowMat]) { quad.material = m; renderer.compile(quadScene, camera); }
  renderer.compile(floorScene, camera); renderer.compile(glassScene, camera);
  /* 컴파일을 마쳐도 재질마다 처음 그리는 순간에 한 번 더 준비하는 기기가 있다 (맥에서 진로 화면에 처음 들어설 때 0.05초 멈췄다) → 로딩 화면에 가려져 있는 지금, 구석 1px 에 모두 한 번씩 그려 둔다 */
  swGeo.instanceCount = gGeo.instanceCount = 1;
  renderer.setRenderTarget(shadowRT); renderer.render(shadowScene, lightCam); flowStep(0, 0, true); renderer.setRenderTarget(null);
  renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1);
  for (const g of [lod, geo]) { cubes.geometry = g; renderer.render(scene, camera); }
  renderer.render(floorScene, camera); renderer.render(glassScene, camera);
  renderer.setScissorTest(false); swGeo.instanceCount = gGeo.instanceCount = 0;
  swarm.visible = mirror.visible = shadowSwarm.visible = halo.visible = veil.visible = shadowVeil.visible = false;
  let W = 1, H = 1, radius = 24, simUntil = 0, snapNext = true;

  /* 칸 목표 → 큐브 목표 (옛 좌표 → three 좌표) */
  const cellPos = new Float32Array(N * 3), cellDelay = new Float32Array(N);
  function writeTargets(dst, wOf){
    let r = 0;
    for (let i = 0; i < n; i++) {
      const k = cellOf[i], x = cellPos[k * 3] + local[i * 3], y = -cellPos[k * 3 + 1] + local[i * 3 + 1], z = -cellPos[k * 3 + 2] + local[i * 3 + 2];
      dst[i * 4] = x; dst[i * 4 + 1] = y; dst[i * 4 + 2] = z; dst[i * 4 + 3] = wOf(i, k);
      const d = x * x + y * y + z * z; if (d > r) r = d;
    }
    radius = Math.sqrt(r) + 2;
  }


  let lite = false;
  return {
    tier,
    /* 해상도를 1배까지 내려도 버거우면 마지막으로 그림자를 가볍게 (한 번만 — 셰이더를 다시 만든다) */
    isLite(){ return lite; },
    lite(){ if (lite) return; lite = true; for (const m of [cubeMat, swMat, mirMat]) { Object.assign(m.defines, { NB: 4, NP: 8 }); m.needsUpdate = true; } Object.assign(wallMat.defines, { NB: 4, NP: 6 }); wallMat.needsUpdate = true; },   /* 그림자 지도 크기는 그대로 — RenderTarget.setSize 가 깊이 텍스처 크기는 안 바꿔 그림자가 깨졌다(큐브가 검게) */
    grains: n, maxGlass: MAXG, glassBlur: MIP, veil: VEIL,
    warm(i){ cloth.run(1.3 + i / 240, 1 / 240, null); },                                       /* 천 계산을 미리 조금씩 돌려 둔다: 브라우저는 처음 만난 계산을 느리게 하다가 몇 번 돌고 나서야 빠르게 고친다 → 그 화면에 처음 들어서는 순간 멈칫하지 않게 */
    swarm: { max: SWN, pos: SWI[0].array, size: SWI[1].array, rot: SWI[2].array },   /* home.js 가 바로 채우는 상자 값 (SWARM_VS 의 iPos · iSize · iRot) */
    /* 바닥 글자: 흰 글자를 그린 캔버스 (home.js 가 글꼴이 준비되면 그려서 넘긴다) */
    setWord(cv){ if (wordTex.value) wordTex.value.dispose(); const t = new CanvasTexture(cv); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); wordTex.value = t; wordAsp = cv.width / cv.height; },
    resize(w, h, dpr){ W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cubeMat.uniforms.uPxR.value = dpr; },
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
    /* 매 프레임: st = g (cx·cy·s·yaw·pitch·mode·flat·wall) + 빛 방향, cellFx = 칸마다 [dx,dy,dz,glow] (옛 좌표), cellM = [사라짐, 반짝임], cellZ = 칸 높이 늘이기 (없으면 0)
       cellR = 칸마다 [기울기 x, 기울기 y, 땅, 스스로 빛남] · wire = 선 그림 → 땅 · media = 영상 · arc = 휜 벽 · slab = 픽셀 판의 뒤판 · pt = 빛나는 픽셀 · amb = 둘레 빛 (값의 뜻은 아래 render 첫머리와 home.js 의 WR · MD · ARC · SLAB · PT) · 리뉴얼: fade = 조형물 세기 (1 = 그대로) · key = 빛 알갱이 색 [r,g,b] (선형) · stage = { k 바닥 0~1, word 글자 0~1, wx·wy·ww 글자 자리(css px: 가운데 x · 앞쪽 끝 y · 앞쪽 끝 너비), squash, y 바닥까지 칸 수, refl } · glass = { n, rect, par, par2 } (GLASS_VS 주석) */
    render(st){
      const t = st.t, dt = Math.min(Math.max(st.dt, 0), 1 / 30);
      const F = st.F, D = st.D;
      camera.fov = 2 * Math.atan(H / 2 / F) * 180 / Math.PI; camera.aspect = W / H;
      camera.setViewOffset(W, H, -(st.cx - W / 2), -(st.cy - H / 2), W, H);
      camera.position.set(0, 0, D); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      model.makeRotationFromEuler(euler.set(st.pitch, -st.yaw, st.spin || 0, 'XYZ')); common.uMI.value.setFromMatrix4(model).transpose();
      common.uScale.value = st.s; common.uMode.value = st.mode; common.uFlat.value = st.flat; common.uTime.value = t;
      common.uFade.value = st.fade === undefined ? 1 : st.fade; if (st.key) cubeMat.uniforms.uKey.value.fromArray(st.key);
      const wr = st.wire, md = st.media;                                                       /* 선 그림 → 땅 [–, 경계 자리, 경계 폭, 기운 정도] · 영상 [흐른 시간, 로고가 켜진 높이, 칸 간격, 바닥 세기] */
      if (wr) uWire.value.fromArray(wr); if (md) common.uMed.value.fromArray(md);
      wallMat.uniforms.uWallZ.value = st.wall; if (st.slab) wallMat.uniforms.uSlab.value.fromArray(st.slab); else wallMat.uniforms.uSlab.value.set(0, 0, 0, 0);
      if (st.pt) { vp.set(st.pt[0], st.pt[1], st.pt[2]).applyMatrix4(model).multiplyScalar(st.s); common.uPt.value.set(vp.x, vp.y, vp.z, st.pt[3]); } else common.uPt.value.w = 0; halo.visible = !!st.pt;   /* 빛나는 픽셀 하나 (01 ③) */
      cubeMat.uniforms.uAmb.value = st.amb || 0.35;
      common.uPoolR.value = 45 * st.s + 2000 * (1 - st.mode) * (1 - st.mode);
      Lt.set(st.light[0], st.light[1], st.light[2]).normalize();
      common.uLI.value = 2.6; common.uLCol.value.copy(NEUTRAL);
      if (introS) { if (introS.last !== null) introS.clock += Math.min(Math.max(t - introS.last, 0), 1 / 15) * INTRO_RATE; introS.last = t; }   /* 입장 시계는 프레임마다 최대 1/15초씩 — 멈칫한 프레임이 있어도 장면을 크게 건너뛰지 않고, 초당 15장 이상이면 제 속도 */
      const cu = cubeMat.uniforms, it = introS ? introS.clock : -1;
      cu.uIT.value = depthMat.uniforms.uIT.value = it; cu.uPxU.value = D / (F * renderer.getPixelRatio()); cu.uCamZ.value = D / st.s; cu.uTanH.value = H / 2 / F; cu.uAsp.value = W / H;
      if (introS && it > INTRO_END + 0.5) introS = null;
      if (post && !(it < INTRO_END)) freePost();
      cu.uExt.value.x = st.ext !== undefined ? st.ext : -1e9;
      cu.uHead.value = st.head || 0; cu.uCamD.value = D; cu.uShK.value = it < 0 ? 1 : Math.min(1, Math.max(0, (it - INTRO_END) / 0.5));   /* 입장 뒤 그림자가 서서히 */
      L.lerp(Lt.set(st.light[0], st.light[1], st.light[2]).normalize(), st.snapLight ? 1 : 1 - Math.exp(-dt * 3)).normalize();
      /* 기준 밝기: 이 각도의 앞면이 빛을 받을 때 = 1 (로고 색 그대로) */
      const Lr = Lt.set(st.light[0], st.light[1], st.light[2]).normalize().clone(), fN = Lt.set(0, 0, 1).applyMatrix4(model), am = cubeMat.uniforms.uAmb.value;
      cubeMat.uniforms.uRef.value = 2.6 * Math.max(fN.dot(Lr), 0.25) + am * (0.6 + 0.4 * (fN.y * 0.5 + 0.5));   /* 쉬는 빛 기준 — 입장 중엔 어둑했다가 로고 색으로 */


      for (let k = 0; k < N; k++) {
        const fx = st.cellFx, cm = st.cellM, cr = st.cellR, o = k * 4, o2 = (N + k) * 4, o3 = (2 * N + k) * 4;
        cellData[o] = fx[o]; cellData[o + 1] = -fx[o + 1]; cellData[o + 2] = -fx[o + 2]; cellData[o + 3] = fx[o + 3];
        cellData[o2] = cm[k * 2]; cellData[o2 + 1] = cm[k * 2 + 1]; cellData[o2 + 2] = st.cellZ ? st.cellZ[k] : 0; cellData[o2 + 3] = cells[k].h;
        cellData[o3] = cr[o]; cellData[o3 + 1] = cr[o + 1]; cellData[o3 + 2] = cr[o + 2]; cellData[o3 + 3] = cr[o + 3];
      }
      tCell.needsUpdate = true;

      if (snapNext || t < simUntil) {
        simU.uTime.value = t; simU.uDt.value = dt; simU.uSnap.value = snapNext ? 1 : 0;
        gpu.compute(); snapNext = false;
      }
      posTex.value = gpu.getCurrentRenderTarget(posVar).texture; velTex.value = gpu.getCurrentRenderTarget(velVar).texture;

      const sw = st.swarm, swn = sw && !post ? Math.min(sw.n, SWN) : 0;
      swarm.visible = shadowSwarm.visible = swn > 0; swGeo.instanceCount = swn; mirror.visible = swn > 0 && sw.mirror > 0.002;
      if (swn) {
        for (const a of SWI) { a.clearUpdateRanges(); a.addUpdateRange(0, swn * 4); a.needsUpdate = true; }
        swU.uSwW.value = sw.world ? 1 : 0; swU.uSwB.value = sw.bevel === undefined ? 0.3 : sw.bevel; swU.uMir.value.set(sw.mirror || 0, (st.stage ? st.stage.y : 20) * st.s, CT, ST);
      }
      /* 천: 보이는 만큼 짜 두고(창 크기가 바뀌면 새로), 이야기의 시각까지 움직임을 이어 계산한다 */
      const cl = st.cloth, clOn = !!cl && !post && (cl.go || clothFit(cl.ext, cl.T < 0.1), cloth.run(cl.T, cl.dt, cl.cur, cl.ahead));
      veil.visible = clOn; shadowVeil.visible = clOn && cl.sh > 0;                             /* 다 덮이기 전에는 그림자를 만들지 않는다 (비치는 천 뒤의 종이가 그 그늘로 얼룩진다) */
      if (clOn) { clMat.depthWrite = cl.k > 0.99; clU.uK.value = cl.k; clU.uSh.value = cl.sh; clU.uGo.value = cl.go ? 1 - cl.sh : 0; clU.uBk.value = cl.T > VEIL.DROP && cl.T < VEIL.COVER + 1.7 ? 1 : 0; clU.uTone.value = cloth.tone(cl.T); clU.uHug.value = cloth.hug(cl.T); clU.tCl.value.needsUpdate = true; }
      wallMat.uniforms.uShA.value = st.shade || 0.3;
      /* 물감: 진로 화면에 들어서면 9초치를 미리 흘려 둔다 (한 장에 네 걸음씩 — 한꺼번에 하면 멈칫한다). 그래서 그 차례가 오면 이미 결이 접히고 섞인 모습이다. 보이는 동안만 이어서 흐른다 */
      const fl = st.flow; common.uFlow.value = fl && fl.show ? 1 : 0;
      if (fl) {
        if (!flowOn) { flowOn = true; flowWarm = 0; flowT0 = fl.t - 9; flowStep(flowT0, 0, true); }
        for (let i = fl.show ? 120 : 4; i > 0 && flowWarm < 120; i--) flowStep(flowT0 + ++flowWarm * 0.075, 0.075, false);
        if (fl.show && fl.dt > 0) flowStep(fl.t, Math.min(fl.dt, 1 / 20), false);
      } else flowOn = false;

      /* 그림자 카메라: 로고(세계 원점)를 감싸는 정사영 */
      const hw = (Math.max(radius, st.reach || 0) * st.s + 8) * 1.2, dist = hw * 2 + 40;
      Object.assign(lightCam, { left: -hw, right: hw, top: hw, bottom: -hw, near: dist - hw * 2, far: dist + hw * 2 }); lightCam.updateProjectionMatrix();
      lightCam.position.copy(L).multiplyScalar(dist); lightCam.lookAt(0, 0, 0); lightCam.updateMatrixWorld();
      common.uLVP.value.multiplyMatrices(lightCam.projectionMatrix, lightCam.matrixWorldInverse);
      common.uLRange.value = hw * 4; common.uShadowW.value = hw * 2; common.uSearch.value = st.search || 9;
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
        if (st.arc) fu.uArc.value.fromArray(st.arc); else fu.uArc.value.set(0, 0, 0, 0);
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
        const v = renderer.getDrawingBufferSize(dbs), gk = Math.min(1, Math.max(0, (simUntil - 0.8 - t) / 0.6)), trail = gk > 0 && it < 0 && !st.crisp;   /* 잔상: 큐브가 나는 동안만, 다 내려앉을 즈음 서서히 꺼진다 (crisp: 글자가 찍히는 장면은 잔상 없이 또렷하게) */
        renderer.autoClear = false; renderer.clear();
        if (trail) {
          const fresh = !ghost || ghost.image.width !== v.x || ghost.image.height !== v.y;
          ghost = fbTex(v, ghost);
          ghostMat.uniforms.uDamp.value = fresh ? 0 : Math.pow(0.4, dt * 60) * gk;            /* 아주 약하게: 한 프레임마다 60%씩 사라진다 */
          ghostMat.uniforms.tC.value = ghost; quad.material = ghostMat; renderer.render(quadScene, camera);
        } else if (ghost) { ghost.dispose(); ghost = null; }
        const fr = st.frames;
        if (fr && fr.n) {
          /* 여러 화면 (03 기획·연출): 같은 무대를 화면마다 다른 카메라로 찍는다. base 자리를 다 맞춘 화면이 있다 — 그 자리는 전체 화면 한 장이 맡는다 · lod 칸을 상자 하나로 (물감이 솟아 있지 않을 때). rect 화면 자리 css px · cam [가운데 x, y, 배율, 도는 각 yaw, pitch, 바라보는 곳 x, y, z(칸)] · bg [바탕 밝기, 무대(1 = 검은 바탕), 바탕의 불투명도 — 0 이면 페이지 바탕이 그대로 비친다] */
          if (fr.base) renderer.render(scene, camera);
          renderer.setScissorTest(true); if (fr.lod) cubes.geometry = lod;
          for (let j = 0; j < fr.n; j++) {
            const a = j * 4, c = j * 8, g0 = fr.bg[j * 3], ink = fr.bg[j * 3 + 1];
            renderer.setScissor(fr.rect[a], H - fr.rect[a + 1] - fr.rect[a + 3], fr.rect[a + 2], fr.rect[a + 3]);
            renderer.setClearColor(clr.setRGB(g0, g0, g0 - 0.008 * g0, SRGBColorSpace), fr.bg[j * 3 + 2]); renderer.clear();
            euler.set(-fr.cam[c + 4], fr.cam[c + 3], 0, 'YXZ'); camera.quaternion.setFromEuler(euler);
            vp.set(fr.cam[c + 5], fr.cam[c + 6], fr.cam[c + 7]).applyMatrix4(model).multiplyScalar(st.s); camera.position.set(0, 0, D).applyQuaternion(camera.quaternion).add(vp);
            camera.zoom = fr.cam[c + 2]; camera.setViewOffset(W, H, -(fr.cam[c] - W / 2), -(fr.cam[c + 1] - H / 2), W, H); camera.updateMatrixWorld();
            common.uMode.value = ink; common.uPoolR.value = 45 * st.s + 2000 * (1 - ink) * (1 - ink);
            renderer.render(scene, camera);
          }
          cubes.geometry = geo; renderer.setScissorTest(false); renderer.setClearColor(0x000000, 0); camera.zoom = 1; common.uMode.value = st.mode;
        } else renderer.render(scene, camera);
        if (trail) renderer.copyFramebufferToTexture(ghost);                                  /* 잔상에는 조형물만 (바닥·유리는 그 뒤에 그린다) */
        if (fk > 0.002) {
          if (!trail) { grab = fbTex(v, grab, MIP); renderer.copyFramebufferToTexture(grab); if (MIP) mipmap(grab); }
          floorMat.uniforms.tScene.value = trail ? ghost : grab; floorMat.uniforms.uLodK.value = MIP && !trail ? F / D * renderer.getPixelRatio() : 0; renderer.render(floorScene, camera);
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
      gpu.dispose(); shadowRT.dispose(); tA.dispose(); tB.dispose(); tCell.dispose(); common.tLand.value.dispose(); box.dispose(); geo.dispose();
      cubeMat.dispose(); clGeo.dispose(); clMat.dispose(); clDepth.dispose(); clU.tCl.value.dispose(); clU.tMark.value.dispose(); wallMat.dispose(); depthMat.dispose(); swGeo.dispose(); swMat.dispose(); mirMat.dispose(); swDepth.dispose(); flowMat.dispose(); flowRT.forEach(r => r.dispose()); wall.geometry.dispose(); freePost(); if (ghost) ghost.dispose(); if (grab) grab.dispose(); if (wordTex.value) wordTex.value.dispose();
      fGeo.dispose(); floorMat.dispose(); halo.geometry.dispose(); haloMat.dispose(); gGeo.dispose(); glassMat.dispose(); if (gmip) gmip.dispose(); ghostMat.dispose(); postMat.dispose(); copyMat.dispose(); quad.geometry.dispose(); renderer.dispose();
    }
  };
}
