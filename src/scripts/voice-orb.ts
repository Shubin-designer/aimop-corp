const VERTEX_SHADER = `#version 300 es
precision highp float;

const vec2 POSITIONS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2(3.0, -1.0),
  vec2(-1.0, 3.0)
);

out vec2 vUv;

void main() {
  vec2 position = POSITIONS[gl_VertexID];
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform float uTime;
uniform float uActive;

float hash21(vec2 point) {
  point = fract(point * vec2(123.34, 456.21));
  point += dot(point, point + 45.32);
  return fract(point.x * point.y);
}

float noise21(vec2 point) {
  vec2 index = floor(point);
  vec2 fraction = fract(point);
  fraction = fraction * fraction * (3.0 - 2.0 * fraction);
  return mix(
    mix(hash21(index), hash21(index + vec2(1.0, 0.0)), fraction.x),
    mix(hash21(index + vec2(0.0, 1.0)), hash21(index + vec2(1.0)), fraction.x),
    fraction.y
  );
}

float fbm(vec2 point) {
  float value = 0.0;
  float amplitude = 0.5;
  mat2 rotation = mat2(0.80, -0.60, 0.60, 0.80);
  for (int octave = 0; octave < 5; octave++) {
    value += amplitude * noise21(point);
    point = rotation * point * 2.03 + 11.7;
    amplitude *= 0.5;
  }
  return value;
}

float softBlob(vec2 point, vec2 center, vec2 radius, float feather) {
  float distanceToCenter = length((point - center) / radius);
  return 1.0 - smoothstep(1.0 - feather, 1.0 + feather, distanceToCenter);
}

void main() {
  vec2 point = vUv * 2.0 - 1.0;
  point.x *= uResolution.x / max(uResolution.y, 1.0);

  float time = uTime * 0.32;
  float firstNoise = fbm(point * 1.08 + vec2(time * 0.68, -time * 0.44));
  float secondNoise = fbm(point * 1.32 + vec2(-time * 0.40, time * 0.62) + 7.4);
  vec2 flow = vec2(firstNoise - 0.5, secondNoise - 0.5);
  vec2 warpedPoint = point + flow * mix(0.18, 0.30, uActive);

  vec3 pearl = vec3(0.992, 0.989, 1.0);
  vec3 lilac = vec3(0.635, 0.584, 0.945);
  vec3 lilacCoreColor = vec3(0.510, 0.445, 0.875);
  vec3 pink = vec3(1.0, 0.890, 0.950);
  vec3 cream = vec3(1.0, 0.973, 0.855);
  vec3 mint = vec3(0.875, 0.978, 0.925);

  vec2 lilacCenter = vec2(-0.03 + sin(time * 1.42) * 0.12, 0.01 + cos(time * 1.18) * 0.11);
  vec2 pinkCenter = vec2(-0.49 + cos(time * 1.03) * 0.11, -0.37 + sin(time * 1.31) * 0.10);
  vec2 creamCenter = vec2(-0.42 + sin(time * 1.16) * 0.10, 0.54 + cos(time * 1.08) * 0.08);
  vec2 mintCenter = vec2(0.49 + cos(time * 1.12) * 0.10, 0.43 + sin(time * 1.39) * 0.09);

  float lilacShape = softBlob(warpedPoint, lilacCenter, vec2(0.78, 0.60), 0.42);
  float lilacCore = softBlob(warpedPoint + flow * 0.16, lilacCenter + vec2(0.10, 0.02), vec2(0.45, 0.33), 0.54);
  float pinkShape = softBlob(warpedPoint, pinkCenter, vec2(0.45, 0.40), 0.62);
  float creamShape = softBlob(warpedPoint, creamCenter, vec2(0.46, 0.37), 0.66);
  float mintShape = softBlob(warpedPoint, mintCenter, vec2(0.48, 0.42), 0.62);

  vec3 color = pearl;
  color = mix(color, cream, creamShape * 0.24);
  color = mix(color, pink, pinkShape * 0.30);
  color = mix(color, mint, mintShape * 0.26);
  color = mix(color, lilac, lilacShape * 0.66);
  color = mix(color, lilacCoreColor, lilacCore * 0.18);

  float silk = fbm(warpedPoint * 2.55 - vec2(time * 0.88, time * 0.40));
  float lightRibbon = smoothstep(0.53, 0.75, silk + lilacShape * 0.10);
  color = mix(color, vec3(1.0), lightRibbon * 0.16);

  float distanceFromCenter = length(point);
  float softHighlight = exp(-length(point - vec2(-0.34, -0.40)) * 4.4);
  color = mix(color, vec3(1.0), softHighlight * 0.22);

  float sphere = 1.0 - smoothstep(0.997, 1.0, distanceFromCenter);
  fragColor = vec4(color, sphere);
}`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function createProgram(gl: WebGL2RenderingContext) {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vertexShader || !fragmentShader) return null;

  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

export function initVoiceOrbs(root: ParentNode = document) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.querySelectorAll<HTMLElement>('[data-voice-orb]').forEach((orb) => {
    const canvas = orb.querySelector<HTMLCanvasElement>('.voice-orb__canvas');
    const trigger = orb.parentElement?.querySelector<HTMLElement>('.marquee-track');
    if (!canvas || !trigger) return;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const program = createProgram(gl);
    if (!program) return;
    orb.classList.add('voice-orb--webgl');

    const resolutionLocation = gl.getUniformLocation(program, 'uResolution');
    const timeLocation = gl.getUniformLocation(program, 'uTime');
    const activeLocation = gl.getUniformLocation(program, 'uActive');
    let frame = 0;
    let currentActivity = 0;
    let targetActivity = 0;
    let isInViewport = true;
    let currentX = 0;
    let currentY = 0;
    let targetX = 0;
    let targetY = 0;
    let hasPointerPosition = false;
    const startedAt = performance.now();

    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(bounds.width * pixelRatio));
      const height = Math.max(1, Math.round(bounds.height * pixelRatio));
      if (canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    };

    const render = (now: number) => {
      frame = 0;
      resize();
      currentActivity += (targetActivity - currentActivity) * 0.055;
      if (hasPointerPosition) {
        currentX += (targetX - currentX) * 0.115;
        currentY += (targetY - currentY) * 0.115;
        orb.style.setProperty('--voice-orb-x', `${currentX}px`);
        orb.style.setProperty('--voice-orb-y', `${currentY}px`);
      }
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      gl.uniform1f(timeLocation, reduceMotion ? 0 : (now - startedAt) / 1000);
      gl.uniform1f(activeLocation, currentActivity);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      const isFollowingPointer = hasPointerPosition && (
        Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1
      );
      if (!reduceMotion && isInViewport && (targetActivity > 0 || currentActivity > 0.002 || isFollowingPointer)) {
        frame = requestAnimationFrame(render);
      }
    };

    const requestRender = () => {
      if (!frame && isInViewport) frame = requestAnimationFrame(render);
    };

    const setActive = (active: boolean) => {
      targetActivity = active ? 1 : 0;
      if (reduceMotion) currentActivity = targetActivity;
      requestRender();
    };

    const setPointerPosition = (event: PointerEvent, immediate = false) => {
      const container = orb.parentElement;
      if (!container) return;
      const bounds = container.getBoundingClientRect();
      const orbSize = orb.offsetWidth;
      const safeInset = orbSize / 2 + 16;
      const nextX = Math.min(Math.max(event.clientX - bounds.left, safeInset), bounds.width - safeInset);
      const nextY = Math.min(Math.max(event.clientY - bounds.top, safeInset), bounds.height - safeInset);

      targetX = nextX;
      targetY = nextY;
      if (!hasPointerPosition || immediate || reduceMotion) {
        currentX = nextX;
        currentY = nextY;
      }
      hasPointerPosition = true;
      requestRender();
    };

    trigger.addEventListener('pointerenter', (event) => {
      setPointerPosition(event, true);
      setActive(true);
    });
    trigger.addEventListener('pointermove', (event) => setPointerPosition(event));
    trigger.addEventListener('pointerleave', () => setActive(false));
    trigger.addEventListener('focus', () => setActive(true));
    trigger.addEventListener('blur', () => setActive(false));

    const resizeObserver = new ResizeObserver(requestRender);
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isInViewport = entry?.isIntersecting ?? false;
      if (!isInViewport && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (isInViewport) {
        requestRender();
      }
    });
    intersectionObserver.observe(orb);
    requestRender();
  });
}
