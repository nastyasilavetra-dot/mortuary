// The Mortuary, rendered. Low-poly geometry from primitives, a few guttering
// candles, heavy fog, and an ordered dither over the whole frame.
//
// The contract with the game is deliberately narrow -- enter / beat / setMood
// and nothing else. The renderer never reads engine state and the engine never
// knows this file exists, so the loop can keep changing underneath the art.

import * as THREE from "../../vendor/three.module.min.js";
import { buildRoom } from "./rooms.js";
import { PAL_LIVE, PAL_GREY } from "./palette.js";

// Screen-literal values. NOT THREE.Color: colour management would treat these
// as sRGB and hand back linear, and the post pass writes straight to the
// framebuffer with no re-encoding, so every tone would arrive crushed.
const hexVec = (hex) => new THREE.Vector3(
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255
);
const PAL_LIVE_V = PAL_LIVE.map(hexVec);
const PAL_GREY_V = PAL_GREY.map(hexVec);

const FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uRes;
  uniform vec3 uPal[5];
  uniform vec3 uGreyPal[5];
  uniform float uGrey;    // 0 alive .. 1 the grey pouring in
  uniform float uFade;    // 1 = black, for cuts between rooms
  uniform float uFlare;   // brief warmth when something happens
  uniform float uLift;    // shadow lift; see the note in main()
  varying vec2 vUv;

  float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

  void main() {
    // the target holds linear light; step it into display space or the whole
    // perceptual middle of the image collapses into the darkest tone
    vec3 src = pow(texture2D(tDiffuse, vUv).rgb, vec3(0.4545));
    float lum = dot(src, vec3(0.31, 0.55, 0.14)) * (1.0 + uFlare * 0.5);

    // Lit stone lands around 0.2 here, and a five-tone quantiser rounds that
    // straight down into near-black -- so the whole middle of the picture (all
    // the pipework, the machines, the cages) disappeared and only the emissive
    // props survived, reading as glowing cubes floating in the dark. This lift
    // fills the mid-tones. It is the difference between "unlit" and "dim".
    lum = pow(clamp(lum, 0.0, 1.0), uLift);

    // As a life runs out the edges close first. While it is alive this must
    // stay nearly invisible -- a strong vignette at full health just reads as
    // "the room is unlit" and costs legibility everywhere.
    float r = distance(vUv, vec2(0.5, 0.52)) * 1.42;
    float v = smoothstep(0.72 - uGrey * 0.42, 1.42 - uGrey * 0.62, r);
    lum *= 1.0 - v * (0.5 + 0.5 * uGrey);

    float d = (bayer4(vUv * uRes) - 0.5) * 0.30;
    float i = floor(clamp(lum + d, 0.0, 1.0) * 4.0 + 0.5);

    vec3 warm = uPal[0]; vec3 cold = uGreyPal[0];
    warm = mix(warm, uPal[1], step(0.5, i));   cold = mix(cold, uGreyPal[1], step(0.5, i));
    warm = mix(warm, uPal[2], step(1.5, i));   cold = mix(cold, uGreyPal[2], step(1.5, i));
    warm = mix(warm, uPal[3], step(2.5, i));   cold = mix(cold, uGreyPal[3], step(2.5, i));
    warm = mix(warm, uPal[4], step(3.5, i));   cold = mix(cold, uGreyPal[4], step(3.5, i));

    vec3 col = mix(warm, cold, uGrey);
    // the doorway's coldness has to survive quantisation to still read as elsewhere
    float cool = clamp((src.b - src.r) * 3.0, 0.0, 1.0);
    col = mix(col, col * vec3(0.86, 0.95, 1.18), cool * 0.7 * (1.0 - uGrey));
    gl_FragColor = vec4(col * (1.0 - uFade), 1.0);
  }`;

export function createRenderer(mount) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(1);
  renderer.domElement.className = "stage-canvas";
  mount.appendChild(renderer.domElement);
  renderer.debug.onShaderError = (gl, prog, vs, fs) =>
    console.error("shader:", gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a0908");
  scene.fog = new THREE.FogExp2("#0a0908", 0.085);

  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 80);
  const ambient = new THREE.AmbientLight("#2a2620", 1.1);
  scene.add(ambient);

  // --- shared materials & geometry, built once ---
  const mat = {
    stone: new THREE.MeshLambertMaterial({ color: "#6b6250", flatShading: true }),
    slab: new THREE.MeshLambertMaterial({ color: "#8a8070", flatShading: true }),
    cloth: new THREE.MeshLambertMaterial({ color: "#b8ad97", flatShading: true }),
    // Nothing here casts a shadow, so anything sitting inside a recess is lit as
    // though it were out in the open. Cloth in a niche gets a darker material to
    // fake the shade the stone around it should be throwing on it.
    // It must still be clearly PALER than stone (#6b6250) or the body vanishes
    // into the wall it lies in -- the first version was #6f6857, four points off
    // the stone, and was therefore invisible however well it was placed.
    clothDim: new THREE.MeshLambertMaterial({ color: "#9c937c", flatShading: true }),
    iron: new THREE.MeshLambertMaterial({ color: "#3b3a38", flatShading: true }),
    wood: new THREE.MeshLambertMaterial({ color: "#5a4632", flatShading: true }),
    bronze: new THREE.MeshLambertMaterial({ color: "#7d6a3c", flatShading: true }),
    brass: new THREE.MeshLambertMaterial({ color: "#9c7f42", flatShading: true }),
    rust: new THREE.MeshLambertMaterial({ color: "#5e4130", flatShading: true }),
    pale: new THREE.MeshLambertMaterial({ color: "#9aa39a", flatShading: true }),
    dark: new THREE.MeshLambertMaterial({ color: "#241f1a", flatShading: true }),
    // Emissive: these carry their own light and so survive any distance, fog or
    // falloff. Lamp globes, lit windows and the far side of the city need this --
    // a point light alone cannot make the thing itself look like it is shining.
    glow: new THREE.MeshLambertMaterial({ color: "#000000", emissive: "#f0d8a0", emissiveIntensity: 1 }),
    glowCold: new THREE.MeshLambertMaterial({ color: "#000000", emissive: "#b9cbe8", emissiveIntensity: 1 }),
    // Dimmer emissives for things that should read as *marks on a surface*
    // rather than as lights: glyph-bands and motes. At full brightness they hit
    // the top palette tone and float free of everything around them.
    // tuned to land one tone above lit stone and one below the lamps, so they
    // read as marks on a surface rather than as lights floating free of it
    glowSoft: new THREE.MeshLambertMaterial({ color: "#000000", emissive: "#a89058", emissiveIntensity: 1 }),
    glowSoftCold: new THREE.MeshLambertMaterial({ color: "#000000", emissive: "#7d90ad", emissiveIntensity: 1 }),
  };
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const shroudGeo = new THREE.SphereGeometry(1, 9, 6);
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 8);

  // --- room group, swapped wholesale on entry ---
  let room = new THREE.Group();
  scene.add(room);
  let candles = [];   // { light, base, phase }

  const kit = {
    THREE,
    mat,
    box(w, h, d, x, y, z, m = mat.stone) {
      const mesh = new THREE.Mesh(unitBox, m);
      mesh.scale.set(w, h, d);
      mesh.position.set(x, y, z);
      room.add(mesh);
      return mesh;
    },
    blob(rx, ry, rz, x, y, z, m = mat.cloth, rot = 0) {
      const mesh = new THREE.Mesh(shroudGeo, m);
      mesh.scale.set(rx, ry, rz);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rot;
      room.add(mesh);
      return mesh;
    },
    cyl(r, h, x, y, z, m = mat.pale) {
      const mesh = new THREE.Mesh(cylGeo, m);
      mesh.scale.set(r, h, r);
      mesh.position.set(x, y, z);
      room.add(mesh);
      return mesh;
    },
    // many identical things (plaques, niches, gate bars) in one draw call
    many(geoScale, m, transforms) {
      const inst = new THREE.InstancedMesh(unitBox, m, transforms.length);
      const mtx = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const s = new THREE.Vector3(...geoScale);
      transforms.forEach((t, i) => {
        q.setFromEuler(new THREE.Euler(0, t[3] || 0, 0));
        mtx.compose(new THREE.Vector3(t[0], t[1], t[2]), q, s);
        inst.setMatrixAt(i, mtx);
      });
      inst.instanceMatrix.needsUpdate = true;
      room.add(inst);
      return inst;
    },
    // range matters as much as intensity: a light is hard-cut to nothing past
    // its distance, which is fine indoors and useless on a street
    candle(x, y, z, base = 13, range = 15) {
      const light = new THREE.PointLight("#ffb968", base, range, 2);
      light.position.set(x, y, z);
      room.add(light);
      candles.push({ light, base, phase: Math.random() * 9 });
      return light;
    },
    cold(x, y, z, base = 11, range = 20) {
      const light = new THREE.PointLight("#9fb4d8", base, range, 2);
      light.position.set(x, y, z);
      room.add(light);
      return light;
    },
    camera(px, py, pz, lx, ly, lz) {
      camBase.set(px, py, pz);
      camera.position.set(px, py, pz);
      kit._look.set(lx, ly, lz);
      camera.lookAt(kit._look);
    },
    // How much the viewpoint breathes. A fixed global amount reads as motion in
    // a cramped room and as nothing at all in a long one, because what you see
    // is parallax against the nearest thing -- so each room asks for its own.
    drift(pos, look) { kit._drift.pos = pos; kit._drift.look = look; },
    _drift: { pos: 0.16, look: 0.55 },
    fog(density) { scene.fog.density = density; },
    ambient(intensity) { ambient.intensity = intensity; },
    _look: new THREE.Vector3(0, 1.5, 10),
  };
  const camBase = new THREE.Vector3(0, 1.62, 0.6);
  const lookDrift = new THREE.Vector3();

  // --- post pass ---
  const rt = new THREE.WebGLRenderTarget(2, 2, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
  });
  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    tDiffuse: { value: rt.texture },
    uRes: { value: new THREE.Vector2(1, 1) },
    uPal: { value: PAL_LIVE_V },
    uGreyPal: { value: PAL_GREY_V },
    uGrey: { value: 0 },
    uFade: { value: 1 },
    uFlare: { value: 0 },
    // 0.7 is the knee: low enough that pipework and lit stone separate into the
    // mid-tone instead of both collapsing to "dark", high enough that true
    // shadow still dithers down to black. Checked against a table of the actual
    // surface luminances in these rooms rather than guessed.
    uLift: { value: 0.7 },
  };
  const postMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: FRAG,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
  quad.frustumCulled = false;   // it ignores the camera matrices entirely
  postScene.add(quad);

  function resize() {
    const w = mount.clientWidth || 1, h = mount.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const lw = Math.max(180, Math.round(w * 0.42)), lh = Math.max(100, Math.round(h * 0.42));
    rt.setSize(lw, lh);
    uniforms.uRes.value.set(lw, lh);
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(mount);

  // --- animated state ---
  let moodTarget = 0, fadeTarget = 0, flare = 0;
  let raf = 0, last = performance.now();
  const t0 = last;

  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;

    for (const c of candles) {
      c.light.intensity = c.base *
        (0.74 + 0.2 * Math.sin(t * 2.3 + c.phase) + 0.12 * Math.sin(t * 11 + c.phase * 3)) *
        (1 - uniforms.uGrey.value * 0.55);
    }

    // the camera never quite holds still; it is breathing, or you are.
    // drift is applied to the room's declared base, never accumulated onto
    // itself, or the viewpoint would slowly wander out of the room
    const dp = kit._drift.pos, dl = kit._drift.look;
    camera.position.x = camBase.x + Math.sin(t * 0.17) * dp;
    camera.position.y = camBase.y + Math.sin(t * 0.23) * dp * 0.3;
    camera.position.z = camBase.z + Math.sin(t * 0.13) * dp * 0.45;
    lookDrift.set(
      kit._look.x + Math.sin(t * 0.11) * dl,
      kit._look.y + Math.sin(t * 0.19) * dl * 0.16,
      kit._look.z
    );
    camera.lookAt(lookDrift);

    uniforms.uGrey.value += (moodTarget - uniforms.uGrey.value) * Math.min(1, dt * 1.6);
    uniforms.uFade.value += (fadeTarget - uniforms.uFade.value) * Math.min(1, dt * 5.0);
    flare += (0 - flare) * Math.min(1, dt * 2.4);
    uniforms.uFlare.value = flare;

    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
    raf = requestAnimationFrame(frame);
  }
  frame();

  return {
    // --- the entire public surface ---
    enter(roomId, state = {}) {
      fadeTarget = 1;
      setTimeout(() => {
        room.traverse((o) => {
          if (o.geometry && o.geometry !== unitBox && o.geometry !== shroudGeo && o.geometry !== cylGeo) o.geometry.dispose();
        });
        scene.remove(room);
        room = new THREE.Group();
        scene.add(room);
        candles = [];
        buildRoom(roomId, kit, state);
        fadeTarget = 0;
      }, 190);
    },
    beat(kind) {
      if (kind === "say" || kind === "morte") flare = 0.5;
      else if (kind === "tattoo") flare = 1.1;
      else if (kind === "act") flare = 0.2;
    },
    // 0 = fresh, 1 = the grey has arrived
    setMood(t) { moodTarget = Math.max(0, Math.min(1, t)); },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      rt.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    },
  };
}
