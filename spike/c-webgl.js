// DIRECTION C -- low-poly WebGL, dithered in a post pass.
//
// The Mortuary really is boxes and arches, so the geometry is built from
// primitives with flat shading, lit by three guttering candles and a cold
// spill from the doorway, drowned in fog. The whole frame is then rendered at
// 42% resolution and pushed through an ordered dither into four tones -- which
// is what keeps it from looking like a cheap 3D scene and makes it look printed.

import * as THREE from "../vendor/three.module.min.js";

const PAL = ["#0a0908", "#26221c", "#605845", "#b2a482", "#e8d096"];

const DITHER_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uRes;
  uniform vec3 uPal[5];
  varying vec2 vUv;

  // procedural 4x4 ordered dither -- no array indexing, no texture
  float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

  void main() {
    vec3 src = texture2D(tDiffuse, vUv).rgb;
    float lum = dot(src, vec3(0.31, 0.55, 0.14));
    lum = pow(lum, 0.85);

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

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(1);
  wrap.appendChild(renderer.domElement);
  renderer.domElement.className = "scene-canvas";

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a0908");
  scene.fog = new THREE.FogExp2("#0a0908", 0.085);

  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 60);
  camera.position.set(0, 1.62, 0.6);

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
  const candles = [
    new THREE.PointLight("#ffb968", 9, 13, 2),
    new THREE.PointLight("#ffb968", 8, 12, 2),
    new THREE.PointLight("#ffb968", 6, 11, 2),
  ];
  candles[0].position.set(-3.4, 2.5, 5.4);
  candles[1].position.set(3.4, 2.5, 8.2);
  candles[2].position.set(-3.4, 2.5, 12.6);
  candles.forEach((c) => scene.add(c));
  const doorLight = new THREE.PointLight("#9fb4d8", 7, 16, 2);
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
      uPal: { value: PAL.map((c) => new THREE.Color(c)) },
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: DITHER_FRAG,
  });
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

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

  let raf = 0;
  const t0 = performance.now();
  function loop() {
    const t = (performance.now() - t0) / 1000;
    // candle flame is two sines and a stutter; nothing periodic enough to notice
    candles.forEach((c, i) => {
      c.intensity = (i === 0 ? 9 : i === 1 ? 8 : 6) *
        (0.74 + 0.2 * Math.sin(t * (2.3 + i * 0.7) + i) + 0.12 * Math.sin(t * (11 + i * 3)));
    });
    // the camera never quite holds still; it is breathing, or you are
    camera.position.x = Math.sin(t * 0.17) * 0.16;
    camera.position.y = 1.62 + Math.sin(t * 0.23) * 0.045;
    camera.rotation.y = Math.sin(t * 0.11) * 0.022;

    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
    raf = requestAnimationFrame(loop);
  }
  loop();

  return {
    destroy: () => { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); },
  };
}
