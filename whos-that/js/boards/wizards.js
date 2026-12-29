/**
 * Wizard School board. Original cartoon portraits only — no official logos,
 * fonts, movie stills, or copied artwork.
 */

const HOUSE = {
  red: { robe: "#b71c1c", scarf: "#f9a825", trim: "#ffd54f" },
  green: { robe: "#1b5e20", scarf: "#cfd8dc", trim: "#eceff1" },
  blue: { robe: "#0d47a1", scarf: "#b08d57", trim: "#d7ccc8" },
  yellow: { robe: "#f9a825", scarf: "#212121", trim: "#424242" },
  none: { robe: "#5d4037", scarf: "#8d6e63", trim: "#bcaaa4" },
  pink: { robe: "#ec407a", scarf: "#f8bbd0", trim: "#fce4ec" },
  purple: { robe: "#6a1b9a", scarf: "#ce93d8", trim: "#e1bee7" },
  black: { robe: "#212121", scarf: "#424242", trim: "#757575" },
};

function w(id, name, traits) {
  return { id, name, traits };
}

export const wizardsBoard = {
  id: "wizards",
  codePrefix: "W",
  title: "Wizard School (Harry Potter)",
  blurb: "Cartoon classmates, teachers, ghosts, and a house-elf.",
  boardSize: 24,
  questionIdeas: [
    "Does your person wear glasses?",
    "Do they have a lightning scar?",
    "Do they have red hair? Bushy hair? Blond hair?",
    "Do they have a beard?",
    "Are they wearing a red-and-gold scarf? Green-and-silver?",
    "Are they wearing a hat?",
    "Are they holding a wand?",
    "Do they have a pet with them?",
    "Are they a student, or a grown-up?",
    "Are they a ghost?",
  ],
  pool: [
    w("harry", "Harry", { glasses: true, scar: true, hair: "black-messy", hairColor: "#2b2150", house: "red", hat: false, wand: true, pet: "owl", role: "student", ghost: false, beard: false, pale: false, bigEars: false }),
    w("ron", "Ron", { glasses: false, scar: false, hair: "short", hairColor: "#e65100", house: "red", hat: false, wand: true, pet: "rat", role: "student", ghost: false, beard: false, pale: false, bigEars: false }),
    w("hermione", "Hermione", { glasses: false, scar: false, hair: "bushy", hairColor: "#6d4c41", house: "red", hat: false, wand: true, pet: "cat", role: "student", ghost: false, beard: false, pale: false, bigEars: false }),
    w("dumbledore", "Dumbledore", { glasses: true, scar: false, hair: "long", hairColor: "#eceff1", house: "purple", hat: true, wand: true, pet: "bird", role: "grown", ghost: false, beard: true, pale: false, bigEars: false }),
    w("snape", "Snape", { glasses: false, scar: false, hair: "long", hairColor: "#1a1a1a", house: "black", hat: false, wand: true, pet: "none", role: "grown", ghost: false, beard: false, pale: true, bigEars: false }),
    w("hagrid", "Hagrid", { glasses: false, scar: false, hair: "bushy", hairColor: "#4e342e", house: "none", hat: false, wand: false, pet: "dog", role: "grown", ghost: false, beard: true, pale: false, bigEars: false }),
    w("mcgonagall", "McGonagall", { glasses: true, scar: false, hair: "bun", hairColor: "#5d4037", house: "red", hat: true, wand: true, pet: "cat", role: "grown", ghost: false, beard: false, pale: false, bigEars: false }),
    w("draco", "Draco", { glasses: false, scar: false, hair: "short", hairColor: "#ffe082", house: "green", hat: false, wand: true, pet: "none", role: "student", ghost: false, beard: false, pale: true, bigEars: false }),
    w("neville", "Neville", { glasses: false, scar: false, hair: "short", hairColor: "#6d4c41", house: "red", hat: false, wand: true, pet: "toad", role: "student", ghost: false, beard: false, pale: false, bigEars: false }),
    w("luna", "Luna", { glasses: true, scar: false, hair: "long", hairColor: "#ffe082", house: "blue", hat: false, wand: true, pet: "none", role: "student", ghost: false, beard: false, pale: false, bigEars: false }),
    w("ginny", "Ginny", { glasses: false, scar: false, hair: "long", hairColor: "#e65100", house: "red", hat: false, wand: true, pet: "none", role: "student", ghost: false, beard: false, pale: false, bigEars: false }),
    w("fred", "Fred", { glasses: false, scar: false, hair: "short", hairColor: "#e65100", house: "red", hat: false, wand: true, pet: "none", role: "student", ghost: false, beard: false, pale: false, bigEars: false, mark: "bandage" }),
    w("george", "George", { glasses: false, scar: false, hair: "short", hairColor: "#e65100", house: "red", hat: false, wand: true, pet: "none", role: "student", ghost: false, beard: false, pale: false, bigEars: false, mark: "spark" }),
    w("dobby", "Dobby", { glasses: false, scar: false, hair: "none", hairColor: "#000", house: "none", hat: false, wand: false, pet: "none", role: "grown", ghost: false, beard: false, pale: false, bigEars: true }),
    w("voldemort", "Voldemort", { glasses: false, scar: false, hair: "none", hairColor: "#000", house: "black", hat: false, wand: true, pet: "snake", role: "grown", ghost: false, beard: false, pale: true, bigEars: false, noNose: true }),
    w("sirius", "Sirius", { glasses: false, scar: false, hair: "long", hairColor: "#212121", house: "black", hat: false, wand: true, pet: "none", role: "grown", ghost: false, beard: true, pale: false, bigEars: false }),
    w("lupin", "Lupin", { glasses: false, scar: false, hair: "short", hairColor: "#8d6e63", house: "none", hat: false, wand: true, pet: "none", role: "grown", ghost: false, beard: false, pale: false, bigEars: false, mark: "scar-cheek" }),
    w("cedric", "Cedric", { glasses: false, scar: false, hair: "short", hairColor: "#5d4037", house: "yellow", hat: false, wand: true, pet: "none", role: "student", ghost: false, beard: false, pale: false, bigEars: false }),
    w("cho", "Cho", { glasses: false, scar: false, hair: "long", hairColor: "#1a1a1a", house: "blue", hat: false, wand: true, pet: "none", role: "student", ghost: false, beard: false, pale: false, bigEars: false }),
    w("myrtle", "Myrtle", { glasses: true, scar: false, hair: "pigtails", hairColor: "#5d4037", house: "blue", hat: false, wand: false, pet: "none", role: "student", ghost: true, beard: false, pale: true, bigEars: false }),
    w("nick", "Nick", { glasses: false, scar: false, hair: "short", hairColor: "#bcaaa4", house: "red", hat: true, wand: false, pet: "none", role: "grown", ghost: true, beard: true, pale: true, bigEars: false }),
    w("bellatrix", "Bellatrix", { glasses: false, scar: false, hair: "bushy", hairColor: "#1a1a1a", house: "black", hat: false, wand: true, pet: "none", role: "grown", ghost: false, beard: false, pale: true, bigEars: false }),
    w("lucius", "Lucius", { glasses: false, scar: false, hair: "long", hairColor: "#ffe082", house: "green", hat: false, wand: true, pet: "none", role: "grown", ghost: false, beard: false, pale: true, bigEars: false }),
    w("molly", "Mrs. Weasley", { glasses: false, scar: false, hair: "bun", hairColor: "#e65100", house: "red", hat: false, wand: true, pet: "none", role: "grown", ghost: false, beard: false, pale: false, bigEars: false }),
  ],
  drawCard(character) {
    return drawWizard(character);
  },
};

function hairBack(t) {
  const c = t.hairColor;
  if (t.hair === "none") return "";
  if (t.hair === "long" || t.hair === "bushy") {
    const rx = t.hair === "bushy" ? 28 : 24;
    return `<ellipse cx="50" cy="52" rx="${rx}" ry="30" fill="${c}"/>`;
  }
  if (t.hair === "pigtails") {
    return `<g fill="${c}"><circle cx="28" cy="50" r="10"/><circle cx="72" cy="50" r="10"/></g>`;
  }
  if (t.hair === "bun") {
    return `<circle cx="50" cy="24" r="10" fill="${c}"/>`;
  }
  return "";
}

function hairFront(t) {
  const c = t.hairColor;
  if (t.hair === "none") return "";
  if (t.hair === "black-messy") {
    return `<path d="M28 42 Q32 18 50 22 Q70 16 74 42 Q62 30 50 34 Q38 28 28 42" fill="${c}"/>`;
  }
  if (t.hair === "bushy") {
    return `<path d="M24 46 Q22 20 50 18 Q78 20 76 46 Q64 32 50 34 Q36 32 24 46" fill="${c}"/>`;
  }
  if (t.hair === "long") {
    return `<path d="M28 44 Q34 22 50 24 Q66 22 72 44 Q60 34 50 36 Q40 34 28 44" fill="${c}"/>`;
  }
  if (t.hair === "bun") {
    return `<path d="M30 44 Q36 26 50 28 Q64 26 70 44 Q58 36 50 38 Q42 36 30 44" fill="${c}"/>`;
  }
  if (t.hair === "pigtails") {
    return `<path d="M32 42 Q40 26 50 28 Q60 26 68 42 Q58 34 50 36 Q42 34 32 42" fill="${c}"/>`;
  }
  return `<path d="M30 42 Q36 24 50 26 Q64 24 70 42 Q58 32 50 34 Q42 32 30 42" fill="${c}"/>`;
}

function petMark(pet) {
  if (pet === "owl") return `<g transform="translate(74 86)"><ellipse cx="8" cy="10" rx="8" ry="9" fill="#d7ccc8" stroke="#2b2150" stroke-width="1.2"/><circle cx="5" cy="8" r="1.6" fill="#2b2150"/><circle cx="11" cy="8" r="1.6" fill="#2b2150"/><path d="M6 13 L8 16 L10 13" fill="#ffb74d"/></g>`;
  if (pet === "rat") return `<g transform="translate(74 92)"><ellipse cx="8" cy="8" rx="8" ry="5" fill="#bcaaa4" stroke="#2b2150" stroke-width="1.2"/><circle cx="14" cy="7" r="1.2" fill="#2b2150"/><path d="M16 8 Q22 6 20 12" fill="none" stroke="#2b2150"/></g>`;
  if (pet === "cat") return `<g transform="translate(74 86)"><ellipse cx="8" cy="10" rx="8" ry="8" fill="#ffcc80" stroke="#2b2150" stroke-width="1.2"/><path d="M2 6 L4 0 L8 6" fill="#ffcc80" stroke="#2b2150"/><path d="M10 6 L14 0 L16 6" fill="#ffcc80" stroke="#2b2150"/><circle cx="6" cy="10" r="1.3" fill="#2b2150"/><circle cx="11" cy="10" r="1.3" fill="#2b2150"/></g>`;
  if (pet === "bird") return `<g transform="translate(74 84)"><ellipse cx="9" cy="10" rx="9" ry="6" fill="#ef5350" stroke="#2b2150" stroke-width="1.2"/><circle cx="14" cy="8" r="1.3" fill="#2b2150"/><path d="M16 10 L22 12 L16 13" fill="#ffb74d"/></g>`;
  if (pet === "dog") return `<g transform="translate(72 88)"><ellipse cx="10" cy="10" rx="10" ry="8" fill="#6d4c41" stroke="#2b2150" stroke-width="1.2"/><circle cx="7" cy="9" r="1.3" fill="#fff"/><circle cx="13" cy="9" r="1.3" fill="#fff"/><ellipse cx="10" cy="13" rx="3" ry="2" fill="#3e2723"/></g>`;
  if (pet === "toad") return `<g transform="translate(74 92)"><ellipse cx="8" cy="8" rx="9" ry="6" fill="#7cb342" stroke="#2b2150" stroke-width="1.2"/><circle cx="5" cy="6" r="2" fill="#fff"/><circle cx="12" cy="6" r="2" fill="#fff"/><circle cx="5" cy="6" r="1" fill="#2b2150"/><circle cx="12" cy="6" r="1" fill="#2b2150"/></g>`;
  if (pet === "snake") return `<g transform="translate(70 90)" fill="none" stroke="#2e7d32" stroke-width="3" stroke-linecap="round"><path d="M2 10 C8 2 14 16 22 8"/></g>`;
  return "";
}

function drawWizard(character) {
  const t = character.traits;
  const house = HOUSE[t.house] || HOUSE.none;
  const skin = t.pale ? "#f3e5d8" : t.ghost ? "#d7f3ff" : "#ffcc80";
  const opacity = t.ghost ? 0.82 : 1;
  const ears = t.bigEars
    ? `<g fill="${skin}" stroke="#2b2150" stroke-width="1.4"><ellipse cx="22" cy="50" rx="10" ry="16"/><ellipse cx="78" cy="50" rx="10" ry="16"/></g>`
    : `<g fill="${skin}" stroke="#2b2150" stroke-width="1.2"><ellipse cx="30" cy="52" rx="4" ry="6"/><ellipse cx="70" cy="52" rx="4" ry="6"/></g>`;
  const glasses = t.glasses
    ? `<g fill="none" stroke="#2b2150" stroke-width="2">
        <circle cx="40" cy="50" r="8"/>
        <circle cx="60" cy="50" r="8"/>
        <path d="M48 50 H52"/>
      </g>`
    : "";
  const scar = t.scar
    ? `<path d="M46 34 L50 40 L47 40 L51 46" fill="none" stroke="#c62828" stroke-width="1.8" stroke-linecap="round"/>`
    : "";
  const beard = t.beard
    ? `<path d="M34 62 Q50 92 66 62 Q50 70 34 62" fill="${t.hairColor === "#eceff1" ? "#eceff1" : "#5d4037"}" stroke="#2b2150" stroke-width="1.2"/>`
    : "";
  const hat = t.hat
    ? t.ghost
      ? `<g><ellipse cx="50" cy="28" rx="22" ry="5" fill="#90a4ae"/><path d="M32 28 L50 6 L68 28" fill="#78909c" stroke="#2b2150" stroke-width="1.2"/></g>`
      : `<g><ellipse cx="50" cy="28" rx="24" ry="5" fill="#4a148c"/><path d="M34 28 L50 4 L66 28" fill="#6a1b9a" stroke="#2b2150" stroke-width="1.2"/><rect x="36" y="24" width="28" height="4" fill="#ffd54f"/></g>`
    : "";
  const wand = t.wand
    ? `<g transform="rotate(-25 78 78)"><rect x="76" y="62" width="3.2" height="28" rx="1.4" fill="#6d4c41" stroke="#2b2150" stroke-width="0.8"/><circle cx="77.6" cy="61" r="2.2" fill="#ffe082"/></g>`
    : "";
  const nose = t.noNose
    ? `<g fill="#2b2150"><circle cx="47" cy="56" r="1.1"/><circle cx="53" cy="56" r="1.1"/></g>`
    : `<path d="M50 52 L48 58 L52 58" fill="none" stroke="#c48a4a" stroke-width="1.4" stroke-linecap="round"/>`;
  const mark =
    t.mark === "bandage"
      ? `<rect x="60" y="58" width="10" height="5" rx="1.5" fill="#ffe0b2" stroke="#2b2150" stroke-width="0.8"/>`
      : t.mark === "spark"
        ? `<path d="M70 36 L72 42 L78 42 L73 46 L75 52 L70 48 L65 52 L67 46 L62 42 L68 42 Z" fill="#ffd54f" stroke="#2b2150" stroke-width="0.8"/>`
        : t.mark === "scar-cheek"
          ? `<path d="M60 54 L66 62" stroke="#8d6e63" stroke-width="1.6"/>`
          : "";
  const collar = t.ghost && character.id === "nick"
    ? `<ellipse cx="50" cy="74" rx="16" ry="6" fill="#eceff1" stroke="#2b2150" stroke-width="1.2"/>`
    : "";
  const mouth = t.role === "grown" && !t.ghost
    ? `<path d="M44 64 Q50 67 56 64" fill="none" stroke="#2b2150" stroke-width="1.6" stroke-linecap="round"/>`
    : `<path d="M43 63 Q50 69 57 63" fill="none" stroke="#2b2150" stroke-width="1.6" stroke-linecap="round"/>`;

  return `<svg class="portrait" viewBox="0 0 100 124" aria-hidden="true">
    <rect width="100" height="124" rx="12" fill="${t.ghost ? "#e3f2fd" : "#fff8e8"}"/>
    <g opacity="${opacity}">
      <path d="M18 124 L28 78 Q50 70 72 78 L82 124 Z" fill="${house.robe}" stroke="#2b2150" stroke-width="1.6"/>
      <path d="M34 78 Q50 92 66 78 L62 100 Q50 108 38 100 Z" fill="${house.scarf}"/>
      <path d="M38 86 H62" stroke="${house.trim}" stroke-width="3"/>
      ${hairBack(t)}
      ${ears}
      <ellipse cx="50" cy="52" rx="${t.bigEars ? 18 : 20}" ry="${t.bigEars ? 20 : 22}" fill="${skin}" stroke="#2b2150" stroke-width="1.8"/>
      ${hairFront(t)}
      <circle cx="40" cy="50" r="2.4" fill="#2b2150"/>
      <circle cx="60" cy="50" r="2.4" fill="#2b2150"/>
      ${glasses}
      ${nose}
      ${scar}
      ${beard}
      ${mouth}
      ${mark}
      ${collar}
      ${hat}
      ${wand}
      ${petMark(t.pet)}
    </g>
  </svg>`;
}
