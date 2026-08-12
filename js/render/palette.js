// One palette, shared by the rooms and by Morte, so he belongs to the picture
// instead of floating in front of it. Five tones, and a grey twin for the end
// of a life. Everything that draws must quantise into exactly these.

export const PAL_LIVE = ["#0a0908", "#26221c", "#605845", "#b2a482", "#e8d096"];
export const PAL_GREY = ["#08090a", "#1e2124", "#4c5257", "#8e9599", "#c6cbcd"];

export const toRGB = (hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

// the same 4x4 ordered matrix the post shader computes procedurally
export const BAYER = [
  [0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5],
].map((r) => r.map((v) => (v + 0.5) / 16 - 0.5));
