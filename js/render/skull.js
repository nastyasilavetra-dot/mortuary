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
  function paint(t) {
    const talking = t < talkUntil;
    const bob = Math.sin(t / 900) * 1.6;
    const tilt = Math.sin(t / 1400) * 0.045;
    // the jaw hangs, and works when he talks
    const jaw = talking ? 2.2 + Math.abs(Math.sin(t / 90)) * 3.4 : 1.0;
    // sockets breathe slowly, and burn when he speaks
    const glow = talking
      ? 0.86 + 0.14 * Math.sin(t / 70)
      : 0.62 + 0.16 * Math.sin(t / 1100);

    bx.clearRect(0, 0, W, H);
    bx.save();
    bx.translate(W / 2, H / 2 + bob);
    bx.rotate(tilt);
    bx.translate(-W / 2, -H / 2);

    // bone, lit from the upper left
    const g = bx.createRadialGradient(22, 16, 2, 34, 44, 54);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.45, "#b9b9b9");
    g.addColorStop(1, "#3a3a3a");

    // --- mandible first, so the cranium overlaps it ---
    bx.fillStyle = g;
    bx.beginPath();
    bx.moveTo(15, 54 + jaw * 0.2);
    bx.lineTo(18, 70 + jaw);
    bx.quadraticCurveTo(36, 82 + jaw * 1.5, 54, 70 + jaw);
    bx.lineTo(57, 54 + jaw * 0.2);
    bx.closePath();
    bx.fill();

    // lower teeth
    bx.fillStyle = "#101010";
    for (let i = 0; i < 5; i++) bx.fillRect(24 + i * 5.2, 57 + jaw * 0.55, 1.8, 4);

    // --- cranium ---
    bx.fillStyle = g;
    bx.beginPath();
    bx.moveTo(36, 4);
    bx.bezierCurveTo(56, 4, 64, 18, 64, 33);
    bx.bezierCurveTo(64, 43, 60, 48, 58, 56);
    bx.lineTo(14, 56);
    bx.bezierCurveTo(12, 48, 8, 43, 8, 33);
    bx.bezierCurveTo(8, 22, 14, 11, 22, 7);
    bx.closePath();
    bx.fill();

    // the chip he never explains: a bite taken out of the upper left
    bx.globalCompositeOperation = "destination-out";
    bx.beginPath();
    bx.moveTo(13, 16); bx.lineTo(24, 9); bx.lineTo(19, 22);
    bx.closePath(); bx.fill();
    bx.globalCompositeOperation = "source-over";

    // cheek hollows, cut in with shadow rather than drawn with a line
    bx.fillStyle = "rgba(0,0,0,0.42)";
    bx.beginPath(); bx.moveTo(9, 38); bx.quadraticCurveTo(16, 48, 24, 50);
    bx.lineTo(21, 56); bx.quadraticCurveTo(10, 50, 8, 42); bx.closePath(); bx.fill();
    bx.beginPath(); bx.moveTo(63, 38); bx.quadraticCurveTo(56, 48, 48, 50);
    bx.lineTo(51, 56); bx.quadraticCurveTo(62, 50, 64, 42); bx.closePath(); bx.fill();

    // orbits: wells first
    bx.fillStyle = "#080808";
    bx.beginPath(); bx.ellipse(24, 33, 9.5, 10.5, 0, 0, 7); bx.fill();
    bx.beginPath(); bx.ellipse(48, 33, 9.5, 10.5, 0, 0, 7); bx.fill();

    // then the light that lives in them
    for (const cx of [24, 48]) {
      const sg = bx.createRadialGradient(cx, 33, 0.5, cx, 33, 10);
      sg.addColorStop(0, `rgba(255,255,255,${glow})`);
      sg.addColorStop(0.4, `rgba(200,200,200,${glow * 0.34})`);
      sg.addColorStop(1, "rgba(0,0,0,0)");
      bx.fillStyle = sg;
      bx.beginPath(); bx.ellipse(cx, 33, 9.5, 10.5, 0, 0, 7); bx.fill();
    }

    // nasal aperture
    bx.fillStyle = "#080808";
    bx.beginPath();
    bx.moveTo(36, 40); bx.lineTo(30, 52); bx.quadraticCurveTo(36, 55, 42, 52);
    bx.closePath(); bx.fill();

    // upper teeth, cut into the maxilla
    for (let i = 0; i < 6; i++) bx.fillRect(21 + i * 5.2, 50, 1.9, 6);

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
