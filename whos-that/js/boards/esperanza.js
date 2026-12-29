/**
 * Esperanza Rising: 17 verified characters plus 7 book objects and places = 24.
 * Mama is Ramona Ortega. Pepe and Lupe are Juan and Josefina's twins.
 * Isabel is eight. Miguel and Marta are sixteen.
 */
import { drawBookCard } from "./book-art.js";

function c(id, name, art, traits) {
  return { id, name, art, traits };
}

const P = (extra) => ({
  person: true,
  animal: false,
  object: false,
  place: false,
  food: false,
  alive: true,
  hat: false,
  rich: false,
  mexico: true,
  camp: true,
  field: false,
  family: false,
  kid: false,
  hair: "short",
  ...extra,
});

const O = (extra) => ({
  person: false,
  animal: false,
  object: true,
  place: false,
  food: false,
  alive: false,
  hat: false,
  rich: false,
  mexico: false,
  camp: false,
  field: false,
  family: false,
  kid: false,
  hair: "none",
  ...extra,
});

export const esperanzaBoard = {
  id: "esperanza",
  codePrefix: "E",
  title: "Esperanza Rising",
  blurb: "People, the ranch, the camp, and keepsakes. 24 cards.",
  boardSize: 24,
  questionIdeas: [
    "Is it a person, an object, or a place?",
    "Is it a kid or a grown-up?",
    "Are they part of Esperanza's family?",
    "Do they work in the fields or camp?",
    "Can you eat it?",
    "Is it from Mexico, or from the California camp?",
    "Were they rich?",
    "Is it alive?",
  ],
  pool: [
    c("esperanza", "Esperanza", "esperanza", P({ kid: true, family: true, field: true, hair: "long", rich: true })),
    c("mama", "Mama", "mama", P({ family: true, field: true, hair: "bun", rich: true })),
    c("papa", "Papa", "papa", P({ family: true, hair: "short", hat: true, rich: true, camp: false })),
    c("abuelita", "Abuelita", "abuelita", P({ family: true, hair: "gray", rich: true, camp: false })),
    c("miguel", "Miguel", "miguel", P({ kid: true, field: true, hair: "short" })),
    c("alfonso", "Alfonso", "alfonso", P({ field: true })),
    c("hortensia", "Hortensia", "hortensia", P({ field: true, hair: "bun" })),
    c("luis", "Tío Luis", "luis", P({ family: true, rich: true, camp: false })),
    c("marco", "Tío Marco", "marco", P({ family: true, hat: true, rich: true, camp: false })),
    c("marta", "Marta", "marta", P({ kid: true, field: true, hair: "long" })),
    c("isabel", "Isabel", "isabel", P({ kid: true, hair: "long" })),
    c("josefina", "Josefina", "josefina", P({ field: true, hair: "bun" })),
    c("juan", "Juan", "juan", P({ field: true })),
    c("irene", "Irene", "irene", P({ field: true, hair: "gray" })),
    c("melina", "Melina", "melina", P({ field: true, hair: "long" })),
    c("pepe", "Pepe", "pepe", P({ kid: true })),
    c("lupe", "Lupe", "lupe", P({ kid: true })),
    c("roses", "Rose Garden", "roses", O({ object: false, place: true, mexico: true, camp: false })),
    c("ranch", "Las Rosas Ranch", "ranch", O({ object: false, place: true, mexico: true, camp: false, rich: true })),
    c("doll", "Porcelain Doll", "doll", O({ mexico: true, camp: false, rich: true })),
    c("blanket", "Crochet Blanket", "blanket", O({ mexico: true })),
    c("train", "Train", "train", O({})),
    c("cabin", "Camp Cabin", "cabin", O({ object: false, place: true, camp: true })),
    c("dust", "Dust Storm", "dust", O({ object: false, place: true, camp: true })),
  ],
  drawCard(character) {
    return drawBookCard(character);
  },
};
