<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";

const root = ref<HTMLElement | null>(null);
const canvas = ref<HTMLCanvasElement | null>(null);
const webglEnabled = ref(false);
const introReady = ref(false);
const activeChapter = ref(0);
const timeReadout = ref("4,600 million years ago");

const chapters = [
  { id: "opening", label: "From dust" },
  { id: "chapter-cloud", label: "A cloud" },
  { id: "chapter-disc", label: "A disc" },
  { id: "chapter-worlds", label: "Worlds" }
];

const vertexShader = [
  "#version 300 es",
  "precision highp float;",
  "in vec3 aTitle;",
  "in vec3 aCloud;",
  "in vec3 aDisc;",
  "in vec3 aPlanet;",
  "in vec4 aSeed;",
  "uniform float uProgress;",
  "uniform float uTime;",
  "uniform float uIntro;",
  "uniform float uAspect;",
  "uniform float uDpr;",
  "uniform float uMotion;",
  "uniform vec2 uPointer;",
  "out vec3 vColor;",
  "out float vAlpha;",
  "float hash(float n){return fract(sin(n)*43758.5453123);}",
  "vec3 flowField(vec3 p,float t){",
  "  float a=sin(p.y*1.7+t*.31)+cos(p.z*1.9-t*.22);",
  "  float b=sin(p.x*2.1-t*.27)+cos(p.y*2.4+t*.19);",
  "  float c=sin(p.z*2.6+t*.2)+cos(p.x*1.8-t*.17);",
  "  vec3 low=vec3(a,b,c)*.055;",
  "  vec3 high=vec3(sin(p.y*3.8+t*.4),cos(p.z*4.2-t*.35),sin(p.x*3.6+t*.3))*.022;",
  "  return low+high;",
  "}",
  "vec3 rotateY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}",
  "vec3 rotateX(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}",
  "vec2 rotate2(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}",
  "vec3 titleColor(){return mix(vec3(1.0,.95,.84),vec3(1.0,.43,.16),aSeed.y*.72);}",
  "vec3 cloudColor(){",
  "  vec3 c=mix(vec3(.53,.36,.91),vec3(1.0,.39,.69),aSeed.y);",
  "  return aSeed.z<.055?vec3(.28,.78,.76):c;",
  "}",
  "vec3 discColor(vec3 p){",
  "  float r=length(p.xy);",
  "  vec3 c=mix(vec3(1.0,.92,.72),vec3(1.0,.39,.16),smoothstep(.12,.95,r));",
  "  c=mix(c,vec3(.42,.27,.25),smoothstep(1.0,1.72,r));",
  "  return mix(c,vec3(.24,.36,.48),smoothstep(1.72,2.25,r));",
  "}",
  "vec3 planetColor(vec3 p){",
  "  float r=length(p.xy);",
  "  if(r>1.15){float band=sin(r*86.0+aSeed.y*5.0)*.5+.5;return mix(vec3(.43,.64,.76),vec3(.87,.94,.92),band*.48+.28);}",
  "  vec3 n=normalize(p);",
  "  float band=sin(asin(clamp(n.y,-1.0,1.0))*21.0+aSeed.z*2.0)*.5+.5;",
  "  return mix(vec3(.56,.39,.25),vec3(.91,.76,.53),band*.54+.2);",
  "}",
  "void main(){",
  "  float section=min(floor(min(uProgress,2.9999)),2.0);",
  "  float phase=clamp(uProgress-section,0.0,1.0);",
  "  float transition=smoothstep(.18,.82,phase);",
  "  float grainT=smoothstep(aSeed.x*.5,aSeed.x*.5+.5,transition);",
  "  vec3 fromPos=aTitle;",
  "  vec3 toPos=aCloud;",
  "  vec3 fromColor=titleColor();",
  "  vec3 toColor=cloudColor();",
  "  if(section>=1.0){fromPos=aCloud;toPos=aDisc;fromColor=cloudColor();toColor=discColor(aDisc);}",
  "  if(section>=2.0){fromPos=aDisc;toPos=aPlanet;fromColor=discColor(aDisc);toColor=planetColor(aPlanet);}",
  "  vec3 pos=mix(fromPos,toPos,grainT);",
  "  pos+=flowField(pos,uTime)*sin(3.14159265*grainT)*.42*uMotion;",
  "  float arrival=smoothstep(aSeed.x*.5,aSeed.x*.5+.5,uIntro);",
  "  vec3 scatter=aCloud*1.72+vec3((aSeed.y-.5)*1.25,(aSeed.z-.5)*.8,(aSeed.w-.5)*.65);",
  "  pos=mix(scatter,aTitle,arrival);",
  "  pos=mix(pos,mix(fromPos,toPos,grainT)+flowField(mix(fromPos,toPos,grainT),uTime)*sin(3.14159265*grainT)*.42*uMotion,step(.999,uIntro));",
  "  float titleWeight=1.0-smoothstep(.0,.08,uProgress);",
  "  pos+=vec3(sin(uTime*1.7+aSeed.y*6.283)*.01,cos(uTime*1.3+aSeed.z*6.283)*.01,0.0)*titleWeight*uMotion;",
  "  float cloudWeight=1.0-smoothstep(.0,.72,abs(uProgress-1.0));",
  "  pos+=flowField(pos,uTime*.72)*cloudWeight*uMotion;",
  "  float discWeight=1.0-smoothstep(.0,.85,abs(uProgress-2.0));",
  "  float radial=max(length(pos.xy),.2);",
  "  pos.xy=rotate2(pos.xy,uTime*.12*pow(radial,-1.5)*discWeight*uMotion);",
  "  float planetWeight=smoothstep(1.75,2.35,uProgress);",
  "  pos=rotateY(pos,uTime*.12*planetWeight*uMotion);",
  "  float other=smoothstep(.04,.3,uProgress);",
  "  float wide=step(1.0,uAspect);",
  "  float narrowScale=min(1.0,uAspect*.62);",
  "  pos.x+=.78*wide*other;",
  "  pos*=mix(1.0,narrowScale,1.0-wide)*other+1.0-other;",
  "  float yaw=uPointer.x*.3+sin(uTime*.11)*.018*uMotion;",
  "  float pitch=uPointer.y*.16+cos(uTime*.13)*.012*uMotion;",
  "  pos=rotateX(rotateY(pos,yaw),pitch);",
  "  float distance=max(.35,4.4-pos.z);",
  "  float focal=4.4;",
  "  float blur=abs(distance-focal)*1.5;",
  "  float focalSize=1.65+blur*3.2;",
  "  vec2 ndc=vec2(pos.x,pos.y)*2.747/distance;",
  "  ndc.x/=uAspect;",
  "  vec2 delta=ndc-uPointer;",
  "  float reach=exp(-16.0*dot(delta,delta));",
  "  ndc+=normalize(delta+vec2(.00001))*reach*.17;",
  "  float solid=smoothstep(2.55,3.0,uProgress);",
  "  float sphere=1.0-step(1.12,length(aPlanet));",
  "  float facing=dot(normalize(pos),vec3(0.0,0.0,1.0));",
  "  float lambert=max(0.0,dot(normalize(pos),normalize(vec3(-.6,.8,1.0))));",
  "  vec3 lit=toColor*(.24+.92*pow(lambert,1.3));",
  "  toColor=mix(toColor,lit,solid*sphere);",
  "  float alpha=mix(1.0,smoothstep(-.12,.18,facing),solid*sphere);",
  "  float ringBehind=(1.0-sphere)*solid*step(.0,-pos.z)*step(1.1,length(pos.xy));",
  "  alpha*=1.0-ringBehind*.82;",
  "  vec3 color=mix(fromColor,toColor,grainT);",
  "  color=mix(color,titleColor(),titleWeight*(1.0-arrival));",
  "  alpha*=mix(1.0,arrival,titleWeight);",
  "  float dprSize=focalSize*uDpr*(1.0+reach*.22)*mix(1.0,2.0,solid*sphere);",
  "  gl_PointSize=clamp(dprSize,1.0,9.0);",
  "  gl_Position=vec4(ndc,clamp((distance-2.0)/8.0,-.8,.8),1.0);",
  "  vColor=color;",
  "  vAlpha=alpha/(1.0+5.0*blur*blur);",
  "}"
].join("\n");

const fragmentShader = [
  "#version 300 es",
  "precision highp float;",
  "in vec3 vColor;",
  "in float vAlpha;",
  "out vec4 outColor;",
  "void main(){",
  "  float radius=length(gl_PointCoord-vec2(.5))*2.0;",
  "  float soft=1.0-smoothstep(.2,1.0,radius);",
  "  float alpha=soft*vAlpha;",
  "  outColor=vec4(vColor*alpha,alpha);",
  "}"
].join("\n");

type GL = WebGL2RenderingContext;
let gl: GL | null = null;
let program: WebGLProgram | null = null;
let buffers = new Map<string, WebGLBuffer>();
let uniforms = new Map<string, WebGLUniformLocation>();
let particleCount = 0;
let drawCount = 0;
let baseCount = 0;
let frame = 0;
let resizeObserver: ResizeObserver | null = null;
let visibilityObserver: IntersectionObserver | null = null;
let chapterObserver: IntersectionObserver | null = null;
let active = false;
let reduced = false;
let pointer = new Float32Array([0, 0]);
let progress = 0;
let targetProgress = 0;
let introStart = 0;
let introProgress = 0;
let startTime = 0;
let lastFrame = 0;
let slowFrames = 0;
let frameSamples = 0;
let drawOnceQueued = false;
let introTimer = 0;
const fallbackCount = 70000;
const desktopCount = 150000;

function randomGenerator(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(random: () => number) {
  const first = Math.max(random(), 1e-7);
  const second = random();
  return Math.sqrt(-2 * Math.log(first)) * Math.cos(Math.PI * 2 * second);
}

function createShader(context: GL, type: number, source: string) {
  const shader = context.createShader(type);
  if (!shader) return null;
  context.shaderSource(shader, source);
  context.compileShader(shader);
  if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
    console.error("Particle shader failed:", context.getShaderInfoLog(shader));
    context.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(context: GL) {
  const vertex = createShader(context, context.VERTEX_SHADER, vertexShader);
  const fragment = createShader(context, context.FRAGMENT_SHADER, fragmentShader);
  if (!vertex || !fragment) return null;
  const next = context.createProgram();
  if (!next) return null;
  context.attachShader(next, vertex);
  context.attachShader(next, fragment);
  context.linkProgram(next);
  context.deleteShader(vertex);
  context.deleteShader(fragment);
  if (!context.getProgramParameter(next, context.LINK_STATUS)) {
    console.error("Particle program failed:", context.getProgramInfoLog(next));
    context.deleteProgram(next);
    return null;
  }
  return next;
}

function sampleTitle(count: number, aspect: number) {
  const portrait = aspect < .88;
  const surface = document.createElement("canvas");
  surface.width = 1200;
  surface.height = portrait ? 1000 : 520;
  const context = surface.getContext("2d", { willReadFrequently: true });
  const result = new Float32Array(count * 3);
  if (!context) return result;

  const lines = portrait ? ["FROM", "DUST"] : ["FROM DUST"];
  let size = portrait ? 420 : 208;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#fff";
  context.font = "800 " + size + "px system-ui, sans-serif";
  const widest = Math.max(...lines.map((line) => context.measureText(line).width));
  if (widest > surface.width * .88) {
    size *= surface.width * .88 / widest;
    context.font = "800 " + size + "px system-ui, sans-serif";
  }
  context.clearRect(0, 0, surface.width, surface.height);
  const lineHeight = size * 1.02;
  const centerY = surface.height / 2;
  lines.forEach((line, index) => {
    const y = centerY + (index - (lines.length - 1) / 2) * lineHeight;
    context.fillText(line, surface.width / 2, y);
  });

  const pixels = context.getImageData(0, 0, surface.width, surface.height).data;
  const samples: number[] = [];
  for (let y = 0; y < surface.height; y += 1) {
    for (let x = 0; x < surface.width; x += 1) {
      if (pixels[(y * surface.width + x) * 4 + 3] > 128) samples.push(y * surface.width + x);
    }
  }

  const random = randomGenerator(0x5eed + Math.round(aspect * 1000));
  const visibleHeight = 2 * 4.4 * Math.tan(20 * Math.PI / 180);
  const visibleWidth = visibleHeight * aspect;
  const titleScale = portrait ? .9 : .8;
  let minX = surface.width;
  let maxX = 0;
  let minY = surface.height;
  let maxY = 0;
  for (const pixel of samples) {
    const x = pixel % surface.width;
    const y = Math.floor(pixel / surface.width);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  for (let index = 0; index < count; index += 1) {
    const pixel = samples[Math.floor(random() * Math.max(1, samples.length))] ?? 0;
    const x = pixel % surface.width;
    const y = Math.floor(pixel / surface.width);
    result[index * 3] = ((x - minX) / Math.max(1, maxX - minX) - .5) * visibleWidth * titleScale;
    result[index * 3 + 1] = (.5 - (y - minY) / Math.max(1, maxY - minY)) * visibleHeight * (portrait ? .76 : .48) + .22;
    result[index * 3 + 2] = (random() - .5) * .012;
  }
  return result;
}

function generateGeometry(count: number, aspect: number) {
  const random = randomGenerator(0x4f524d44);
  const title = sampleTitle(count, aspect);
  const cloud = new Float32Array(count * 3);
  const disc = new Float32Array(count * 3);
  const planet = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  const clumps = Array.from({ length: 6 }, (_, index) => {
    const t = index / 5;
    return [
      -1.32 + t * 2.64,
      Math.sin(t * Math.PI * 2.0) * .36,
      Math.cos(t * Math.PI * 2.0) * .16
    ];
  });
  const starStart = Math.floor(count * .98);

  for (let index = 0; index < count; index += 1) {
    const offset = index * 3;
    const seedOffset = index * 4;
    seeds[seedOffset] = random();
    seeds[seedOffset + 1] = random();
    seeds[seedOffset + 2] = random();
    seeds[seedOffset + 3] = random();

    if (index >= starStart) {
      const z = random() * 2 - 1;
      const angle = random() * Math.PI * 2;
      const radius = 4.8 + random() * 1.4;
      const planar = Math.sqrt(1 - z * z);
      const star = [radius * planar * Math.cos(angle), radius * z, radius * planar * Math.sin(angle)];
      for (const shape of [cloud, disc, planet]) {
        shape[offset] = star[0];
        shape[offset + 1] = star[1];
        shape[offset + 2] = star[2];
      }
      title[offset] = star[0];
      title[offset + 1] = star[1];
      title[offset + 2] = star[2];
      continue;
    }

    if (random() < .88) {
      const center = clumps[Math.floor(random() * clumps.length)];
      const spread = .12 + random() * .12;
      let x = center[0] + gaussian(random) * spread;
      let y = center[1] + gaussian(random) * spread * .78;
      let z = center[2] + gaussian(random) * spread * .92;
      cloud[offset] = x;
      cloud[offset + 1] = y;
      cloud[offset + 2] = z;
    } else {
      cloud[offset] = (random() - .5) * 3.6;
      cloud[offset + 1] = (random() - .5) * 2.0;
      cloud[offset + 2] = (random() - .5) * 1.4;
    }
    const field = (x: number, y: number, z: number, octave: number) => [
      Math.sin(y * octave + z * 1.4) * .075,
      Math.sin(z * octave - x * 1.2) * .07,
      Math.cos(x * octave + y * .8) * .06
    ];
    let cloudX = cloud[offset];
    let cloudY = cloud[offset + 1];
    let cloudZ = cloud[offset + 2];
    for (const octave of [1.0, 2.0]) {
      const flow = field(cloudX, cloudY, cloudZ, octave);
      cloudX += flow[0];
      cloudY += flow[1];
      cloudZ += flow[2];
    }
    cloud[offset] = cloudX;
    cloud[offset + 1] = cloudY;
    cloud[offset + 2] = cloudZ;

    const core = random() < .13;
    if (core) {
      disc[offset] = gaussian(random) * .1;
      disc[offset + 1] = gaussian(random) * .1;
      disc[offset + 2] = gaussian(random) * .09;
    } else {
      let radius = .16;
      let angle = random() * Math.PI * 2;
      for (let attempt = 0; attempt < 18; attempt += 1) {
        const unit = random();
        radius = .16 + 2.1 * Math.pow(unit, .62);
        angle = random() * Math.PI * 2;
        const probability = .3 + .7 * (.5 + .5 * Math.cos(2 * (angle - 3.1 * Math.log(radius + .3))));
        if (random() < probability) break;
      }
      const thickness = .018 + radius * .035;
      disc[offset] = Math.cos(angle) * radius;
      disc[offset + 1] = Math.sin(angle) * radius;
      disc[offset + 2] = gaussian(random) * thickness;
    }

    if (random() < .56) {
      const y = random() * 2 - 1;
      const angle = random() * Math.PI * 2;
      const radius = .92 * Math.sqrt(1 - y * y);
      planet[offset] = Math.cos(angle) * radius;
      planet[offset + 1] = y * .92;
      planet[offset + 2] = Math.sin(angle) * radius;
    } else {
      let angle = random() * Math.PI * 2;
      for (let attempt = 0; attempt < 18; attempt += 1) {
        angle = random() * Math.PI * 2;
        const gapOne = Math.abs(Math.atan2(Math.sin(angle - .72), Math.cos(angle - .72)));
        const gapTwo = Math.abs(Math.atan2(Math.sin(angle - 2.55), Math.cos(angle - 2.55)));
        if (gapOne > .17 && gapTwo > .14) break;
      }
      const radius = 1.26 + random() * .92;
      planet[offset] = Math.cos(angle) * radius;
      planet[offset + 1] = Math.sin(angle) * radius;
      planet[offset + 2] = gaussian(random) * .018;
    }
  }

  return { title, cloud, disc, planet, seeds };
}

function addAttribute(name: string, size: number, values: Float32Array) {
  if (!gl || !program) return;
  const location = gl.getAttribLocation(program, name);
  const buffer = gl.createBuffer();
  if (location < 0 || !buffer) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  buffers.set(name, buffer);
}

function updateAttribute(name: string, values: Float32Array) {
  if (!gl) return;
  const buffer = buffers.get(name);
  if (!buffer) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
}

function setUniforms(now: number) {
  if (!gl || !program) return;
  const elapsed = (now - startTime) / 1000;
  const aspect = Math.max(.25, (canvas.value?.clientWidth ?? window.innerWidth) / Math.max(1, canvas.value?.clientHeight ?? window.innerHeight));
  const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
  const reducedMotion = reduced ? 0 : 1;
  gl.uniform1f(uniforms.get("uProgress")!, progress);
  gl.uniform1f(uniforms.get("uTime")!, elapsed);
  gl.uniform1f(uniforms.get("uIntro")!, introProgress);
  gl.uniform1f(uniforms.get("uAspect")!, aspect);
  gl.uniform1f(uniforms.get("uDpr")!, pixelRatio);
  gl.uniform1f(uniforms.get("uMotion")!, reducedMotion);
  gl.uniform2f(uniforms.get("uPointer")!, pointer[0], pointer[1]);
}

function draw(now: number) {
  if (!gl || !program || !active) return;
  const width = canvas.value?.width ?? 1;
  const height = canvas.value?.height ?? 1;
  gl.viewport(0, 0, width, height);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(program);
  setUniforms(now);
  gl.drawArrays(gl.POINTS, 0, Math.min(drawCount, particleCount));
}

function resize() {
  if (!canvas.value) return;
  const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
  const width = Math.max(1, Math.floor(canvas.value.clientWidth * pixelRatio));
  const height = Math.max(1, Math.floor(canvas.value.clientHeight * pixelRatio));
  if (canvas.value.width !== width || canvas.value.height !== height) {
    canvas.value.width = width;
    canvas.value.height = height;
    if (gl) gl.viewport(0, 0, width, height);
  }
  if (webglEnabled.value && gl) {
    const aspect = canvas.value.clientWidth / Math.max(1, canvas.value.clientHeight);
    const nextCount = window.innerWidth < 760 ? fallbackCount : desktopCount;
    if (nextCount !== particleCount) {
      particleCount = nextCount;
      baseCount = nextCount;
      drawCount = nextCount;
      const geometry = generateGeometry(nextCount, aspect);
      updateAttribute("aTitle", geometry.title);
      updateAttribute("aCloud", geometry.cloud);
      updateAttribute("aDisc", geometry.disc);
      updateAttribute("aPlanet", geometry.planet);
      updateAttribute("aSeed", geometry.seeds);
    } else {
      updateAttribute("aTitle", sampleTitle(particleCount, aspect));
    }
    queueDraw();
  }
}

function updateScrollProgress() {
  if (!root.value) return;
  const bounds = root.value.getBoundingClientRect();
  const range = Math.max(1, bounds.height - window.innerHeight);
  const raw = Math.max(0, Math.min(3, (-bounds.top / range) * 3));
  targetProgress = reduced ? Math.round(raw) : raw;
  const years = raw < 1 ? 4600 - raw : raw < 2 ? 4599 - (raw - 1) * 59 : 4540;
  const nextReadout = Math.round(years).toLocaleString("en-US") + " million years ago";
  if (timeReadout.value !== nextReadout) timeReadout.value = nextReadout;
  if (reduced) {
    progress = targetProgress;
    introProgress = 1;
    queueDraw();
  }
}

function queueDraw() {
  if (drawOnceQueued || !active) return;
  drawOnceQueued = true;
  requestAnimationFrame((now) => {
    drawOnceQueued = false;
    draw(now);
  });
}

function animate(now: number) {
  if (!active || reduced) return;
  if (!lastFrame) lastFrame = now;
  const delta = now - lastFrame;
  lastFrame = now;
  if (delta > 30) slowFrames += 1;
  frameSamples += 1;

  if (frameSamples >= 24) {
    if (slowFrames >= 24) {
      drawCount = Math.max(Math.floor(baseCount * .4), Math.floor(drawCount * .82));
    }
    slowFrames = 0;
    frameSamples = 0;
  }

  progress += (targetProgress - progress) * (1 - Math.exp(-4.5 * Math.max(.001, delta / 1000)));
  introProgress = Math.min(1, Math.max(0, (now - introStart) / 2600));
  draw(now);
  frame = requestAnimationFrame(animate);
}

function beginRendering() {
  if (!gl || !program || !active || reduced || frame) return;
  lastFrame = 0;
  frame = requestAnimationFrame(animate);
}

function stopRendering() {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  lastFrame = 0;
}

function handlePointer(event: PointerEvent) {
  if (!canvas.value || reduced) return;
  pointer[0] = (event.clientX / window.innerWidth) * 2 - 1;
  pointer[1] = 1 - (event.clientY / window.innerHeight) * 2;
}

function handleVisibility() {
  if (document.hidden) {
    active = false;
    stopRendering();
    return;
  }
  if (root.value && visibilityObserver) {
    const rect = root.value.getBoundingClientRect();
    active = rect.bottom > 0 && rect.top < window.innerHeight;
  }
  if (reduced) queueDraw();
  else beginRendering();
}

function initialize() {
  const node = canvas.value;
  if (!node) return;
  const context = node.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance"
  }) as GL | null;
  if (!context) {
    webglEnabled.value = false;
    introReady.value = true;
    return;
  }
  gl = context;
  program = createProgram(context);
  if (!program) {
    webglEnabled.value = false;
    introReady.value = true;
    return;
  }

  context.useProgram(program);
  context.clearColor(.016, .02, .039, 1);
  context.disable(context.DEPTH_TEST);
  context.enable(context.BLEND);
  context.blendFunc(context.ONE, context.ONE);

  for (const name of ["uProgress", "uTime", "uIntro", "uAspect", "uDpr", "uMotion", "uPointer"]) {
    const location = context.getUniformLocation(program, name);
    if (location) uniforms.set(name, location);
  }

  particleCount = window.innerWidth < 760 ? fallbackCount : desktopCount;
  baseCount = particleCount;
  drawCount = particleCount;
  const geometry = generateGeometry(particleCount, window.innerWidth / Math.max(1, window.innerHeight));
  addAttribute("aTitle", 3, geometry.title);
  addAttribute("aCloud", 3, geometry.cloud);
  addAttribute("aDisc", 3, geometry.disc);
  addAttribute("aPlanet", 3, geometry.planet);
  addAttribute("aSeed", 4, geometry.seeds);

  webglEnabled.value = true;
  resize();
  introStart = performance.now();
  startTime = introStart;
  if (reduced) {
    introProgress = 1;
    progress = 0;
    introReady.value = true;
    draw(introStart);
  } else {
    beginRendering();
    introTimer = window.setTimeout(() => { introReady.value = true; }, 2600);
  }
  document.fonts?.ready.then(() => resize());
}

function observeChapters() {
  if (!root.value || typeof IntersectionObserver === "undefined") return;
  const chapterNodes = Array.from(root.value.querySelectorAll<HTMLElement>("[data-chapter]"));
  chapterObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const next = Number((entry.target as HTMLElement).dataset.chapter ?? 0);
      if (Number.isFinite(next)) activeChapter.value = next;
    }
  }, { threshold: .35 });
  chapterNodes.forEach((node) => chapterObserver?.observe(node));
}

onMounted(() => {
  reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  initialize();
  updateScrollProgress();
  observeChapters();

  if (typeof IntersectionObserver !== "undefined" && root.value) {
    visibilityObserver = new IntersectionObserver(([entry]) => {
      active = Boolean(entry?.isIntersecting) && !document.hidden;
      if (reduced) queueDraw();
      else if (active) beginRendering();
      else stopRendering();
    }, { threshold: .01 });
    visibilityObserver.observe(root.value);
  } else {
    active = true;
    if (reduced) queueDraw();
    else beginRendering();
  }

  resizeObserver = new ResizeObserver(resize);
  if (root.value) resizeObserver.observe(root.value);
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("scroll", updateScrollProgress, { passive: true });
  window.addEventListener("pointermove", handlePointer, { passive: true });
  document.addEventListener("visibilitychange", handleVisibility);
});

onBeforeUnmount(() => {
  stopRendering();
  if (introTimer) window.clearTimeout(introTimer);
  resizeObserver?.disconnect();
  visibilityObserver?.disconnect();
  chapterObserver?.disconnect();
  window.removeEventListener("resize", resize);
  window.removeEventListener("scroll", updateScrollProgress);
  window.removeEventListener("pointermove", handlePointer);
  document.removeEventListener("visibilitychange", handleVisibility);
  if (gl) {
    for (const buffer of buffers.values()) gl.deleteBuffer(buffer);
    buffers.clear();
    if (program) gl.deleteProgram(program);
  }
  gl = null;
  program = null;
});
</script>

<template>
  <section ref="root" id="top" class="cosmic-story" aria-label="From dust: how planets are made">
    <div class="cosmic-stage" :class="{ 'is-ready': introReady }">
      <canvas ref="canvas" class="particle-canvas" aria-hidden="true"></canvas>
      <div class="cosmic-vignette"></div>
      <div class="cosmic-nav">
        <span>Hall of Planetary Science <i>/</i> Gallery 04</span>
        <a href="#work">Explore the work <span aria-hidden="true">↗</span></a>
      </div>
      <nav class="cosmic-rail" aria-label="Story chapters">
        <a
          v-for="(chapter, index) in chapters"
          :key="chapter.id"
          :href="'#' + chapter.id"
          class="cosmic-rail-link"
          :class="{ 'is-active': activeChapter === index }"
          :aria-current="activeChapter === index ? 'location' : undefined"
          :aria-label="chapter.label"
        >
          <span class="cosmic-rail-line"></span>
          <span class="cosmic-rail-label">{{ chapter.label }}</span>
        </a>
      </nav>
      <span class="cosmic-readout" :class="{ 'is-visible': activeChapter > 0 }">{{ timeReadout }}</span>
    </div>

    <div class="cosmic-scroll">
      <section id="opening" class="cosmic-opening story-screen" data-chapter="0" aria-labelledby="cosmic-title">
        <div class="cosmic-opening-copy">
          <h1 id="cosmic-title" :class="webglEnabled ? 'visually-hidden' : 'cosmic-fallback-title'">From dust</h1>
          <p>How planets are made, told with 150,000 grains. A new permanent gallery, open from 14 February.</p>
          <a class="cosmic-start" href="#chapter-cloud">Begin 4.6 billion years ago <span aria-hidden="true">↘</span></a>
          <span class="cosmic-scroll-hint">or just scroll</span>
        </div>
        <span class="cosmic-index">01 / 04</span>
      </section>

      <section id="chapter-cloud" class="cosmic-chapter story-screen" data-chapter="1" aria-labelledby="cloud-title">
        <div class="cosmic-chapter-copy">
          <span class="cosmic-eyebrow">01 — ORIGIN</span>
          <h2 id="cloud-title">First, a cloud.</h2>
          <p>Long before a world had a surface, there was only a wide, cold cloud of gas and dust. Gravity gathered the smallest grains into denser knots, and turbulence drew them into filaments.</p>
        </div>
      </section>

      <section id="chapter-disc" class="cosmic-chapter story-screen" data-chapter="2" aria-labelledby="disc-title">
        <div class="cosmic-chapter-copy">
          <span class="cosmic-eyebrow">02 — ACCRETION</span>
          <h2 id="disc-title">Then a disc.</h2>
          <p>As the cloud collapsed, rotation flattened it. Material spiralled inward, collisions changed the grains, and a bright young star took shape at the centre.</p>
        </div>
      </section>

      <section id="chapter-worlds" class="cosmic-chapter story-screen" data-chapter="3" aria-labelledby="worlds-title">
        <div class="cosmic-chapter-copy">
          <span class="cosmic-eyebrow">03 — FORMATION</span>
          <h2 id="worlds-title">Then worlds.</h2>
          <p>Dust became pebbles, pebbles became planetesimals, and repeated collisions built planets. A ring of leftover material still traces the path from which worlds emerged.</p>
          <a class="cosmic-end-link" href="#work">Book a visit <span aria-hidden="true">↗</span></a>
        </div>
      </section>
    </div>
  </section>
</template>
