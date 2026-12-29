/** Monsters & Aliens board: original SVG creatures with kid-askable traits. */

const COLORS = {
  red: { fill: "#ff5a5a", dark: "#c62828", light: "#ff8a80" },
  orange: { fill: "#ff9f1a", dark: "#ef6c00", light: "#ffcc80" },
  yellow: { fill: "#ffd93d", dark: "#f9a825", light: "#fff59d" },
  green: { fill: "#3ddc84", dark: "#2e7d32", light: "#b9f6ca" },
  blue: { fill: "#4dabf7", dark: "#1565c0", light: "#90caf9" },
  purple: { fill: "#b197fc", dark: "#6a1b9a", light: "#e1bee7" },
  pink: { fill: "#ff8cc8", dark: "#c2185b", light: "#f8bbd0" },
  teal: { fill: "#20c997", dark: "#00796b", light: "#a7ffeb" },
  brown: { fill: "#c48a4a", dark: "#6d4c41", light: "#ffe0b2" },
};

function m(id, name, traits) {
  return { id, name, traits };
}

export const monstersBoard = {
  id: "monsters",
  codePrefix: "M",
  title: "Monsters & Aliens",
  blurb: "Silly monsters and aliens with colors, eyes, horns, and more.",
  boardSize: 24,
  questionIdeas: [
    "Is it red / blue / green / yellow?",
    "Does it have one eye? Two eyes? Three or more?",
    "Does it have horns? Antennae? Wings?",
    "Does it have tentacles, or arms?",
    "Does it have fangs or sharp teeth?",
    "Does it have spots or stripes?",
    "Is it wearing a hat? Glasses?",
    "Is its tongue sticking out?",
    "Is it furry?",
    "Does it look happy, or grumpy?",
  ],
  pool: [
    m("blorbo", "Blorbo", { color: "green", eyes: 2, horns: true, antennae: false, tentacles: false, fangs: true, spots: true, stripes: false, hat: false, glasses: false, tongue: false, wings: false, fur: true, happy: true }),
    m("zibzab", "Zibzab", { color: "purple", eyes: 1, horns: false, antennae: true, tentacles: true, fangs: false, spots: false, stripes: true, hat: false, glasses: true, tongue: false, wings: false, fur: false, happy: false }),
    m("gloopy", "Gloopy", { color: "teal", eyes: 3, horns: false, antennae: false, tentacles: true, fangs: true, spots: true, stripes: false, hat: false, glasses: false, tongue: true, wings: false, fur: false, happy: true }),
    m("nibbit", "Nibbit", { color: "orange", eyes: 2, horns: true, antennae: false, tentacles: false, fangs: true, spots: false, stripes: false, hat: true, glasses: false, tongue: false, wings: false, fur: true, happy: false }),
    m("wuzzle", "Wuzzle", { color: "pink", eyes: 2, horns: false, antennae: true, tentacles: false, fangs: false, spots: true, stripes: false, hat: false, glasses: false, tongue: true, wings: true, fur: true, happy: true }),
    m("fizzgig", "Fizzgig", { color: "yellow", eyes: 4, horns: false, antennae: false, tentacles: false, fangs: true, spots: false, stripes: true, hat: false, glasses: true, tongue: false, wings: false, fur: true, happy: false }),
    m("momo", "Momo", { color: "red", eyes: 2, horns: false, antennae: false, tentacles: false, fangs: false, spots: true, stripes: false, hat: true, glasses: false, tongue: false, wings: true, fur: false, happy: true }),
    m("pippin", "Pippin", { color: "blue", eyes: 1, horns: true, antennae: true, tentacles: false, fangs: false, spots: false, stripes: false, hat: false, glasses: false, tongue: false, wings: false, fur: false, happy: true }),
    m("snorkel", "Snorkel", { color: "teal", eyes: 2, horns: false, antennae: false, tentacles: true, fangs: false, spots: false, stripes: true, hat: true, glasses: false, tongue: true, wings: false, fur: false, happy: false }),
    m("luma", "Luma", { color: "yellow", eyes: 3, horns: false, antennae: true, tentacles: false, fangs: false, spots: true, stripes: false, hat: false, glasses: false, tongue: false, wings: true, fur: false, happy: true }),
    m("gribble", "Gribble", { color: "green", eyes: 2, horns: true, antennae: false, tentacles: false, fangs: true, spots: false, stripes: true, hat: false, glasses: false, tongue: false, wings: false, fur: true, happy: false }),
    m("tiko", "Tiko", { color: "orange", eyes: 1, horns: false, antennae: false, tentacles: true, fangs: true, spots: true, stripes: false, hat: false, glasses: true, tongue: false, wings: false, fur: false, happy: true }),
    m("zorp", "Zorp", { color: "purple", eyes: 3, horns: true, antennae: true, tentacles: false, fangs: false, spots: false, stripes: false, hat: false, glasses: false, tongue: true, wings: true, fur: false, happy: false }),
    m("noodles", "Noodles", { color: "pink", eyes: 2, horns: false, antennae: false, tentacles: true, fangs: false, spots: false, stripes: false, hat: true, glasses: false, tongue: false, wings: false, fur: false, happy: true }),
    m("bloop", "Bloop", { color: "blue", eyes: 2, horns: false, antennae: true, tentacles: true, fangs: false, spots: true, stripes: false, hat: false, glasses: false, tongue: true, wings: false, fur: false, happy: true }),
    m("crinkle", "Crinkle", { color: "red", eyes: 4, horns: true, antennae: false, tentacles: false, fangs: true, spots: false, stripes: true, hat: false, glasses: false, tongue: false, wings: false, fur: true, happy: false }),
    m("doodle", "Doodle", { color: "yellow", eyes: 2, horns: false, antennae: false, tentacles: false, fangs: false, spots: true, stripes: false, hat: false, glasses: true, tongue: false, wings: true, fur: true, happy: true }),
    m("ember", "Ember", { color: "orange", eyes: 3, horns: true, antennae: false, tentacles: false, fangs: true, spots: false, stripes: false, hat: false, glasses: false, tongue: true, wings: true, fur: false, happy: false }),
    m("floof", "Floof", { color: "pink", eyes: 2, horns: false, antennae: false, tentacles: false, fangs: false, spots: false, stripes: false, hat: true, glasses: false, tongue: false, wings: false, fur: true, happy: true }),
    m("gizmo", "Gizmo", { color: "teal", eyes: 1, horns: false, antennae: true, tentacles: false, fangs: true, spots: false, stripes: true, hat: false, glasses: true, tongue: false, wings: false, fur: false, happy: false }),
    m("hooty", "Hooty", { color: "brown", eyes: 2, horns: false, antennae: false, tentacles: false, fangs: false, spots: true, stripes: false, hat: false, glasses: false, tongue: false, wings: true, fur: true, happy: true }),
    m("inkling", "Inkling", { color: "purple", eyes: 2, horns: false, antennae: false, tentacles: true, fangs: true, spots: false, stripes: false, hat: true, glasses: false, tongue: true, wings: false, fur: false, happy: false }),
    m("jelly", "Jelly", { color: "blue", eyes: 3, horns: false, antennae: false, tentacles: true, fangs: false, spots: true, stripes: false, hat: false, glasses: false, tongue: false, wings: false, fur: false, happy: true }),
    m("kip", "Kip", { color: "green", eyes: 1, horns: true, antennae: false, tentacles: false, fangs: false, spots: false, stripes: false, hat: false, glasses: false, tongue: true, wings: false, fur: true, happy: true }),
    m("lurky", "Lurky", { color: "red", eyes: 2, horns: true, antennae: false, tentacles: false, fangs: true, spots: false, stripes: false, hat: false, glasses: true, tongue: false, wings: false, fur: false, happy: false }),
    m("munch", "Munch", { color: "orange", eyes: 2, horns: false, antennae: false, tentacles: false, fangs: true, spots: true, stripes: false, hat: false, glasses: false, tongue: true, wings: false, fur: true, happy: true }),
    m("niblet", "Niblet", { color: "yellow", eyes: 1, horns: false, antennae: true, tentacles: false, fangs: true, spots: false, stripes: false, hat: true, glasses: false, tongue: false, wings: false, fur: false, happy: false }),
    m("ollie", "Ollie", { color: "blue", eyes: 2, horns: false, antennae: false, tentacles: false, fangs: false, spots: false, stripes: true, hat: false, glasses: false, tongue: false, wings: true, fur: false, happy: true }),
    m("puddle", "Puddle", { color: "teal", eyes: 2, horns: false, antennae: false, tentacles: true, fangs: false, spots: true, stripes: false, hat: false, glasses: true, tongue: false, wings: false, fur: false, happy: true }),
    m("quirk", "Quirk", { color: "purple", eyes: 4, horns: false, antennae: true, tentacles: false, fangs: false, spots: false, stripes: true, hat: false, glasses: false, tongue: true, wings: false, fur: true, happy: false }),
    m("rumble", "Rumble", { color: "red", eyes: 3, horns: true, antennae: false, tentacles: false, fangs: true, spots: true, stripes: false, hat: true, glasses: false, tongue: false, wings: false, fur: true, happy: false }),
    m("squish", "Squish", { color: "pink", eyes: 1, horns: false, antennae: false, tentacles: true, fangs: false, spots: false, stripes: false, hat: false, glasses: false, tongue: true, wings: false, fur: false, happy: true }),
    m("tumble", "Tumble", { color: "green", eyes: 2, horns: false, antennae: false, tentacles: false, fangs: false, spots: true, stripes: false, hat: true, glasses: true, tongue: false, wings: false, fur: true, happy: true }),
    m("umi", "Umi", { color: "blue", eyes: 3, horns: false, antennae: true, tentacles: true, fangs: false, spots: false, stripes: true, hat: false, glasses: false, tongue: false, wings: false, fur: false, happy: false }),
    m("vex", "Vex", { color: "purple", eyes: 2, horns: true, antennae: false, tentacles: false, fangs: true, spots: false, stripes: false, hat: false, glasses: false, tongue: false, wings: true, fur: false, happy: false }),
    m("waffle", "Waffle", { color: "yellow", eyes: 2, horns: false, antennae: false, tentacles: false, fangs: false, spots: false, stripes: true, hat: true, glasses: false, tongue: true, wings: false, fur: false, happy: true }),
    m("yarnball", "Yarnball", { color: "orange", eyes: 2, horns: false, antennae: false, tentacles: false, fangs: false, spots: false, stripes: false, hat: false, glasses: false, tongue: false, wings: false, fur: true, happy: true }),
    m("zippy", "Zippy", { color: "teal", eyes: 4, horns: false, antennae: true, tentacles: false, fangs: true, spots: true, stripes: false, hat: false, glasses: false, tongue: false, wings: true, fur: false, happy: true }),
    m("cosmo", "Cosmo", { color: "purple", eyes: 3, horns: false, antennae: true, tentacles: false, fangs: false, spots: true, stripes: false, hat: true, glasses: true, tongue: false, wings: true, fur: false, happy: true }),
    m("sprocket", "Sprocket", { color: "green", eyes: 1, horns: true, antennae: true, tentacles: false, fangs: true, spots: false, stripes: true, hat: false, glasses: false, tongue: false, wings: false, fur: false, happy: false }),
  ],
  drawCard(character) {
    return drawMonster(character);
  },
};

function glassesFor(count) {
  if (count === 1) {
    return `<g fill="none" stroke="#2b2150" stroke-width="2.2">
      <circle cx="50" cy="46" r="14"/>
      <path d="M36 46 H22"/>
      <path d="M64 46 H78"/>
    </g>`;
  }
  return `<g fill="none" stroke="#2b2150" stroke-width="2.2">
    <circle cx="38" cy="46" r="11"/>
    <circle cx="62" cy="46" r="11"/>
    <path d="M49 46 H51"/>
    <path d="M27 46 H22"/>
    <path d="M73 46 H78"/>
  </g>`;
}

function eyeGroup(count, happy) {
  const positions = {
    1: [[50, 46]],
    2: [[38, 46], [62, 46]],
    3: [[50, 38], [36, 50], [64, 50]],
    4: [[36, 40], [64, 40], [36, 54], [64, 54]],
  }[count] || [[38, 46], [62, 46]];
  const r = count === 1 ? 11 : count >= 3 ? 7 : 8.5;
  return positions
    .map(([x, y]) => {
      const pupilY = happy ? y + 1 : y + 2;
      return `<g>
        <circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#2b2150" stroke-width="1.6"/>
        <circle cx="${x + 1}" cy="${pupilY}" r="${r * 0.42}" fill="#2b2150"/>
        <circle cx="${x + 2.2}" cy="${pupilY - 1.6}" r="${r * 0.16}" fill="#fff"/>
      </g>`;
    })
    .join("");
}

function drawMonster(character) {
  const t = character.traits;
  const pal = COLORS[t.color] || COLORS.green;
  const furBits = t.fur
    ? `<g fill="${pal.dark}" opacity=".85">
        <circle cx="28" cy="38" r="7"/><circle cx="72" cy="38" r="7"/>
        <circle cx="24" cy="58" r="6"/><circle cx="76" cy="58" r="6"/>
        <circle cx="32" cy="78" r="6"/><circle cx="68" cy="78" r="6"/>
        <circle cx="50" cy="28" r="7"/>
      </g>`
    : "";
  const wings = t.wings
    ? `<g>
        <ellipse cx="18" cy="58" rx="14" ry="20" fill="#fff6" stroke="#2b2150" stroke-width="1.6" transform="rotate(-20 18 58)"/>
        <ellipse cx="82" cy="58" rx="14" ry="20" fill="#fff6" stroke="#2b2150" stroke-width="1.6" transform="rotate(20 82 58)"/>
      </g>`
    : "";
  const horns = t.horns
    ? `<g fill="#fff3c4" stroke="#2b2150" stroke-width="1.6">
        <path d="M34 30 L28 10 L42 28 Z"/>
        <path d="M66 30 L72 10 L58 28 Z"/>
      </g>`
    : "";
  const antennae = t.antennae
    ? `<g fill="none" stroke="#2b2150" stroke-width="2.2" stroke-linecap="round">
        <path d="M40 28 C36 14 30 12 28 8"/>
        <path d="M60 28 C64 14 70 12 72 8"/>
        <circle cx="28" cy="8" r="3.4" fill="#ff6b6b" stroke="#2b2150"/>
        <circle cx="72" cy="8" r="3.4" fill="#ff6b6b" stroke="#2b2150"/>
      </g>`
    : "";
  const limbs = t.tentacles
    ? `<g fill="none" stroke="${pal.dark}" stroke-width="5" stroke-linecap="round">
        <path d="M30 86 C18 96 16 108 24 114"/>
        <path d="M42 90 C38 104 40 114 46 118"/>
        <path d="M58 90 C62 104 60 114 54 118"/>
        <path d="M70 86 C82 96 84 108 76 114"/>
      </g>`
    : `<g fill="${pal.fill}" stroke="#2b2150" stroke-width="1.6">
        <ellipse cx="28" cy="100" rx="8" ry="12"/>
        <ellipse cx="72" cy="100" rx="8" ry="12"/>
        <ellipse cx="32" cy="78" rx="7" ry="10" transform="rotate(-25 32 78)"/>
        <ellipse cx="68" cy="78" rx="7" ry="10" transform="rotate(25 68 78)"/>
      </g>`;
  const pattern = t.spots
    ? `<g fill="${pal.dark}" opacity=".45">
        <circle cx="36" cy="64" r="4"/><circle cx="58" cy="70" r="3.4"/>
        <circle cx="48" cy="80" r="3"/><circle cx="66" cy="58" r="2.8"/>
      </g>`
    : t.stripes
      ? `<g fill="none" stroke="${pal.dark}" stroke-width="3.2" opacity=".5">
          <path d="M30 58 Q50 64 70 58"/>
          <path d="M28 70 Q50 76 72 70"/>
          <path d="M32 82 Q50 88 68 82"/>
        </g>`
      : "";
  const hat = t.hat
    ? `<g>
        <ellipse cx="50" cy="26" rx="20" ry="5" fill="#2b2150"/>
        <rect x="36" y="8" width="28" height="18" rx="4" fill="#5c6bc0" stroke="#2b2150" stroke-width="1.6"/>
        <rect x="36" y="20" width="28" height="5" fill="#ffd54f"/>
      </g>`
    : "";
  const glasses = t.glasses ? glassesFor(t.eyes) : "";
  const mouthY = 68;
  const mouth = t.happy
    ? `<path d="M38 ${mouthY} Q50 ${mouthY + 12} 62 ${mouthY}" fill="none" stroke="#2b2150" stroke-width="2.4" stroke-linecap="round"/>`
    : `<path d="M38 ${mouthY + 8} Q50 ${mouthY} 62 ${mouthY + 8}" fill="none" stroke="#2b2150" stroke-width="2.4" stroke-linecap="round"/>`;
  const fangs = t.fangs
    ? `<g fill="#fff" stroke="#2b2150" stroke-width="1">
        <path d="M42 ${mouthY + 1} L45 ${mouthY + 10} L48 ${mouthY + 1} Z"/>
        <path d="M52 ${mouthY + 1} L55 ${mouthY + 10} L58 ${mouthY + 1} Z"/>
      </g>`
    : "";
  const tongue = t.tongue
    ? `<ellipse cx="50" cy="${mouthY + 12}" rx="6" ry="8" fill="#ff6b8a" stroke="#2b2150" stroke-width="1.2"/>`
    : "";

  return `<svg class="portrait" viewBox="0 0 100 124" aria-hidden="true">
    <rect width="100" height="124" rx="12" fill="#fff8e8"/>
    ${wings}
    ${limbs}
    ${furBits}
    <ellipse cx="50" cy="62" rx="28" ry="32" fill="${pal.fill}" stroke="#2b2150" stroke-width="2.2"/>
    <ellipse cx="50" cy="70" rx="18" ry="16" fill="${pal.light}" opacity=".55"/>
    ${pattern}
    ${horns}
    ${antennae}
    ${hat}
    ${eyeGroup(t.eyes, t.happy)}
    ${glasses}
    ${mouth}
    ${fangs}
    ${tongue}
  </svg>`;
}
