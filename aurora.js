(() => {
  const canvas = document.querySelector("[data-aurora]");
  const host = document.querySelector("[data-aurora-host]");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!(canvas instanceof HTMLCanvasElement) || !(host instanceof HTMLElement)) {
    return;
  }

  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });

  if (!gl) {
    host.classList.add("aurora-fallback");
    return;
  }

  const vertexSource = [
    "#version 300 es",
    "in vec2 aPosition;",
    "void main() {",
    "  gl_Position = vec4(aPosition, 0.0, 1.0);",
    "}",
  ].join("\n");

  const fragmentSource = [
    "#version 300 es",
    "precision highp float;",
    "out vec4 fragColor;",
    "uniform vec2 uRes;",
    "uniform float uTime;",
    "uniform float uPixel;",
    "uniform vec3 uColors[3];",
    "float hash21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }",
    "float vnoise(vec2 p) {",
    "  vec2 i = floor(p); vec2 f = fract(p);",
    "  float a = hash21(i); float b = hash21(i + vec2(1.0, 0.0));",
    "  float c = hash21(i + vec2(0.0, 1.0)); float d = hash21(i + vec2(1.0, 1.0));",
    "  vec2 u = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);",
    "}",
    "float fbm(vec2 p) {",
    "  float value = 0.0; float amplitude = 0.5;",
    "  for (int i = 0; i < 3; i++) { value += amplitude * vnoise(p); p = p * 2.03 + 7.13; amplitude *= 0.5; }",
    "  return value * 1.1428571;",
    "}",
    "void main() {",
    "  vec2 uv = gl_FragCoord.xy / uRes; float y = uv.y; float t = uTime;",
    "  float rise = smoothstep(-0.10, 0.26, y); float fade = 1.0 - smoothstep(0.16, 1.08, y);",
    "  float envelope = rise * fade * fade; vec3 accum = vec3(0.0); float alpha = 0.0;",
    "  for (int i = 0; i < 4; i++) {",
    "    float fi = float(i); float seed = fi * 13.37;",
    "    float driftA = fbm(vec2(y * 1.35 + seed, t * 0.16 + seed)) - 0.5;",
    "    float driftB = vnoise(vec2(y * 3.40 - seed, t * 0.27 + seed * 0.5)) - 0.5;",
    "    float fold = sin(y * 4.1 + t * 0.42 + seed) * 0.045;",
    "    float center = 0.10 + 0.23 * fi + driftA * 0.48 + driftB * 0.18 + fold;",
    "    float widthNoise = fbm(vec2(y * 2.7 + seed * 2.0, t * 0.22 + seed));",
    "    float pinch = smoothstep(0.0, 0.22, y) * (1.0 - smoothstep(0.55, 1.08, y));",
    "    float width = max(0.003, 0.038 * mix(0.30, 1.85, widthNoise) * (0.45 + 0.75 * pinch));",
    "    float dx = (uv.x - center) / width; float d2 = dx * dx;",
    "    float core = exp(-d2 * 2.60); float halo = exp(-d2 * 0.22);",
    "    float rays = 0.45 + 0.85 * fbm(vec2(uv.x * 13.0 + seed, y * 1.7 - t * 0.55));",
    "    float breathe = 0.78 + 0.22 * sin(t * 0.31 + seed) * cos(t * 0.17 + seed * 0.7);",
    "    float weight = (core * 1.30 + halo * 0.34) * envelope * rays * breathe * 0.46;",
    "    vec3 base = uColors[i - (i / 3) * 3];",
    "    accum += mix(base, vec3(1.0), clamp(core * 0.42, 0.0, 0.45)) * weight; alpha += weight;",
    "  }",
    "  float haze = envelope * (1.0 - smoothstep(0.0, 0.58, y)) * 0.10;",
    "  accum += uColors[0] * haze; alpha += haze;",
    "  fragColor = vec4(max(accum, vec3(0.0)), clamp(alpha, 0.0, 0.88));",
    "}",
  ].join("\n");

  function compile(type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();

  if (!(vertex && fragment && program)) {
    host.classList.add("aurora-fallback");
    return;
  }

  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    host.classList.add("aurora-fallback");
    return;
  }

  const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  const buffer = gl.createBuffer();
  const position = gl.getAttribLocation(program, "aPosition");
  const uniforms = {
    resolution: gl.getUniformLocation(program, "uRes"),
    time: gl.getUniformLocation(program, "uTime"),
    pixel: gl.getUniformLocation(program, "uPixel"),
    colors: gl.getUniformLocation(program, "uColors"),
  };
  const colors = new Float32Array([
    0.07, 0.43, 0.36,
    0.19, 0.65, 0.56,
    0.84, 0.60, 0.18,
  ]);
  const startedAt = performance.now();
  let frame = 0;
  let visible = true;
  let running = false;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * ratio));
    const height = Math.max(1, Math.round(rect.height * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    return ratio;
  }

  function draw() {
    const ratio = resize();
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform1f(uniforms.time, (performance.now() - startedAt) / 1000);
    gl.uniform1f(uniforms.pixel, ratio);
    gl.uniform3fv(uniforms.colors, colors);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function tick() {
    if (!running) return;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    const shouldRun = visible && document.visibilityState === "visible" && !prefersReducedMotion.matches;
    if (shouldRun === running) return;
    running = shouldRun;
    if (running) frame = requestAnimationFrame(tick);
    else cancelAnimationFrame(frame);
  }

  new ResizeObserver(draw).observe(canvas);
  new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    sync();
  }).observe(host);
  document.addEventListener("visibilitychange", sync);
  prefersReducedMotion.addEventListener("change", sync);
  draw();
  sync();
})();
