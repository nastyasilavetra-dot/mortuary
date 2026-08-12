// Morte, drawn the same way the rooms are: geometry, one light from the upper
// left, then quantised through the shared five-tone palette with the same 4x4
// ordered dither. He is painted in luminance first and only given colour at the
// very end, exactly like the post pass -- which is what makes him sit in the
// picture instead of on top of it.

import { PAL_LIVE, PAL_GREY, toRGB, BAYER } from "./palette.js";

const W = 72, H = 92;            // internal resolution; upscaled hard-edged
const LIVE = PAL_LIVE.map(toRGB);
const GREY = PAL_GREY.map(toRGB);

export function makeSkull({ scale = 1 } = {}) {
  const wrap = document.createElement("div");
  wrap.className = "skull";

  const view = document.createElement("canvas");
  view.width = W; view.height = H;
  view.style.width = Math.round(W * 1.55 * scale) + "px";
  view.className = "skull-canvas";
  wrap.appendChild(view);

  const buf = document.createElement("canvas");
  buf.width = W; buf.height = H;
  const bx = buf.getContext("2d", { willReadFrequently: true });
  const vx = view.getContext("2d");

  let talkUntil = 0, mood = 0, raf = 0;

  // --- the drawing, in luminance only ---
  // Morte is not a horror skull. He is a wide, cheerful, slightly squashed
  // cranium with real bulging EYES in the sockets and an enormous grin, and the
  // eyes are the entire character: they widen, they slide sideways, they judge.
  function paint(t) {
    const talking = t < talkUntil;
    const bob = Math.sin(t / 900) * 1.8;
    const tilt = Math.sin(t / 1400) * 0.05;
    // the jaw hangs well clear of the upper teeth even at rest -- he is always
    // about to say something, and a closed mouth reads as clenched
    const jaw = talking ? 9.0 + Math.abs(Math.sin(t / 95)) * 7.0 : 6.5 + Math.sin(t / 1700) * 1.1;
    // the eyes wander when idle and lock forward when he speaks
    const px = talking ? Math.sin(t / 120) * 0.8 : Math.sin(t / 2300) * 2.4;
    const py = talking ? -0.4 : Math.sin(t / 3100) * 1.5;
    const wide = talking ? 1.12 : 1.0;

    bx.clearRect(0, 0, W, H);
    bx.save();
    bx.translate(W / 2, H / 2 + bob);
    bx.rotate(tilt);
    bx.translate(-W / 2, -H / 2);

    // bone, lit from the upper left
    const g = bx.createRadialGradient(20, 12, 2, 34, 40, 56);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.42, "#c2c2c2");
    g.addColorStop(1, "#454545");

    // --- cranium: wide, domed, a bit squashed ---
    bx.fillStyle = g;
    bx.beginPath();
    bx.moveTo(36, 3);
    bx.bezierCurveTo(58, 3, 67, 16, 67, 30);
    bx.bezierCurveTo(67, 40, 62, 45, 59, 52);
    bx.lineTo(13, 52);
    bx.bezierCurveTo(10, 45, 5, 40, 5, 30);
    bx.bezierCurveTo(5, 16, 14, 3, 36, 3);
    bx.closePath();
    bx.fill();

    // the chip he never explains
    bx.globalCompositeOperation = "destination-out";
    bx.beginPath();
    bx.moveTo(9, 20); bx.lineTo(20, 7); bx.lineTo(17, 24);
    bx.closePath(); bx.fill();
    bx.globalCompositeOperation = "source-over";

    // cheekbones, cut with shadow
    bx.fillStyle = "rgba(0,0,0,0.4)";
    bx.beginPath(); bx.moveTo(6, 34); bx.quadraticCurveTo(13, 46, 22, 48);
    bx.lineTo(20, 52); bx.quadraticCurveTo(7, 46, 5, 38); bx.closePath(); bx.fill();
    bx.beginPath(); bx.moveTo(66, 34); bx.quadraticCurveTo(59, 46, 50, 48);
    bx.lineTo(52, 52); bx.quadraticCurveTo(65, 46, 67, 38); bx.closePath(); bx.fill();

    // --- the eyes. Sockets, then eyeballs sitting proud of them. ---
    for (const [cx, sx] of [[23, -1], [49, 1]]) {
      bx.fillStyle = "#0a0a0a";
      bx.beginPath(); bx.ellipse(cx, 30, 11, 11.5, 0, 0, 7); bx.fill();

      // the eyeball itself, lit from the same upper left
      const eg = bx.createRadialGradient(cx - 3, 26, 0.5, cx, 30, 11);
      eg.addColorStop(0, "#ffffff");
      eg.addColorStop(0.55, "#dedede");
      eg.addColorStop(1, "#8a8a8a");
      bx.fillStyle = eg;
      bx.beginPath(); bx.ellipse(cx + px * 0.25, 30 + py * 0.25, 8.6 * wide, 9.2 * wide, 0, 0, 7); bx.fill();

      // pupil, and the glint that makes it alive
      bx.fillStyle = "#080808";
      bx.beginPath(); bx.ellipse(cx + px, 30 + py, 3.4, 3.7, 0, 0, 7); bx.fill();
      bx.fillStyle = "rgba(255,255,255,0.95)";
      bx.beginPath(); bx.ellipse(cx + px - 1.5, 30 + py - 1.6, 1.15, 1.15, 0, 0, 7); bx.fill();

      // a lid of bone over the top, so the eye reads as set INTO the skull
      bx.fillStyle = "rgba(0,0,0,0.34)";
      bx.beginPath(); bx.ellipse(cx, 22.5, 11, 4.5, 0, 0, 7); bx.fill();
      void sx;
    }

    // nasal aperture: small, high, a lopsided heart
    bx.fillStyle = "#0a0a0a";
    bx.beginPath();
    bx.moveTo(36, 36); bx.lineTo(31.5, 46); bx.quadraticCurveTo(36, 48.5, 40.5, 46);
    bx.closePath(); bx.fill();

    // big square upper teeth, the grin's top row
    bx.fillStyle = "#e2e2e2";
    for (let i = 0; i < 6; i++) bx.fillRect(20.5 + i * 5.4, 45.5, 4.2, 5.2);
    bx.fillStyle = "rgba(0,0,0,0.55)";
    for (let i = 1; i < 6; i++) bx.fillRect(20.2 + i * 5.4, 45.5, 0.7, 5.2);

    // The mouth and mandible go on LAST. Drawing them first meant the cranium
    // painted straight over the gap and the two rows of teeth met -- which read
    // as a clenched jaw no matter how far the mandible had actually dropped.
    bx.fillStyle = "#090909";
    bx.beginPath();
    bx.moveTo(19, 50);
    bx.lineTo(53, 50);
    bx.quadraticCurveTo(36, 58 + jaw * 1.1, 19, 50);
    bx.closePath(); bx.fill();
    bx.fillRect(19, 49.5, 34, 3 + jaw * 0.7);

    bx.fillStyle = g;
    bx.beginPath();
    bx.moveTo(14, 50 + jaw * 0.45);
    bx.lineTo(16, 61 + jaw);
    bx.quadraticCurveTo(36, 73 + jaw * 1.3, 56, 61 + jaw);
    bx.lineTo(58, 50 + jaw * 0.45);
    bx.quadraticCurveTo(36, 56 + jaw * 0.75, 14, 50 + jaw * 0.45);
    bx.closePath();
    bx.fill();

    // big square lower teeth, riding the mandible down
    bx.fillStyle = "#d8d8d8";
    for (let i = 0; i < 6; i++) bx.fillRect(20.5 + i * 5.4, 51.5 + jaw * 0.62, 4.2, 4.4);
    bx.fillStyle = "rgba(0,0,0,0.5)";
    for (let i = 1; i < 6; i++) bx.fillRect(20.2 + i * 5.4, 51.5 + jaw * 0.62, 0.7, 4.4);

    bx.restore();
  }

  // --- quantise into the shared palette, exactly as the post pass does ---
  function dither() {
    const img = bx.getImageData(0, 0, W, H);
    const d = img.data;
    const pal = mood > 0.5 ? GREY : LIVE;
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const o = (j * W + i) * 4;
        if (d[o + 3] < 40) { d[o + 3] = 0; continue; }   // outside the bone
        const lum = (d[o] * 0.31 + d[o + 1] * 0.55 + d[o + 2] * 0.14) / 255;
        let idx = Math.round((lum + BAYER[j & 3][i & 3] * 0.30) * 4);
        idx = idx < 0 ? 0 : idx > 4 ? 4 : idx;
        const c = pal[idx];
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
      }
    }
    vx.putImageData(img, 0, 0);
  }

  function loop() {
    const t = performance.now();
    paint(t);
    dither();
    raf = requestAnimationFrame(loop);
  }
  loop();

  wrap.talk = (ms = 1400) => { talkUntil = performance.now() + ms; };
  wrap.setMood = (m) => { mood = m; };
  wrap.destroy = () => cancelAnimationFrame(raf);
  return wrap;
}
