/** Cloth coordinates: u counts warp threads from the left, v counts weft rows from the top. */

const PLACEMENT = /* glsl */ `
uniform vec2 uView;
uniform vec4 uRect;
uniform vec2 uGrid;
uniform float uDrape;
uniform float uTime;
// Center height, width, height and fold depth of the hanging cloth, in pixels.
uniform vec4 uHang;
uniform vec3 uGap;

const float DEPTH = 1500.0;

// Moves a thread aside. The rest of the cloth on that side is pressed together, most near the opening.
float part(float u) {
  float cell = uRect.z / uGrid.x;
  float x = uRect.x + u * cell;
  if (uGap.y < 0.5) return x;
  bool left = u <= uGap.x + 0.5;
  float seam = uRect.x + (uGap.x + 0.5) * cell;
  float edge = left ? uRect.x : uRect.x + uRect.z;
  float lip = uGap.z + (left ? -0.5 : 0.5) * uGap.y;
  float t = clamp((x - seam) / (edge - seam + (left ? -0.001 : 0.001)), 0.0, 1.0);
  float eased = mix(t, t * t, 0.45 * smoothstep(0.0, 200.0, uGap.y));
  float side = left ? min(edge, lip - 10.0) : max(edge, lip + 10.0);
  return mix(lip, side, eased);
}

vec3 place(vec2 uv) {
  vec2 size = uRect.zw;
  vec2 p = vec2(uv.x / uGrid.x, uv.y / uGrid.y);
  vec2 flatPos = vec2(part(uv.x), uRect.y + p.y * size.y);
  float crowd = exp(-abs(uv.x - uGap.x) * size.x / uGrid.x / max(uGap.y, 1.0));
  float bunch = uGap.y > 1.0 ? crowd * sin(uv.x * 0.55) * 9.0 * smoothstep(0.0, 160.0, uGap.y) : 0.0;

  float t = uTime;
  vec2 q = (p - 0.5) * uHang.yz;
  float hang = 0.45 + 0.55 * p.y;
  float x = q.x / 1000.0;
  float y = q.y / 1000.0;
  float fold = sin(x * 9.0 + y * 1.8 + t * 0.32 + 1.3 * sin(y * 2.6 + x * 1.4 + t * 0.2)) * 0.62
             + sin(x * 16.7 - y * 3.1 + 1.7 - t * 0.25) * 0.20
             + sin(x * 3.1 + y * 3.4 + 0.6 + t * 0.16) * 0.70;
  float z = fold * uHang.w * hang;
  q.x += cos(x * 9.0 + y * 1.8 + t * 0.32) * uHang.w * 0.42 * hang;
  q.y += sin(x * 3.6 + 0.9) * uHang.z * 0.075 + fold * uHang.z * 0.035 * hang;
  float turn = -0.06;
  vec2 hung = vec2(uView.x * 0.5, uHang.x) + mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q;
  return mix(vec3(flatPos, bunch), vec3(hung, z), uDrape);
}

vec4 project(vec3 p) {
  float w = 1.0 - p.z / DEPTH;
  vec2 c = (p.xy - uView * 0.5) / (uView * 0.5);
  return vec4(c.x, -c.y, -p.z / 4000.0 * w, w);
}
`

export const CLOTH_VERTEX = /* glsl */ `#version 300 es
precision highp float;
in vec2 aCorner;
in vec3 aThread;
${PLACEMENT}
uniform float uSegments;
out vec2 vCloth;
out vec3 vNormal;
out float vFringe;
void main() {
  float fringe = 0.55 + 0.75 * aThread.y;
  float along = aCorner.y / uSegments * (uGrid.y + 2.0 * fringe) - fringe;
  vec2 uv = vec2(aThread.x + aCorner.x, along);
  vec3 p = place(uv);
  vec3 du = place(uv + vec2(0.6, 0.0)) - p;
  vec3 dv = place(uv + vec2(0.0, 0.3)) - p;
  float over = max(-along, along - uGrid.y);
  if (over > 0.0) p.x += sin(aThread.y * 40.0 + over * 3.0) * over * 3.5;
  vNormal = normalize(cross(du, dv));
  vCloth = uv;
  vFringe = over;
  gl_Position = project(p);
  if (uGap.y > 1.0 && abs(aThread.x - floor(uGap.x + 0.5)) < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`

export const CLOTH_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vCloth;
in vec3 vNormal;
in float vFringe;
uniform vec2 uGrid;
uniform float uLevel;
uniform float uRows;
uniform float uPicks;
uniform float uWoven;
uniform float uFocusRow;
uniform float uDrape;
uniform sampler2D uAnswers;
uniform vec3 uColors[12];
out vec4 color;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

int answer(int thread, int row, int level) {
  return int(texelFetch(uAnswers, ivec2(thread, 1 + row + level * int(uRows)), 0).r * 255.0 + 0.5);
}

void main() {
  int thread = int(clamp(floor(vCloth.x), 0.0, uGrid.x - 1.0));
  int truth = int(texelFetch(uAnswers, ivec2(thread, 0), 0).r * 255.0 + 0.5);
  float row = clamp(floor(vCloth.y), 0.0, uRows - 1.0);
  float across = fract(vCloth.x) - 0.5;
  float fine = 1.0 - smoothstep(0.32, 0.75, fwidth(vCloth.x));
  float fringe = step(0.0, vFringe);

  float reach = uWoven * (uRows + 1.2) - row * 1.0;
  float shuttle = step((float(thread) + 0.5) / uGrid.x, reach);
  if (fringe < 0.5 && shuttle < 0.5) fringe = 1.0;

  float levelFloor = floor(uLevel);
  float turnover = step(hash(vec2(float(thread), row) + 3.7), fract(uLevel));
  int called = answer(thread, int(row), int(levelFloor + turnover));
  bool right = called == truth;

  float pickPosition = fract(vCloth.y) * uPicks;
  float pick = floor(pickPosition) + row * uPicks;
  float along = fract(pickPosition) - 0.5;
  float phase = right ? mod(float(thread) + pick, 4.0) : mod(float(thread) * 2.0 + pick * 3.0, 5.0);
  bool warpUp = right ? phase < 2.0 : phase < 0.5;
  if (fringe > 0.5) warpUp = true;

  vec3 warpColor = uColors[truth];
  vec3 weftColor = uColors[called];
  float warpShare = right ? 0.5 : 0.16;
  vec3 base = mix(mix(weftColor, warpColor, warpShare), warpUp ? warpColor : weftColor, fine);
  if (fringe > 0.5) base = warpColor;

  float bend = warpUp ? across : along;
  float round = sqrt(max(0.0, 1.0 - 3.4 * bend * bend));
  vec3 normal = normalize(vNormal);
  if (normal.z < 0.0) normal = -normal;
  vec3 bumped = normalize(normal + fine * (warpUp ? vec3(across * 1.5, 0.0, 0.0) : vec3(0.0, along * 1.5, 0.0)));

  vec3 light = normalize(vec3(-0.55, -0.62, 0.72));
  float lit = max(dot(bumped, light), 0.0);
  float wrap = max((dot(normal, light) + 0.35) / 1.35, 0.0);
  float sheen = pow(max(0.0, 1.0 - abs(normal.z)), 2.5);
  float slack = 0.94 + 0.12 * hash(vec2(warpUp ? float(thread) : pick, warpUp ? 1.0 : 2.0));
  float shade = mix(1.0, 0.28 + 0.95 * mix(wrap, lit, 0.55), mix(0.55, 1.0, uDrape));
  shade *= mix(1.0, 0.62 + 0.42 * round, fine) * slack;
  float raised = right ? 1.0 : 1.10;
  vec3 result = base * shade * raised + base * sheen * 0.22;

  if (uFocusRow >= 0.0 && abs(row - uFocusRow) > 0.1) result *= 0.30;

  float alpha = 1.0;
  if (fringe > 0.5) {
    float width = mix(0.5, 0.33, fine);
    alpha = 1.0 - smoothstep(width - 0.10, width, abs(across));
    result *= 0.9;
  }
  if (alpha < 0.02) discard;
  color = vec4(result * alpha, alpha);
}`

export const TRACE_VERTEX = /* glsl */ `#version 300 es
precision highp float;
in float aVertex;
uniform sampler2D uWave;
uniform vec4 uTrace;
uniform vec2 uView;
uniform float uSamples;
uniform float uSwing;
uniform float uWidth;
out float vSide;
float at(float i) {
  return texelFetch(uWave, ivec2(int(clamp(i, 0.0, uSamples - 1.0)), 0), 0).r;
}
vec2 point(float i) {
  return vec2(uTrace.x + at(i) * uTrace.w * uSwing, uTrace.y + i / (uSamples - 1.0) * uTrace.z);
}
void main() {
  float i = floor(aVertex / 2.0);
  vSide = mod(aVertex, 2.0) * 2.0 - 1.0;
  vec2 before = point(i - 1.0);
  vec2 here = point(i);
  vec2 after = point(i + 1.0);
  vec2 along = normalize(after - before + vec2(0.0, 1e-4));
  vec2 p = here + vec2(-along.y, along.x) * vSide * uWidth;
  vec2 c = p / uView * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, -0.9, 1.0);
}`

export const TRACE_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in float vSide;
uniform vec3 uColor;
out vec4 color;
void main() {
  float edge = 1.0 - smoothstep(0.55, 1.0, abs(vSide));
  color = vec4(uColor * (0.75 + 0.35 * (1.0 - vSide * vSide)) * edge, edge);
}`
