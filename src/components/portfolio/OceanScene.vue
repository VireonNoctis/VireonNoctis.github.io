<script setup lang="ts">
import { onBeforeUnmount, onMounted } from "vue";

const FRAGMENT_SHADER = "\nuniform vec2 uRes;\nuniform float uTime;\nuniform vec3 uState;\nuniform vec2 uSun;\nuniform float uHorizon;\n\nfloat hash(vec2 p) {\n  p = fract(p * vec2(123.34, 456.21));\n  p += dot(p, p + 45.32);\n  return fract(p.x * p.y);\n}\n\nvec3 pick(vec3 dawn, vec3 day, vec3 dusk, vec3 night) {\n  float hour = uState.x;\n  return hour < 1.0 ? mix(dawn, day, hour)\n    : hour < 2.0 ? mix(day, dusk, hour - 1.0)\n    : mix(dusk, night, hour - 2.0);\n}\n\nfloat pick1(float dawn, float day, float dusk, float night) {\n  float hour = uState.x;\n  return hour < 1.0 ? mix(dawn, day, hour)\n    : hour < 2.0 ? mix(day, dusk, hour - 1.0)\n    : mix(dusk, night, hour - 2.0);\n}\n\nvec3 sunDir;\nvec3 zenith;\nvec3 horiz;\nvec3 sunCol;\n\nvec3 sky(vec3 direction) {\n  float y = max(direction.y, 0.0);\n  float sunDot = max(dot(direction, sunDir), 0.0);\n  float night = smoothstep(2.2, 3.0, uState.x);\n  vec3 colour = mix(horiz, zenith, 1.0 - exp(-y * 3.2));\n  colour += sunCol * (\n    smoothstep(0.99935, 0.99965, sunDot) * 2.2\n    + pow(sunDot, 420.0) * 0.55\n    + pow(sunDot, 40.0) * 0.2\n    + pow(sunDot, 6.0) * (0.14 + uState.z * 0.6)\n  );\n\n  vec2 stars = direction.xy / (direction.z - 0.0001) * 70.0;\n  vec2 cell = floor(stars);\n  colour += vec3(0.75, 0.84, 1.0)\n    * step(0.86, hash(cell))\n    * smoothstep(0.1, 0.0, length(fract(stars) - 0.5\n      - (vec2(hash(cell + 1.0), hash(cell + 2.0)) - 0.5) * 0.7))\n    * (0.4 + hash(cell + 3.0))\n    * night\n    * smoothstep(0.02, 0.3, y);\n\n  return colour;\n}\n\nvoid main() {\n  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;\n  vec3 ray = normalize(vec3(uv.x, uv.y - uHorizon, -1.4));\n\n  zenith = pick(\n    vec3(0.15, 0.25, 0.56),\n    vec3(0.09, 0.34, 0.8),\n    vec3(0.14, 0.1, 0.34),\n    vec3(0.008, 0.016, 0.06)\n  );\n  horiz = pick(\n    vec3(1.0, 0.72, 0.6),\n    vec3(0.7, 0.86, 0.98),\n    vec3(1.0, 0.46, 0.26),\n    vec3(0.05, 0.09, 0.2)\n  );\n  sunCol = pick(\n    vec3(1.0, 0.88, 0.74),\n    vec3(1.0, 0.98, 0.92),\n    vec3(1.0, 0.58, 0.28),\n    vec3(0.8, 0.87, 1.0)\n  ) * pick1(1.0, 1.1, 1.3, 0.5);\n  sunDir = normalize(vec3(uSun.x, pick1(0.075, 0.5, 0.05, 0.3), -1.0));\n\n  vec3 colour;\n  if (ray.y > 0.0) {\n    colour = sky(ray);\n  } else {\n    float distanceToWater = 1.1 / -ray.y;\n    vec2 position = ray.xz * distanceToWater * 0.9;\n    vec2 gradient = vec2(0.0);\n    vec2 direction = normalize(vec2(0.8, 0.6));\n    float amplitude = 1.0;\n    float frequency = 1.0;\n    float height = 0.0;\n\n    for (int index = 0; index < 7; index++) {\n      float phase = dot(position, direction) * frequency\n        + uTime * sqrt(frequency) * 1.15\n        + float(index) * 1.7;\n      float wave = exp(sin(phase) - 1.0);\n      float fade = 1.0 / (1.0 + distanceToWater * frequency * 0.014);\n      height += amplitude * wave * fade;\n      gradient += amplitude * wave * cos(phase) * frequency * direction * fade;\n      position += direction * wave * amplitude * 0.12;\n      amplitude *= 0.62;\n      frequency *= 1.72;\n      direction = mat2(0.8, -0.6, 0.6, 0.8) * direction;\n    }\n\n    vec3 normal = normalize(vec3(\n      -gradient.x,\n      1.0 / (0.22 + 1.5 * uState.y),\n      -gradient.y\n    ));\n    vec3 reflected = reflect(ray, normal);\n    reflected.y = abs(reflected.y);\n    float fresnel = 0.03 + 0.97 * pow(\n      1.0 - max(dot(normal, -ray), 0.0),\n      5.0\n    );\n    vec3 deep = pick(\n      vec3(0.03, 0.12, 0.22),\n      vec3(0.015, 0.17, 0.3),\n      vec3(0.045, 0.05, 0.15),\n      vec3(0.006, 0.016, 0.045)\n    );\n    colour = mix(deep * (0.7 + 0.45 * height * uState.y), sky(reflected), fresnel);\n    colour = mix(colour, horiz * 0.92, 1.0 - exp(-distanceToWater * 0.0075));\n  }\n\n  colour *= 1.0 - 0.22 * dot(uv, uv);\n  gl_FragColor = vec4(\n    colour + (hash(gl_FragCoord.xy + uTime) - 0.5) * 0.02,\n    1.0\n  );\n}\n";
type Uniforms = {
  resolution: WebGLUniformLocation | null;
  time: WebGLUniformLocation | null;
  state: WebGLUniformLocation | null;
  sun: WebGLUniformLocation | null;
  horizon: WebGLUniformLocation | null;
};

const HOURS = { dawn: 0, day: 1, dusk: 2, night: 3 } as const;
type LightMode = keyof typeof HOURS;

let stage: HTMLElement | null = null;
let header: HTMLElement | null = null;
let themeDock: HTMLElement | null = null;
let oceanCopy: HTMLDivElement | null = null;
let canvas: HTMLCanvasElement | null = null;
let oceanFallback: HTMLDivElement | null = null;
let gl: WebGLRenderingContext | null = null;
let program: WebGLProgram | null = null;
let buffer: WebGLBuffer | null = null;
let uniforms: Uniforms | null = null;
let mutationObserver: MutationObserver | null = null;
let intersectionObserver: IntersectionObserver | null = null;
let frameRequest = 0;
let lastFrame = 0;
let elapsed = 0;
let visible = true;
let reducedMotion = false;
const listeners: Array<{ target: HTMLElement; type: string; listener: EventListener }> = [];
let resizeListener: (() => void) | null = null;
let visibilityListener: (() => void) | null = null;
let pointerListener: ((event: PointerEvent) => void) | null = null;
let themeMode = false;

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
      throw new Error(context.getProgramInfoLog(nextProgram) || "Unable to link shader");
    }

    const nextBuffer = context.createBuffer();
    if (!nextBuffer) throw new Error("Unable to create WebGL buffer");
    context.useProgram(nextProgram);
    context.bindBuffer(context.ARRAY_BUFFER, nextBuffer);
    context.bufferData(
      context.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      context.STATIC_DRAW
    );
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
  gl.uniform3f(uniforms.state, state.hour, 0.6 / 2.5, 0);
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
  try { localStorage.setItem("vireon-ocean-light", mode); } catch { /* Session-only preset. */ }
  wake();
}

function moveThemeSwitcher() {
  const slot = document.querySelector<HTMLElement>(".theme-switcher-slot");
  const target = themeMode ? themeDock : header;
  if (slot && target && slot.parentElement !== target) target.append(slot);
}

function mountOceanCopy(root: HTMLElement) {
  const copy = document.createElement("div");
  copy.className = "ocean-copy";
  copy.setAttribute("aria-label", "Vireon portfolio introduction");

  const eyebrow = document.createElement("span");
  eyebrow.className = "ocean-copy-eyebrow";
  eyebrow.textContent = "VIREON";

  const heading = document.createElement("h1");
  heading.textContent = "What I build.";

  const description = document.createElement("p");
  description.textContent = "Software, developer tools and connected experiences — from interface to infrastructure.";

  copy.append(eyebrow, heading, description);
  root.append(copy);
  oceanCopy = copy;
}

function mountOceanControls(root: HTMLElement): HTMLElement | null {
  const legacyControls = root.querySelector<HTMLElement>(".liquid-controls");
  if (!legacyControls) return null;
  const timeControl = legacyControls.querySelector<HTMLFieldSetElement>(".liquid-time");
  legacyControls.remove();
  if (!timeControl) return null;
  const docks = document.createElement("div");
  docks.className = "docks ocean-docks";
  docks.setAttribute("aria-label", "Ocean scene controls");
  const dock = document.createElement("div");
  dock.className = "dock glass ocean-time-dock";
  const label = document.createElement("span");
  label.className = "ocean-light-label";
  label.id = "ocean-light-label";
  label.textContent = "Light";
  timeControl.className = "seg ocean-time";
  timeControl.setAttribute("aria-label", "Time of day");
  timeControl.setAttribute("aria-labelledby", label.id);
  dock.append(label, timeControl);
  docks.append(dock);
  root.append(docks);
  themeDock = docks;
  moveThemeSwitcher();
  return docks;
}

function setupControls(root: HTMLElement) {
  const modeInputs = [...root.querySelectorAll<HTMLInputElement>('.ocean-time input[name="liquid-light"]')];
  const now = new Date().getHours();
  let savedMode: string | null = null;
  try { savedMode = localStorage.getItem("vireon-ocean-light"); } catch { /* Use local time. */ }
  const initialMode: LightMode =
    savedMode && Object.prototype.hasOwnProperty.call(HOURS, savedMode)
      ? savedMode as LightMode
      : now < 5 ? "night" : now < 9 ? "dawn" : now < 17 ? "day" : now < 21 ? "dusk" : "night";
  modeInputs.forEach((input) => {
    input.checked = input.value === initialMode;
    const listener: EventListener = () => {
      if (input.checked && Object.prototype.hasOwnProperty.call(HOURS, input.value)) {
        setLightMode(input.value as LightMode);
      }
    };
    input.addEventListener("change", listener);
    listeners.push({ target: input, type: "change", listener });
  });
  setLightMode(initialMode);
}

function syncTheme() {
  themeMode = document.documentElement.dataset.theme === "ocean";
  moveThemeSwitcher();
  if (themeMode) wake();
  else sleep();
}

function attach(stageElement: HTMLElement) {
  if (stage === stageElement || canvas) return;
  stage = stageElement;
  header = stageElement.parentElement?.querySelector<HTMLElement>(".bar") ?? null;
  mountOceanCopy(stageElement);
  const fallback = document.createElement("div");
  fallback.className = "ocean-fallback";
  fallback.setAttribute("aria-hidden", "true");
  const sun = document.createElement("span");
  sun.className = "ocean-fallback__sun";
  const water = document.createElement("span");
  water.className = "ocean-fallback__water";
  fallback.append(sun, water);
  stage.prepend(fallback);
  oceanFallback = fallback;
  const target = document.createElement("canvas");
  target.className = "ocean-water";
  target.setAttribute("aria-hidden", "true");
  target.setAttribute("role", "presentation");
  stage.prepend(target);
  canvas = target;

  if (!createRenderer(target)) target.classList.add("is-fallback");
  const controls = mountOceanControls(stage);
  if (controls) setupControls(controls);

  pointerListener = (event: PointerEvent) => {
    state.targetSunX = 0.32 + (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 0.16;
  };
  stage.addEventListener("pointermove", pointerListener, { passive: true });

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
    const stageElement = document.querySelector<HTMLElement>(".source-html-hero .stage");
    if (stageElement && !canvas) attach(stageElement);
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
  if (stage && pointerListener) stage.removeEventListener("pointermove", pointerListener);
  if (gl && buffer) gl.deleteBuffer(buffer);
  if (gl && program) gl.deleteProgram(program);
  themeMode = false;
  moveThemeSwitcher();
  canvas?.remove();
  oceanFallback?.remove();
  oceanFallback = null;
  oceanCopy?.remove();
  oceanCopy = null;
  themeDock = null;
  header = null;
  listeners.length = 0;
  stage = null;
  canvas = null;
  gl = null;
  program = null;
  buffer = null;
  uniforms = null;
});
</script>

<template>
  <span class="ocean-scene-host" aria-hidden="true"></span>
</template>
