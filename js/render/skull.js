// Morte. Hand-authored SVG: cranium, orbits, nasal aperture, a hinged jaw.
// Geometry only -- no drawn faces, nothing that needs draughtsmanship.
// The sockets carry the performance: they breathe, and they flare when he speaks.

export function makeSkull({ scale = 1, hue = "#d8a94e" } = {}) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 100 124");
  svg.setAttribute("class", "skull-svg");
  svg.style.width = 100 * scale + "px";
  const uid = "s" + Math.random().toString(36).slice(2, 8);

  svg.innerHTML = `
    <defs>
      <radialGradient id="${uid}-socket" cx="50%" cy="50%" r="50%">
        <stop offset="0%"   stop-color="${hue}" stop-opacity="0.95"/>
        <stop offset="45%"  stop-color="${hue}" stop-opacity="0.30"/>
        <stop offset="100%" stop-color="${hue}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${uid}-halo" cx="50%" cy="45%" r="55%">
        <stop offset="0%"   stop-color="${hue}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="${hue}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}-bone" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%"   stop-color="#e8e0cf"/>
        <stop offset="55%"  stop-color="#c3b9a4"/>
        <stop offset="100%" stop-color="#8e836e"/>
      </linearGradient>
    </defs>

    <ellipse cx="50" cy="56" rx="52" ry="54" fill="url(#${uid}-halo)"/>

    <g class="skull-body">
      <!-- cranium; the notch at upper left is the chip he never explains -->
      <path d="M50 6
               C 71 6, 87 21, 87 44
               C 87 57, 82 65, 78 71
               L 75 80 L 25 80 L 22 71
               C 18 65, 13 57, 13 44
               C 13 30, 20 18, 31 11
               L 26 20 L 34 15
               C 39 9, 44 6, 50 6 Z"
            fill="url(#${uid}-bone)"/>

      <!-- cheekbones, cut in rather than drawn -->
      <path d="M17 52 Q 24 62, 33 64 L 30 70 Q 20 66, 16 57 Z" fill="#00000022"/>
      <path d="M83 52 Q 76 62, 67 64 L 70 70 Q 80 66, 84 57 Z" fill="#00000022"/>

      <!-- old fracture across the right parietal -->
      <path d="M64 14 L 70 24 L 66 30 L 73 38" fill="none"
            stroke="#6d6353" stroke-width="1.1" stroke-linecap="round" opacity="0.75"/>

      <!-- orbits: dark wells first, then the light that lives in them -->
      <ellipse cx="33" cy="45" rx="13" ry="14" fill="#0d0b09"/>
      <ellipse cx="67" cy="45" rx="13" ry="14" fill="#0d0b09"/>
      <g class="skull-eyes">
        <ellipse cx="33" cy="45" rx="13" ry="14" fill="url(#${uid}-socket)"/>
        <ellipse cx="67" cy="45" rx="13" ry="14" fill="url(#${uid}-socket)"/>
        <circle cx="33" cy="45" r="3.4" fill="${hue}"/>
        <circle cx="67" cy="45" r="3.4" fill="${hue}"/>
      </g>

      <!-- nasal aperture -->
      <path d="M50 56 L 43 71 Q 50 75, 57 71 Z" fill="#0d0b09"/>

      <!-- upper teeth, cut straight into the maxilla -->
      <g fill="#0d0b09">
        <rect x="32" y="76" width="2.2" height="6" rx="0.6"/>
        <rect x="38" y="76" width="2.2" height="6" rx="0.6"/>
        <rect x="44" y="76" width="2.2" height="6" rx="0.6"/>
        <rect x="50" y="76" width="2.2" height="6" rx="0.6"/>
        <rect x="56" y="76" width="2.2" height="6" rx="0.6"/>
        <rect x="62" y="76" width="2.2" height="6" rx="0.6"/>
      </g>
    </g>

    <!-- mandible: its own group so it can hinge when he talks -->
    <g class="skull-jaw">
      <path d="M25 80 L 27 93 Q 50 106, 73 93 L 75 80 Z" fill="url(#${uid}-bone)"/>
      <g fill="#0d0b09">
        <rect x="34" y="82" width="2.2" height="5" rx="0.6"/>
        <rect x="40" y="83" width="2.2" height="5" rx="0.6"/>
        <rect x="46" y="84" width="2.2" height="5" rx="0.6"/>
        <rect x="52" y="84" width="2.2" height="5" rx="0.6"/>
        <rect x="58" y="83" width="2.2" height="5" rx="0.6"/>
      </g>
    </g>`;

  // he talks with his jaw and his sockets at once; both settle back to idle
  let talkTimer = null;
  svg.talk = (ms = 1400) => {
    svg.classList.add("talking");
    clearTimeout(talkTimer);
    talkTimer = setTimeout(() => svg.classList.remove("talking"), ms);
  };
  return svg;
}
