<script setup lang="ts">
import { onBeforeUnmount, onMounted } from "vue";

const FRAGMENT_SHADER = "\nuniform vec2 uRes;\nuniform float uTime;\nuniform vec3 uState;\nuniform vec2 uSun;\nuniform float uHorizon;\n\nfloat hash(vec2 p) {\n  p = fract(p * vec2(123.34, 456.21));\n  p += dot(p, p + 45.32);\n  return fract(p.x * p.y);\n}\n\nvec3 pick(vec3 dawn, vec3 day, vec3 dusk, vec3 night) {\n  float hour = uState.x;\n  return hour < 1.0 ? mix(dawn, day, hour)\n    : hour < 2.0 ? mix(day, dusk, hour - 1.0)\n    : mix(dusk, night, hour - 2.0);\n}\n\nfloat pick1(float dawn, float day, float dusk, float night) {\n  float hour = uState.x;\n  return hour < 1.0 ? mix(dawn, day, hour)\n    : hour < 2.0 ? mix(day, dusk, hour - 1.0)\n    : mix(dusk, night, hour - 2.0);\n}\n\nvec3 sunDir;\nvec3 zenith;\nvec3 horiz;\nvec3 sunCol;\n\nvec3 sky(vec3 direction) {\n  float y = max(direction.y, 0.0);\n  float sunDot = max(dot(direction, sunDir), 0.0);\n  float night = smoothstep(2.2, 3.0, uState.x);\n  vec3 colour = mix(horiz, zenith, 1.0 - exp(-y * 3.2));\n  colour += sunCol * (\n    smoothstep(0.99935, 0.99965, sunDot) * 2.2\n    + pow(sunDot, 420.0) * 0.55\n    + pow(sunDot, 40.0) * 0.2\n    + pow(sunDot, 6.0) * (0.14 + uState.z * 0.6)\n  );\n\n  vec2 stars = direction.xy / (direction.z - 0.0001) * 70.0;\n  vec2 cell = floor(stars);\n  colour += vec3(0.65, 0.9, 0.83)\n    * step(0.86, hash(cell))\n    * smoothstep(0.1, 0.0, length(fract(stars) - 0.5\n      - (vec2(hash(cell + 1.0), hash(cell + 2.0)) - 0.5) * 0.7))\n    * (0.4 + hash(cell + 3.0))\n    * night\n    * smoothstep(0.02, 0.3, y);\n\n  return colour;\n}\n\nvoid main() {\n  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;\n  vec3 ray = normalize(vec3(uv.x, uv.y - uHorizon, -1.4));\n\n  zenith = pick(\n    vec3(0.114, 0.353, 0.392),\n    vec3(0.157, 0.439, 0.478),\n    vec3(0.082, 0.275, 0.314),\n    vec3(0.027, 0.098, 0.137)\n  );\n  horiz = pick(\n    vec3(0.353, 0.682, 0.624),\n    vec3(0.647, 0.902, 0.827),\n    vec3(0.263, 0.557, 0.537),\n    vec3(0.086, 0.298, 0.337)\n  );\n  sunCol = pick(\n    vec3(0.647, 0.902, 0.827),\n    vec3(0.78, 0.96, 0.9),\n    vec3(0.52, 0.82, 0.74),\n    vec3(0.3, 0.55, 0.55)\n  ) * pick1(1.0, 1.1, 1.3, 0.5);\n  sunDir = normalize(vec3(uSun.x, pick1(0.075, 0.5, 0.05, 0.3), -1.0));\n\n  vec3 colour;\n  if (ray.y > 0.0) {\n    colour = sky(ray);\n  } else {\n    float distanceToWater = 1.1 / -ray.y;\n    vec2 position = ray.xz * distanceToWater * 0.9;\n    vec2 gradient = vec2(0.0);\n    vec2 direction = normalize(vec2(0.8, 0.6));\n    float amplitude = 1.0;\n    float frequency = 1.0;\n    float height = 0.0;\n\n    for (int index = 0; index < 7; index++) {\n      float phase = dot(position, direction) * frequency\n        + uTime * sqrt(frequency) * 1.15\n        + float(index) * 1.7;\n      float wave = exp(sin(phase) - 1.0);\n      float fade = 1.0 / (1.0 + distanceToWater * frequency * 0.014);\n      height += amplitude * wave * fade;\n      gradient += amplitude * wave * cos(phase) * frequency * direction * fade;\n      position += direction * wave * amplitude * 0.12;\n      amplitude *= 0.62;\n      frequency *= 1.72;\n      direction = mat2(0.8, -0.6, 0.6, 0.8) * direction;\n    }\n\n    vec3 normal = normalize(vec3(\n      -gradient.x,\n      1.0 / (0.22 + 1.5 * uState.y),\n      -gradient.y\n    ));\n    vec3 reflected = reflect(ray, normal);\n    reflected.y = abs(reflected.y);\n    float fresnel = 0.03 + 0.97 * pow(\n      1.0 - max(dot(normal, -ray), 0.0),\n      5.0\n    );\n    vec3 deep = pick(\n      vec3(0.047, 0.204, 0.251),\n      vec3(0.055, 0.243, 0.282),\n      vec3(0.039, 0.169, 0.208),\n      vec3(0.016, 0.055, 0.082)\n    );\n    colour = mix(deep * (0.7 + 0.45 * height * uState.y), sky(reflected), fresnel);\n    colour = mix(colour, horiz * 0.92, 1.0 - exp(-distanceToWater * 0.0075));\n  }\n\n  colour *= 1.0 - 0.22 * dot(uv, uv);\n  gl_FragColor = vec4(\n    colour + (hash(gl_FragCoord.xy + uTime) - 0.5) * 0.02,\n    1.0\n  );\n}\n";

type Uniforms = {
  resolution: WebGLUniformLocation | null;
  time: WebGLUniformLocation | null;
  state: WebGLUniformLocation | null;
  sun: WebGLUniformLocation | null;
  horizon: WebGLUniformLocation | null;
};

const HOURS = { dawn: 0, day: 1, dusk: 2, night: 3 } as const;
type LightMode = keyof typeof HOURS;
const MODE_BY_INDEX: LightMode[] = ["dawn", "day", "dusk", "night"];

let page: HTMLElement | null = null;
let canvas: HTMLCanvasElement | null = null;
let fallback: HTMLDivElement | null = null;
let gl: WebGLRenderingContext | null = null;
let program: WebGLProgram | null = null;
let buffer: WebGLBuffer | null = null;
let uniforms: Uniforms | null = null;
let mutationObserver: MutationObserver | null = null;
let intersectionObserver: IntersectionObserver | null = null;
let frameRequest = 0;
let lastFrame = 0;
let elapsed = 0;
let visible = false;
let reducedMotion = false;
let themeMode = false;
let resizeListener: (() => void) | null = null;
let visibilityListener: (() => void) | null = null;
let pointerListener: ((event: PointerEvent) => void) | null = null;
const listeners: Array<{ target: HTMLElement; type: string; listener: EventListener }> = [];

const state = {
  hour: 1,
  targetHour: 1,
  sunX: 0.32,
  targetSunX: 0.32
};

function compileShader(context: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = context.createShader(type);
  if (!shader) throw new Error("Unable to create WebGL shader");
  context.shaderSource(shader, source);
  context.compileShader(shader);
  if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
    const message = context.getShaderInfoLog(shader) || "Shader compilation failed";
    context.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

function createRenderer(target: HTMLCanvasElement): boolean {
  const context = target.getContext("webgl", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance"
  });
  if (!context) return false;

  let vertex: WebGLShader | null = null;
  let fragment: WebGLShader | null = null;
  try {
    vertex = compileShader(context, context.VERTEX_SHADER,
      "attribute vec2 position; void main(){ gl_Position=vec4(position,0.0,1.0); }");
    fragment = compileShader(context, context.FRAGMENT_SHADER,
      "precision highp float; uniform vec2 uRes; uniform float uTime; uniform vec3 uState; uniform vec2 uSun; uniform float uHorizon;" + FRAGMENT_SHADER);
    const nextProgram = context.createProgram();
    if (!nextProgram) throw new Error("Unable to create WebGL program");
    context.attachShader(nextProgram, vertex);
    context.attachShader(nextProgram, fragment);
    context.bindAttribLocation(nextProgram, 0, "position");
    context.linkProgram(nextProgram);
    if (!context.getProgramParameter(nextProgram, context.LINK_STATUS)) {
      throw new Error(context.getProgramInfoLog(nextProgram) || "Unable to link sea shader");
    }
    const nextBuffer = context.createBuffer();
    if (!nextBuffer) throw new Error("Unable to create WebGL buffer");
    context.useProgram(nextProgram);
    context.bindBuffer(context.ARRAY_BUFFER, nextBuffer);
    context.bufferData(context.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), context.STATIC_DRAW);
    context.enableVertexAttribArray(0);
    context.vertexAttribPointer(0, 2, context.FLOAT, false, 0, 0);
    context.disable(context.DEPTH_TEST);

    gl = context;
    program = nextProgram;
    buffer = nextBuffer;
    uniforms = {
      resolution: context.getUniformLocation(nextProgram, "uRes"),
      time: context.getUniformLocation(nextProgram, "uTime"),
      state: context.getUniformLocation(nextProgram, "uState"),
      sun: context.getUniformLocation(nextProgram, "uSun"),
      horizon: context.getUniformLocation(nextProgram, "uHorizon")
    };
    return true;
  } catch {
    return false;
  } finally {
    if (vertex) context.deleteShader(vertex);
    if (fragment) context.deleteShader(fragment);
  }
}

function resizeCanvas() {
  if (!canvas || !gl) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  const width = Math.max(2, Math.round(canvas.clientWidth * ratio));
  const height = Math.max(2, Math.round(canvas.clientHeight * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
  }
}

function draw(now: number) {
  if (!gl || !uniforms || !canvas) return;
  const delta = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  elapsed += delta;
  state.hour += (state.targetHour - state.hour) * Math.min(1, delta * 1.6);
  state.sunX += (state.targetSunX - state.sunX) * Math.min(1, delta * 2);
  if (reducedMotion) {
    state.hour = state.targetHour;
    state.sunX = state.targetSunX;
  }

  resizeCanvas();
  if (canvas.width < 2 || canvas.height < 2) return;
  const wide = canvas.width > canvas.height * 1.1;
  gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
  gl.uniform1f(uniforms.time, elapsed);
  // 2.5 m is the reference control's maximum; 1.0 is its full shader amount.
  gl.uniform3f(uniforms.state, state.hour, 1, 0);
  gl.uniform2f(uniforms.sun, state.sunX, 0);
  gl.uniform1f(uniforms.horizon, wide ? -0.13 : -0.2);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function wake() {
  if (!gl || !canvas || frameRequest || !themeMode || !visible || document.hidden) return;
  lastFrame = performance.now();
  if (reducedMotion) {
    draw(lastFrame);
    return;
  }
  frameRequest = requestAnimationFrame(animate);
}

function animate(now: number) {
  frameRequest = 0;
  if (!gl || !themeMode || !visible || document.hidden) return;
  draw(now);
  frameRequest = requestAnimationFrame(animate);
}

function sleep() {
  if (frameRequest) cancelAnimationFrame(frameRequest);
  frameRequest = 0;
}

function setLightMode(mode: LightMode) {
  state.targetHour = HOURS[mode];
  document.documentElement.dataset.oceanLight = mode;
  try {
    localStorage.setItem("vireon-ocean-light", mode);
  } catch {
    // The chosen light mode remains active for this session.
  }
  wake();
}

function setupControls(root: HTMLElement) {
  const inputs = [...root.querySelectorAll<HTMLInputElement>('.ocean-time input[name="hour"]')];
  let savedMode: string | null = null;
  try {
    savedMode = localStorage.getItem("vireon-ocean-light");
  } catch {
    // Use local time when storage is unavailable.
  }
  const hour = new Date().getHours();
  const initialMode: LightMode =
    savedMode && Object.prototype.hasOwnProperty.call(HOURS, savedMode)
      ? savedMode as LightMode
      : hour < 5 ? "night" : hour < 9 ? "dawn" : hour < 17 ? "day" : hour < 21 ? "dusk" : "night";

  inputs.forEach((input) => {
    const index = Number(input.value);
    input.checked = Number.isInteger(index) && MODE_BY_INDEX[index] === initialMode;
    const listener: EventListener = () => {
      const mode = MODE_BY_INDEX[Number(input.value)];
      if (input.checked && mode) setLightMode(mode);
    };
    input.addEventListener("change", listener);
    listeners.push({ target: input, type: "change", listener });
  });
  setLightMode(initialMode);
}

function syncTheme() {
  themeMode = document.documentElement.dataset.theme === "ocean";
  if (themeMode) wake();
  else sleep();
}

function attach(root: HTMLElement) {
  if (page === root || canvas) return;
  page = root;

  const fallbackLayer = document.createElement("div");
  fallbackLayer.className = "ocean-fallback";
  fallbackLayer.setAttribute("aria-hidden", "true");
  const sun = document.createElement("span");
  sun.className = "ocean-fallback__sun";
  const water = document.createElement("span");
  water.className = "ocean-fallback__water";
  fallbackLayer.append(sun, water);
  root.prepend(fallbackLayer);
  fallback = fallbackLayer;

  const target = document.createElement("canvas");
  target.className = "ocean-water";
  target.setAttribute("aria-hidden", "true");
  target.setAttribute("role", "presentation");
  root.prepend(target);
  canvas = target;

  if (!createRenderer(target)) {
    target.classList.add("is-fallback");
    root.classList.add("has-ocean-fallback");
  }
  setupControls(root);

  pointerListener = (event: PointerEvent) => {
    state.targetSunX = 0.32 + (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 0.16;
  };
  root.addEventListener("pointermove", pointerListener, { passive: true });

  intersectionObserver = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    if (visible) wake();
    else sleep();
  });
  intersectionObserver.observe(target);
  syncTheme();
}

onMounted(() => {
  reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  resizeListener = () => {
    resizeCanvas();
    wake();
  };
  visibilityListener = () => {
    if (document.hidden) sleep();
    else wake();
  };
  window.addEventListener("resize", resizeListener, { passive: true });
  document.addEventListener("visibilitychange", visibilityListener);

  const connect = () => {
    const root = document.querySelector<HTMLElement>(".ocean-theme-page");
    if (root && !canvas) attach(root);
  };
  mutationObserver = new MutationObserver(() => {
    connect();
    syncTheme();
  });
  mutationObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
    childList: true,
    subtree: true
  });
  connect();
});

onBeforeUnmount(() => {
  sleep();
  mutationObserver?.disconnect();
  intersectionObserver?.disconnect();
  if (resizeListener) window.removeEventListener("resize", resizeListener);
  if (visibilityListener) document.removeEventListener("visibilitychange", visibilityListener);
  for (const { target, type, listener } of listeners) {
    target.removeEventListener(type, listener);
  }
  if (page && pointerListener) page.removeEventListener("pointermove", pointerListener);
  if (gl && buffer) gl.deleteBuffer(buffer);
  if (gl && program) gl.deleteProgram(program);
  canvas?.remove();
  fallback?.remove();
  page?.classList.remove("has-ocean-fallback");
  listeners.length = 0;
  page = null;
  canvas = null;
  fallback = null;
  gl = null;
  program = null;
  buffer = null;
  uniforms = null;
  themeMode = false;
});
</script>

<template>
  <span class="ocean-scene-host" aria-hidden="true"></span>
</template>
