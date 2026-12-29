/** Deterministic helpers so two devices with the same code get the same board. */

export function normalizeCode(raw) {
  return String(raw || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rand) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

const CODE_WORDS = [
  "ZAP", "GOO", "BUG", "HOP", "SUN", "OWL", "FOX", "JAM",
  "KIT", "POP", "RAY", "YAK", "GEM", "ICE", "JOY", "MAP",
  "NUT", "PIG", "RAM", "WEB", "INK", "CUP", "HAT", "KEY",
];

export function makeGameCode(prefix, rand) {
  const word = CODE_WORDS[Math.floor(rand() * CODE_WORDS.length)];
  const num = 2 + Math.floor(rand() * 8);
  return prefix + word + String(num);
}

export function formatCode(code) {
  const n = normalizeCode(code);
  if (n.length < 2) return n;
  return n[0] + "-" + n.slice(1);
}
