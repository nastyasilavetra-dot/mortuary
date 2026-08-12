// DIRECTION C -- low-poly WebGL, dithered in a post pass.
//
// The Mortuary really is boxes and arches, so the geometry is built from
// primitives with flat shading, lit by three guttering candles and a cold
// spill from the doorway, drowned in fog. The whole frame is then rendered at
// 42% resolution and pushed through an ordered dither into four tones -- which
// is what keeps it from looking like a cheap 3D scene and makes it look printed.

import * as THREE from "../vendor/three.module.min.js";

const PAL = ["#0a0908", "#26221c", "#605845", "#b2a482", "#e8d096"];

// Deliberately NOT THREE.Color: colour management would read these as sRGB and
// convert them to linear, and since the post pass writes gl_FragColor straight
// out with no re-encoding, four of the five tones would arrive at the screen
// crushed to black. These are literal screen values, so they stay literal.
const palVec = (hex) => new THREE.Vector3(
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255
);

const DITHER_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uRes;
  uniform vec3 uPal[5];
  varying vec2 vUv;

  // procedural 4x4 ordered dither -- no array indexing, no texture
  float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

  void main() {
    // the render target holds linear light; step it into display space first,
    // or the perceptual middle of the image collapses into the darkest tone
    vec3 src = pow(texture2D(tDiffuse, vUv).rgb, vec3(0.4545));
    float lum = dot(src, vec3(0.31, 0.55, 0.14));

    float d = (bayer4(vUv * uRes) - 0.5) * 0.30;
    float i = floor(clamp(lum + d, 0.0, 1.0) * 4.0 + 0.5);

    vec3 col = uPal[0];
    col = mix(col, uPal[1], step(0.5, i));
    col = mix(col, uPal[2], step(1.5, i));
    col = mix(col, uPal[3], step(2.5, i));
    col = mix(col, uPal[4], step(3.5, i));

    // let the doorway's coldness survive quantisation
    float cool = clamp((src.b - src.r) * 3.0, 0.0, 1.0);
    col = mix(col, col * vec3(0.86, 0.95, 1.18), cool * 0.7);
    gl_FragColor = vec4(col, 1.0);
  }`;

export function render(mount) {
  const wrap = document.createElement("div");
  wrap.className = "scene-canvas-wrap";
  mount.appendChild(wrap);

  // self-report: a black rectangle is indistinguishable from a hundred
  // different failures, so the panel says what it thinks it is doing
  const diag = document.createElement("div");
  diag.className = "baking";
  diag.textContent = "starting WebGL…";
  wrap.appendChild(diag);

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power" });
  renderer.debug.onShaderError = (gl, prog, vs, fs) => {
    const log = gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || "unknown";
    diag.textContent = "SHADER FAILED: " + log.slice(0, 200);
    diag.style.color = "#b0483f";
  };
  renderer.domElement.addEventListener("webglcontextlost", () => {
    diag.textContent = "WebGL context lost";
    diag.style.color = "#b0483f";
  });
  renderer.setPixelRatio(1);
  wrap.appendChild(renderer.domElement);
  renderer.domElement.className = "scene-canvas";

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a0908");
  scene.fog = new THREE.FogExp2("#0a0908", 0.085);

  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 60);
  camera.position.set(0, 1.62, 0.6);
  // three's cameras look down -Z; the room is built along +Z, so it must be
  // aimed explicitly or it stares into the void behind the slab
  camera.lookAt(0, 1.45, 12);

  const stone = new THREE.MeshLambertMaterial({ color: "#6b6250", flatShading: true });
  const slabMat = new THREE.MeshLambertMaterial({ color: "#8a8070", flatShading: true });
  const cloth = new THREE.MeshLambertMaterial({ color: "#b8ad97", flatShading: true });

  const boxMesh = (w, h, d, x, y, z, mat = stone) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };

  // --- the room ---
  boxMesh(8.4, 0.4, 18, 0, -0.2, 7.5);        // floor
  boxMesh(8.4, 0.4, 18, 0, 4.0, 7.5);          // ceiling
  boxMesh(0.4, 4.4, 18, -4.0, 1.8, 7.5);       // walls
  boxMesh(0.4, 4.4, 18, 4.0, 1.8, 7.5);
  // back wall, built around the doorway rather than cut out of it
  boxMesh(3.3, 4.4, 0.4, -2.55, 1.8, 16.4);
  boxMesh(3.3, 4.4, 0.4, 2.55, 1.8, 16.4);
  boxMesh(1.8, 1.9, 0.4, 0, 3.05, 16.4);       // lintel
  boxMesh(3.0, 3.4, 0.4, 0, 1.5, 18.6);        // the hall beyond, catching light

  // --- ribs, so the perspective has something to count ---
  for (const z of [3.4, 6.2, 9.4, 13.0]) {
    boxMesh(0.35, 4.4, 0.35, -3.7, 1.8, z);
    boxMesh(0.35, 4.4, 0.35, 3.7, 1.8, z);
    boxMesh(7.6, 0.35, 0.35, 0, 3.85, z);
  }

  // --- the dead, filed in rows ---
  const shroudGeo = new THREE.SphereGeometry(1, 9, 6);
  for (const z of [4.3, 5.9, 7.8, 10.1, 13.0]) {
    for (const side of [-1, 1]) {
      if (side === 1 && z === 7.8) { boxMesh(1.65, 0.85, 1.25, side * 2.25, 0.42, z, slabMat); continue; }
      boxMesh(1.65, 0.85, 1.25, side * 2.25, 0.42, z, slabMat);
      const s = new THREE.Mesh(shroudGeo, cloth);
      s.position.set(side * 2.25, 0.9, z);
      s.scale.set(0.68, 0.27, 0.56);
      s.rotation.y = Math.random() * 0.3;
      scene.add(s);
    }
  }
  boxMesh(1.9, 0.85, 1.5, -0.15, 0.42, 2.9, slabMat);   // yours, empty

  // --- light: three candles that gutter, one cold doorway ---
  scene.add(new THREE.AmbientLight("#2a2620", 1.1));
  // intensities are candela with decay 2, so they fall off as 1/d^2 --
  // generous numbers here read as ordinary candlelight a few metres away
  const BASE = [15, 13, 9];
  const candles = [
    new THREE.PointLight("#ffb968", BASE[0], 14, 2),
    new THREE.PointLight("#ffb968", BASE[1], 13, 2),
    new THREE.PointLight("#ffb968", BASE[2], 12, 2),
  ];
  candles[0].position.set(-3.4, 2.5, 5.4);
  candles[1].position.set(3.4, 2.5, 8.2);
  candles[2].position.set(-3.4, 2.5, 12.6);
  candles.forEach((c) => scene.add(c));
  const doorLight = new THREE.PointLight("#9fb4d8", 11, 18, 2);
  doorLight.position.set(0, 1.4, 17.4);
  scene.add(doorLight);

  // --- post: render small, dither, blow it back up ---
  const rt = new THREE.WebGLRenderTarget(2, 2, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: rt.texture },
      uRes: { value: new THREE.Vector2(1, 1) },
      uPal: { value: PAL.map(palVec) },
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: DITHER_FRAG,
  });
  const postMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
  postMesh.frustumCulled = false;   // it ignores the camera matrices; don't let three cull it
  postScene.add(postMesh);

  function resize() {
    const w = wrap.clientWidth, h = Math.round((w * 9) / 16);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const lw = Math.max(160, Math.round(w * 0.42)), lh = Math.round((lw * 9) / 16);
    rt.setSize(lw, lh);
    postMat.uniforms.uRes.value.set(lw, lh);
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(wrap);

  let raf = 0, frames = 0;
  const t0 = performance.now();
  const probe = new Uint8Array(4 * 64);

  // Read the 3D pass back before it reaches the dither. If this is black the
  // fault is the scene; if this is lit and the canvas is black, the fault is
  // the post shader. Two very different bugs, one measurement.
  function diagnose() {
    const w = rt.width, h = rt.height;
    let mean = 0, peak = 0;
    try {
      renderer.readRenderTargetPixels(rt, Math.floor(w / 2) - 4, Math.floor(h / 2) - 4, 8, 8, probe);
      for (let i = 0; i < probe.length; i += 4) {
        const l = (probe[i] + probe[i + 1] + probe[i + 2]) / 3;
        mean += l; peak = Math.max(peak, l);
      }
      mean /= probe.length / 4;
    } catch (e) {
      diag.textContent = "readback failed: " + e.message;
      return;
    }
    diag.textContent =
      `canvas ${renderer.domElement.width}x${renderer.domElement.height} · ` +
      `3D pass ${rt.width}x${rt.height} mean ${mean.toFixed(0)}/255 peak ${peak}/255 · ` +
      (mean < 2 ? "SCENE IS BLACK" : "scene is lit");
    if (mean < 2) diag.style.color = "#b0483f";
    else setTimeout(() => diag.classList.add("fade"), 2500);
  }

  function loop() {
    const t = (performance.now() - t0) / 1000;
    // candle flame is two sines and a stutter; nothing periodic enough to notice
    candles.forEach((c, i) => {
      c.intensity = BASE[i] *
        (0.74 + 0.2 * Math.sin(t * (2.3 + i * 0.7) + i) + 0.12 * Math.sin(t * (11 + i * 3)));
    });
    // the camera never quite holds still; it is breathing, or you are.
    // drift the aim point rather than the rotation, so it keeps facing the room
    camera.position.x = Math.sin(t * 0.17) * 0.16;
    camera.position.y = 1.62 + Math.sin(t * 0.23) * 0.045;
    camera.lookAt(Math.sin(t * 0.11) * 0.55, 1.45 + Math.sin(t * 0.19) * 0.09, 12);

    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    if (++frames === 8) diagnose();
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
    raf = requestAnimationFrame(loop);
  }
  loop();

  return {
    destroy: () => { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); },
  };
}
