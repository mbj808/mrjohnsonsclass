/** Original cartoon cards for mixed people / animals / objects / places. */

function frame(bg, inner) {
  return `<svg class="portrait" viewBox="0 0 100 124" aria-hidden="true">
    <rect width="100" height="124" rx="12" fill="${bg}"/>
    ${inner}
  </svg>`;
}

function person(opts) {
  const skin = opts.skin || "#ffcc80";
  const hair = opts.hair || "#4e342e";
  const shirt = opts.shirt || "#5c6bc0";
  const hairBack =
    opts.style === "long"
      ? `<ellipse cx="50" cy="54" rx="24" ry="28" fill="${hair}"/>`
      : opts.style === "bun"
        ? `<circle cx="50" cy="24" r="9" fill="${hair}"/>`
        : "";
  const hairFront =
    opts.style === "long"
      ? `<path d="M30 46 Q36 24 50 26 Q64 24 70 46 Q58 34 50 36 Q42 34 30 46" fill="${hair}"/>`
      : opts.style === "bun"
        ? `<path d="M30 46 Q36 26 50 28 Q64 26 70 46 Q58 36 50 38 Q42 36 30 46" fill="${hair}"/>`
        : opts.style === "short"
          ? `<path d="M30 44 Q36 24 50 26 Q64 24 70 44 Q58 32 50 34 Q42 32 30 44" fill="${hair}"/>`
          : `<path d="M28 46 Q34 20 50 24 Q68 18 74 46 Q60 32 50 36 Q38 30 28 46" fill="${hair}"/>`;
  const hat = opts.hat
    ? `<g><ellipse cx="50" cy="30" rx="22" ry="5" fill="${opts.hat}"/><rect x="36" y="14" width="28" height="16" rx="3" fill="${opts.hat}"/></g>`
    : "";
  const beard = opts.beard ? `<path d="M36 62 Q50 82 64 62 Q50 70 36 62" fill="${hair}"/>` : "";
  return `
    <path d="M20 124 L30 80 Q50 72 70 80 L80 124 Z" fill="${shirt}" stroke="#2b2150" stroke-width="1.6"/>
    ${hairBack}
    <ellipse cx="50" cy="52" rx="18" ry="20" fill="${skin}" stroke="#2b2150" stroke-width="1.6"/>
    ${hairFront}
    <circle cx="42" cy="50" r="2.2" fill="#2b2150"/>
    <circle cx="58" cy="50" r="2.2" fill="#2b2150"/>
    <path d="M44 62 Q50 67 56 62" fill="none" stroke="#2b2150" stroke-width="1.5" stroke-linecap="round"/>
    ${beard}
    ${hat}
  `;
}

const ART = {
  brian: () => person({ hair: "#6d4c41", style: "messy", shirt: "#ef6c00", skin: "#ffcc80" }),
  mother: () => person({ hair: "#5d4037", style: "long", shirt: "#ec407a" }),
  father: () => person({ hair: "#3e2723", style: "short", shirt: "#1565c0", beard: true }),
  pilot: () => person({ hair: "#455a64", style: "short", shirt: "#37474f", hat: "#263238" }),
  rescue: () => person({ hair: "#795548", style: "short", shirt: "#f9a825", hat: "#f57f17" }),
  esperanza: () => person({ hair: "#3e2723", style: "long", shirt: "#c62828" }),
  mama: () => person({ hair: "#4e342e", style: "bun", shirt: "#6a1b9a" }),
  papa: () => person({ hair: "#3e2723", style: "short", shirt: "#2e7d32", beard: true, hat: "#5d4037" }),
  abuelita: () => person({ hair: "#b0bec5", style: "bun", shirt: "#00838f", skin: "#ffcc80" }),
  miguel: () => person({ hair: "#212121", style: "short", shirt: "#ef6c00" }),
  isabel: () => person({ hair: "#4e342e", style: "long", shirt: "#f9a825", skin: "#ffcc80" }),
  hortensia: () => person({ hair: "#3e2723", style: "bun", shirt: "#ad1457" }),
  alfonso: () => person({ hair: "#212121", style: "short", shirt: "#455a64", beard: true }),
  marta: () => person({ hair: "#1a1a1a", style: "long", shirt: "#1565c0" }),
  luis: () => person({ hair: "#212121", style: "short", shirt: "#212121", beard: true }),
  terry: () => person({ hair: "#c9a227", style: "messy", shirt: "#43a047" }),
  man: () => person({ hair: "#ffe082", style: "short", shirt: "#6d4c41" }),
  marco: () => person({ hair: "#212121", style: "short", shirt: "#4a148c", hat: "#311b92" }),
  juan: () => person({ hair: "#3e2723", style: "short", shirt: "#00897b" }),
  josefina: () => person({ hair: "#4e342e", style: "bun", shirt: "#d84315" }),
  irene: () => person({ hair: "#90a4ae", style: "bun", shirt: "#5d4037" }),
  melina: () => person({ hair: "#3e2723", style: "long", shirt: "#00838f" }),
  baby: () => `
    <ellipse cx="50" cy="78" rx="22" ry="18" fill="#90caf9" stroke="#2b2150" stroke-width="1.6"/>
    <circle cx="50" cy="50" r="18" fill="#ffcc80" stroke="#2b2150" stroke-width="1.6"/>
    <circle cx="43" cy="48" r="2" fill="#2b2150"/>
    <circle cx="57" cy="48" r="2" fill="#2b2150"/>
    <path d="M45 58 Q50 62 55 58" fill="none" stroke="#2b2150" stroke-width="1.4"/>
    <path d="M38 36 Q50 28 62 36" fill="#5d4037"/>
  `,
  lupe: () => `
    <ellipse cx="50" cy="78" rx="22" ry="18" fill="#f8bbd0" stroke="#2b2150" stroke-width="1.6"/>
    <circle cx="50" cy="50" r="18" fill="#ffcc80" stroke="#2b2150" stroke-width="1.6"/>
    <circle cx="43" cy="48" r="2" fill="#2b2150"/>
    <circle cx="57" cy="48" r="2" fill="#2b2150"/>
    <path d="M45 58 Q50 62 55 58" fill="none" stroke="#2b2150" stroke-width="1.4"/>
    <path d="M38 36 Q50 28 62 36" fill="#5d4037"/>
    <circle cx="50" cy="30" r="4" fill="#f48fb1" stroke="#2b2150" stroke-width="1"/>
  `,
  pepe: () => `
    <ellipse cx="50" cy="78" rx="22" ry="18" fill="#90caf9" stroke="#2b2150" stroke-width="1.6"/>
    <circle cx="50" cy="50" r="18" fill="#ffcc80" stroke="#2b2150" stroke-width="1.6"/>
    <circle cx="43" cy="48" r="2" fill="#2b2150"/>
    <circle cx="57" cy="48" r="2" fill="#2b2150"/>
    <path d="M45 58 Q50 62 55 58" fill="none" stroke="#2b2150" stroke-width="1.4"/>
    <path d="M38 36 Q50 28 62 36" fill="#5d4037"/>
  `,
  porcupine: () => `
    <ellipse cx="50" cy="70" rx="26" ry="20" fill="#6d4c41" stroke="#2b2150" stroke-width="1.6"/>
    <g stroke="#3e2723" stroke-width="2">${Array.from({ length: 9 }, (_, i) => {
      const x = 28 + i * 5.5;
      return `<path d="M${x} 58 L${x - 2} 36"/>`;
    }).join("")}</g>
    <circle cx="38" cy="68" r="2" fill="#2b2150"/>
    <ellipse cx="28" cy="74" rx="6" ry="4" fill="#5d4037"/>
  `,
  foolbird: () => `
    <ellipse cx="50" cy="70" rx="22" ry="16" fill="#8d6e63" stroke="#2b2150" stroke-width="1.6"/>
    <circle cx="68" cy="58" r="10" fill="#a1887f" stroke="#2b2150" stroke-width="1.4"/>
    <circle cx="71" cy="56" r="1.8" fill="#2b2150"/>
    <path d="M76 60 L86 62 L76 65" fill="#ffb74d"/>
    <path d="M30 70 Q18 60 28 52" fill="#6d4c41"/>
  `,
  moose: () => `
    <ellipse cx="50" cy="86" rx="26" ry="16" fill="#6d4c41" stroke="#2b2150" stroke-width="1.6"/>
    <ellipse cx="50" cy="62" rx="14" ry="16" fill="#5d4037" stroke="#2b2150" stroke-width="1.4"/>
    <ellipse cx="50" cy="74" rx="8" ry="7" fill="#4e342e"/>
    <path d="M38 50 C22 46 14 28 22 18 C28 28 30 40 40 48 Z" fill="#3e2723" stroke="#2b2150" stroke-width="1.2"/>
    <path d="M62 50 C78 46 86 28 78 18 C72 28 70 40 60 48 Z" fill="#3e2723" stroke="#2b2150" stroke-width="1.2"/>
    <path d="M24 22 L18 30 M28 20 L26 32 M74 22 L80 30 M70 20 L72 32" stroke="#3e2723" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="44" cy="58" r="2" fill="#2b2150"/>
    <circle cx="56" cy="58" r="2" fill="#2b2150"/>
    <ellipse cx="50" cy="76" rx="3.5" ry="2.4" fill="#2b2150"/>
  `,
  wolf: () => `
    <ellipse cx="50" cy="76" rx="24" ry="18" fill="#78909c" stroke="#2b2150" stroke-width="1.6"/>
    <path d="M32 50 L38 28 L46 48" fill="#78909c" stroke="#2b2150"/>
    <path d="M68 50 L62 28 L54 48" fill="#78909c" stroke="#2b2150"/>
    <ellipse cx="50" cy="56" rx="16" ry="14" fill="#90a4ae" stroke="#2b2150" stroke-width="1.4"/>
    <circle cx="44" cy="54" r="2" fill="#2b2150"/>
    <circle cx="56" cy="54" r="2" fill="#2b2150"/>
    <ellipse cx="50" cy="62" rx="4" ry="3" fill="#37474f"/>
  `,
  bear: () => `
    <circle cx="32" cy="40" r="10" fill="#4e342e" stroke="#2b2150" stroke-width="1.4"/>
    <circle cx="68" cy="40" r="10" fill="#4e342e" stroke="#2b2150" stroke-width="1.4"/>
    <ellipse cx="50" cy="70" rx="26" ry="24" fill="#5d4037" stroke="#2b2150" stroke-width="1.6"/>
    <circle cx="50" cy="58" r="16" fill="#6d4c41" stroke="#2b2150" stroke-width="1.4"/>
    <circle cx="44" cy="56" r="2" fill="#2b2150"/>
    <circle cx="56" cy="56" r="2" fill="#2b2150"/>
    <ellipse cx="50" cy="64" rx="5" ry="3.5" fill="#3e2723"/>
  `,
  skunk: () => `
    <ellipse cx="46" cy="78" rx="24" ry="16" fill="#212121" stroke="#2b2150" stroke-width="1.6"/>
    <path d="M28 74 Q46 58 66 74" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="70" cy="64" rx="12" ry="10" fill="#212121" stroke="#2b2150" stroke-width="1.4"/>
    <path d="M78 64 L90 68 L78 72 Z" fill="#212121" stroke="#2b2150" stroke-width="1.2"/>
    <circle cx="72" cy="62" r="2" fill="#fff"/>
    <circle cx="72.6" cy="62" r="1" fill="#2b2150"/>
    <path d="M24 78 Q10 60 18 48 Q28 62 30 76" fill="#212121" stroke="#2b2150" stroke-width="1.4"/>
    <path d="M20 70 Q12 58 18 52" fill="none" stroke="#fff" stroke-width="3"/>
    <path d="M34 90 V102 M56 90 V102" stroke="#212121" stroke-width="4" stroke-linecap="round"/>
  `,
  rabbit: () => `
    <ellipse cx="50" cy="78" rx="20" ry="16" fill="#d7ccc8" stroke="#2b2150" stroke-width="1.6"/>
    <ellipse cx="40" cy="40" rx="6" ry="18" fill="#d7ccc8" stroke="#2b2150"/>
    <ellipse cx="60" cy="40" rx="6" ry="18" fill="#d7ccc8" stroke="#2b2150"/>
    <circle cx="50" cy="60" r="14" fill="#efebe9" stroke="#2b2150" stroke-width="1.4"/>
    <circle cx="45" cy="58" r="2" fill="#2b2150"/>
    <circle cx="55" cy="58" r="2" fill="#2b2150"/>
  `,
  hatchet: () => `
    <rect x="44" y="34" width="10" height="68" rx="3" fill="#6d4c41" stroke="#2b2150" stroke-width="1.4"/>
    <path d="M50 28 H78 Q86 28 86 40 V52 Q70 48 54 58 V28 Z" fill="#90a4ae" stroke="#2b2150" stroke-width="1.6"/>
    <path d="M78 30 V50" stroke="#eceff1" stroke-width="2"/>
  `,
  plane: () => `
    <ellipse cx="50" cy="64" rx="34" ry="10" fill="#fdd835" stroke="#2b2150" stroke-width="1.6"/>
    <path d="M20 64 L8 50 L28 60" fill="#fbc02d" stroke="#2b2150"/>
    <rect x="46" y="40" width="8" height="24" fill="#fbc02d" stroke="#2b2150"/>
    <circle cx="70" cy="64" r="4" fill="#90caf9" stroke="#2b2150"/>
  `,
  pack: () => `
    <rect x="26" y="40" width="48" height="50" rx="8" fill="#6d4c41" stroke="#2b2150" stroke-width="1.6"/>
    <rect x="34" y="32" width="32" height="14" rx="4" fill="#5d4037" stroke="#2b2150"/>
    <path d="M26 58 H74" stroke="#ffd54f" stroke-width="4"/>
  `,
  transmitter: () => `
    <rect x="32" y="40" width="36" height="50" rx="6" fill="#455a64" stroke="#2b2150" stroke-width="1.6"/>
    <rect x="40" y="48" width="20" height="12" fill="#80deea"/>
    <circle cx="50" cy="74" r="6" fill="#ef5350"/>
    <path d="M50 40 V24" stroke="#2b2150" stroke-width="3"/>
    <circle cx="50" cy="22" r="3" fill="#ef5350"/>
  `,
  rifle: () => `
    <rect x="18" y="58" width="64" height="8" rx="2" fill="#5d4037" stroke="#2b2150"/>
    <rect x="70" y="54" width="16" height="6" fill="#90a4ae" stroke="#2b2150"/>
    <path d="M28 66 L22 86 L36 66" fill="#6d4c41" stroke="#2b2150"/>
  `,
  windbreaker: () => `
    <path d="M30 36 L50 28 L70 36 L78 90 L50 100 L22 90 Z" fill="#42a5f5" stroke="#2b2150" stroke-width="1.6"/>
    <path d="M50 30 V98" stroke="#1565c0" stroke-width="2"/>
    <path d="M30 36 L18 70" stroke="#42a5f5" stroke-width="8"/>
    <path d="M70 36 L82 70" stroke="#42a5f5" stroke-width="8"/>
  `,
  raft: () => `
    <ellipse cx="50" cy="86" rx="34" ry="10" fill="#4fc3f7"/>
    <g fill="#8d6e63" stroke="#2b2150" stroke-width="1.2">
      <rect x="22" y="58" width="56" height="8" rx="3"/>
      <rect x="22" y="68" width="56" height="8" rx="3"/>
      <rect x="22" y="78" width="56" height="8" rx="3"/>
    </g>
  `,
  lake: () => `
    <path d="M8 70 Q30 50 50 68 Q70 86 92 64 L92 110 L8 110 Z" fill="#29b6f6"/>
    <path d="M8 40 L30 70 L8 90 Z" fill="#66bb6a"/>
    <path d="M92 36 L70 68 L92 96 Z" fill="#43a047"/>
    <circle cx="74" cy="30" r="8" fill="#ffe566"/>
  `,
  shelter: () => `
    <path d="M12 90 L50 28 L88 90 Z" fill="#90a4ae" stroke="#2b2150" stroke-width="1.6"/>
    <path d="M28 90 L50 52 L72 90 Z" fill="#37474f"/>
    <rect x="8" y="90" width="84" height="16" fill="#8d6e63"/>
  `,
  tornado: () => `
    <path d="M30 24 H70 L62 48 H40 Z" fill="#90a4ae"/>
    <path d="M38 48 H64 L58 72 H44 Z" fill="#78909c"/>
    <path d="M44 72 H58 L54 96 H48 Z" fill="#607d8b"/>
    <path d="M20 30 Q50 18 80 34" fill="none" stroke="#cfd8dc" stroke-width="4"/>
  `,
  fire: () => `
    <ellipse cx="50" cy="96" rx="24" ry="8" fill="#6d4c41"/>
    <path d="M50 28 Q70 58 50 92 Q30 58 50 28" fill="#ff7043" stroke="#2b2150" stroke-width="1.4"/>
    <path d="M50 48 Q60 66 50 86 Q40 66 50 48" fill="#ffe566"/>
  `,
  eggs: () => `
    <ellipse cx="38" cy="70" rx="12" ry="16" fill="#fff8e1" stroke="#2b2150" stroke-width="1.4"/>
    <ellipse cx="62" cy="70" rx="12" ry="16" fill="#fff8e1" stroke="#2b2150" stroke-width="1.4"/>
    <ellipse cx="50" cy="82" rx="12" ry="16" fill="#ffecb3" stroke="#2b2150" stroke-width="1.4"/>
    <ellipse cx="50" cy="100" rx="30" ry="8" fill="#a1887f"/>
  `,
  ranch: () => `
    <rect x="18" y="58" width="64" height="36" fill="#ffe0b2" stroke="#2b2150" stroke-width="1.6"/>
    <path d="M14 58 L50 28 L86 58" fill="#c62828" stroke="#2b2150" stroke-width="1.6"/>
    <rect x="42" y="70" width="16" height="24" fill="#6d4c41"/>
    <circle cx="22" cy="100" r="8" fill="#e53935"/>
    <circle cx="78" cy="100" r="8" fill="#e53935"/>
  `,
  roses: () => `
    <rect x="8" y="88" width="84" height="20" fill="#81c784"/>
    <g fill="#e53935" stroke="#2b2150" stroke-width="1">
      <circle cx="28" cy="60" r="10"/><circle cx="50" cy="48" r="12"/><circle cx="72" cy="62" r="10"/>
    </g>
    <path d="M28 70 V96 M50 60 V96 M72 72 V96" stroke="#2e7d32" stroke-width="3"/>
  `,
  doll: () => `
    <circle cx="50" cy="40" r="14" fill="#ffe0b2" stroke="#2b2150"/>
    <path d="M32 58 Q50 50 68 58 L74 100 H26 Z" fill="#fff" stroke="#2b2150" stroke-width="1.4"/>
    <circle cx="45" cy="38" r="1.8" fill="#2b2150"/>
    <circle cx="55" cy="38" r="1.8" fill="#2b2150"/>
    <path d="M36 28 Q50 16 64 28" fill="#5d4037"/>
  `,
  blanket: () => `
    <path d="M18 30 H82 V100 H18 Z" fill="#7e57c2" stroke="#2b2150" stroke-width="1.6"/>
    <path d="M18 46 H82 M18 62 H82 M18 78 H82" stroke="#ffd54f" stroke-width="3"/>
    <path d="M30 30 V100 M50 30 V100 M70 30 V100" stroke="#b39ddb" stroke-width="2"/>
  `,
  train: () => `
    <rect x="14" y="48" width="50" height="36" rx="4" fill="#455a64" stroke="#2b2150" stroke-width="1.6"/>
    <rect x="64" y="56" width="22" height="28" fill="#37474f" stroke="#2b2150"/>
    <rect x="22" y="56" width="14" height="12" fill="#90caf9"/>
    <rect x="42" y="56" width="14" height="12" fill="#90caf9"/>
    <circle cx="30" cy="90" r="8" fill="#212121"/>
    <circle cx="70" cy="90" r="8" fill="#212121"/>
  `,
  grapes: () => `
    <path d="M50 28 Q70 40 50 52 Q30 40 50 28" fill="#66bb6a"/>
    <g fill="#6a1b9a" stroke="#2b2150" stroke-width="1">
      <circle cx="42" cy="62" r="8"/><circle cx="58" cy="62" r="8"/>
      <circle cx="34" cy="76" r="8"/><circle cx="50" cy="76" r="8"/><circle cx="66" cy="76" r="8"/>
      <circle cx="42" cy="90" r="8"/><circle cx="58" cy="90" r="8"/>
    </g>
  `,
  potatoes: () => `
    <ellipse cx="36" cy="70" rx="16" ry="12" fill="#d7ccc8" stroke="#2b2150"/>
    <ellipse cx="64" cy="78" rx="16" ry="12" fill="#bcaaa4" stroke="#2b2150"/>
    <circle cx="32" cy="66" r="2" fill="#6d4c41"/>
    <circle cx="40" cy="72" r="2" fill="#6d4c41"/>
    <circle cx="60" cy="74" r="2" fill="#6d4c41"/>
    <circle cx="70" cy="80" r="2" fill="#6d4c41"/>
  `,
  shed: () => `
    <rect x="16" y="50" width="68" height="48" fill="#bcaaa4" stroke="#2b2150" stroke-width="1.6"/>
    <path d="M12 50 L50 26 L88 50" fill="#8d6e63" stroke="#2b2150"/>
    <rect x="40" y="66" width="20" height="32" fill="#5d4037"/>
  `,
  papayas: () => `
    <ellipse cx="38" cy="68" rx="14" ry="22" fill="#ffb74d" stroke="#2b2150" stroke-width="1.4"/>
    <ellipse cx="64" cy="72" rx="14" ry="22" fill="#ffa726" stroke="#2b2150" stroke-width="1.4"/>
    <ellipse cx="38" cy="68" rx="6" ry="12" fill="#ff7043"/>
    <ellipse cx="64" cy="72" rx="6" ry="12" fill="#ff7043"/>
  `,
  bus: () => `
    <rect x="12" y="46" width="76" height="40" rx="8" fill="#fdd835" stroke="#2b2150" stroke-width="1.6"/>
    <rect x="20" y="54" width="16" height="14" fill="#90caf9"/>
    <rect x="42" y="54" width="16" height="14" fill="#90caf9"/>
    <rect x="64" y="54" width="16" height="14" fill="#90caf9"/>
    <circle cx="30" cy="90" r="8" fill="#212121"/>
    <circle cx="70" cy="90" r="8" fill="#212121"/>
  `,
  cabin: () => `
    <rect x="20" y="58" width="60" height="40" fill="#d7ccc8" stroke="#2b2150" stroke-width="1.6"/>
    <path d="M14 58 L50 30 L86 58" fill="#8d6e63" stroke="#2b2150"/>
    <rect x="42" y="72" width="16" height="26" fill="#6d4c41"/>
    <rect x="26" y="68" width="12" height="10" fill="#90caf9"/>
  `,
  dust: () => `
    <circle cx="30" cy="70" r="18" fill="#d7ccc8"/>
    <circle cx="52" cy="58" r="22" fill="#bcaaa4"/>
    <circle cx="74" cy="74" r="16" fill="#a1887f"/>
    <path d="M10 96 H90" stroke="#8d6e63" stroke-width="6"/>
  `,
  fish: () => `
    <ellipse cx="48" cy="64" rx="26" ry="14" fill="#4fc3f7" stroke="#2b2150" stroke-width="1.6"/>
    <path d="M72 64 L90 50 L90 78 Z" fill="#29b6f6" stroke="#2b2150" stroke-width="1.4"/>
    <circle cx="34" cy="60" r="2.4" fill="#2b2150"/>
    <path d="M40 70 Q50 76 60 70" fill="none" stroke="#0277bd" stroke-width="2"/>
  `,
  mosquitoes: () => `
    <g fill="#455a64" stroke="#2b2150" stroke-width="1.2">
      <ellipse cx="36" cy="58" rx="10" ry="6"/>
      <ellipse cx="62" cy="72" rx="10" ry="6"/>
      <ellipse cx="50" cy="46" rx="8" ry="5"/>
    </g>
    <path d="M28 54 L18 46 M44 54 L52 44 M54 68 L46 58 M70 68 L80 58 M44 42 L38 32 M56 42 L64 32" stroke="#2b2150" stroke-width="1.4"/>
    <circle cx="32" cy="56" r="1.4" fill="#fff"/>
    <circle cx="58" cy="70" r="1.4" fill="#fff"/>
  `,
  beaver: () => `
    <ellipse cx="46" cy="70" rx="24" ry="16" fill="#6d4c41" stroke="#2b2150" stroke-width="1.6"/>
    <circle cx="68" cy="58" r="12" fill="#5d4037" stroke="#2b2150" stroke-width="1.4"/>
    <circle cx="72" cy="56" r="2" fill="#2b2150"/>
    <ellipse cx="78" cy="62" rx="4" ry="3" fill="#3e2723"/>
    <ellipse cx="22" cy="78" rx="12" ry="8" fill="#4e342e" stroke="#2b2150" stroke-width="1.4"/>
    <path d="M16 78 H28 M18 74 H26 M18 82 H26" stroke="#3e2723" stroke-width="1.2"/>
  `,
  turtle: () => `
    <ellipse cx="50" cy="68" rx="26" ry="18" fill="#558b2f" stroke="#2b2150" stroke-width="1.6"/>
    <ellipse cx="50" cy="68" rx="16" ry="11" fill="#7cb342"/>
    <circle cx="74" cy="58" r="8" fill="#8d6e63" stroke="#2b2150" stroke-width="1.3"/>
    <circle cx="76" cy="56" r="1.6" fill="#2b2150"/>
    <ellipse cx="30" cy="82" rx="7" ry="4" fill="#6d4c41"/>
    <ellipse cx="62" cy="84" rx="7" ry="4" fill="#6d4c41"/>
  `,
  bow: () => `
    <path d="M28 28 Q18 62 28 98" fill="none" stroke="#6d4c41" stroke-width="4"/>
    <path d="M28 28 L28 98" stroke="#efebe9" stroke-width="1.6"/>
    <path d="M28 62 H78" stroke="#5d4037" stroke-width="3"/>
    <path d="M78 62 L70 56 L70 68 Z" fill="#90a4ae" stroke="#2b2150"/>
  `,
  horse: () => `
    <ellipse cx="48" cy="74" rx="26" ry="16" fill="#6d4c41" stroke="#2b2150" stroke-width="1.6"/>
    <path d="M68 66 Q86 50 78 36 Q70 48 64 60" fill="#5d4037" stroke="#2b2150" stroke-width="1.4"/>
    <circle cx="80" cy="40" r="2" fill="#2b2150"/>
    <path d="M30 86 V104 M42 88 V104 M58 88 V104 M70 86 V104" stroke="#3e2723" stroke-width="4"/>
    <path d="M24 70 Q12 60 18 50" fill="none" stroke="#3e2723" stroke-width="4"/>
  `,
};

export function drawBookCard(character) {
  const bg = character.traits.place
    ? "#e8f5e9"
    : character.traits.animal
      ? "#fff3e0"
      : character.traits.object
        ? "#e3f2fd"
        : "#fff8e8";
  const art = ART[character.art] || ART.brian;
  return frame(bg, art());
}
