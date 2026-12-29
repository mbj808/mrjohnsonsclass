/**
 * Esperanza Rising character board for 5th grade.
 * Mama is Ramona Ortega. Pepe and Lupe are Juan and Josefina's twins.
 * Isabel is eight. Miguel and Marta are sixteen.
 */
import { drawBookCard } from "./book-art.js";

function c(id, name, art, traits) {
  return { id, name, art, traits };
}

export const esperanzaBoard = {
  id: "esperanza",
  codePrefix: "E",
  title: "Esperanza Rising",
  blurb: "Family, ranch workers, and camp friends. 17 cards.",
  boardSize: 17,
  questionIdeas: [
    "Is it a kid or a grown-up?",
    "Are they part of Esperanza's family?",
    "Do they work in the fields or camp?",
    "Do they have long hair, a bun, or gray hair?",
    "Are they wearing a hat?",
    "Were they rich in Mexico?",
    "Did they stay in Mexico, or go to the California camp?",
  ],
  pool: [
    c("esperanza", "Esperanza", "esperanza", { kid: true, family: true, field: true, hair: "long", hat: false, rich: true, mexico: true, camp: true }),
    c("mama", "Mama", "mama", { kid: false, family: true, field: true, hair: "bun", hat: false, rich: true, mexico: true, camp: true }),
    c("papa", "Papa", "papa", { kid: false, family: true, field: false, hair: "short", hat: true, rich: true, mexico: true, camp: false }),
    c("abuelita", "Abuelita", "abuelita", { kid: false, family: true, field: false, hair: "gray", hat: false, rich: true, mexico: true, camp: false }),
    c("miguel", "Miguel", "miguel", { kid: true, family: false, field: true, hair: "short", hat: false, rich: false, mexico: true, camp: true }),
    c("alfonso", "Alfonso", "alfonso", { kid: false, family: false, field: true, hair: "short", hat: false, rich: false, mexico: true, camp: true }),
    c("hortensia", "Hortensia", "hortensia", { kid: false, family: false, field: true, hair: "bun", hat: false, rich: false, mexico: true, camp: true }),
    c("luis", "Tío Luis", "luis", { kid: false, family: true, field: false, hair: "short", hat: false, rich: true, mexico: true, camp: false }),
    c("marco", "Tío Marco", "marco", { kid: false, family: true, field: false, hair: "short", hat: true, rich: true, mexico: true, camp: false }),
    c("marta", "Marta", "marta", { kid: true, family: false, field: true, hair: "long", hat: false, rich: false, mexico: true, camp: true }),
    c("isabel", "Isabel", "isabel", { kid: true, family: false, field: false, hair: "long", hat: false, rich: false, mexico: true, camp: true }),
    c("josefina", "Josefina", "josefina", { kid: false, family: false, field: true, hair: "bun", hat: false, rich: false, mexico: true, camp: true }),
    c("juan", "Juan", "juan", { kid: false, family: false, field: true, hair: "short", hat: false, rich: false, mexico: true, camp: true }),
    c("irene", "Irene", "irene", { kid: false, family: false, field: true, hair: "gray", hat: false, rich: false, mexico: true, camp: true }),
    c("melina", "Melina", "melina", { kid: false, family: false, field: true, hair: "long", hat: false, rich: false, mexico: true, camp: true }),
    c("pepe", "Pepe", "pepe", { kid: true, family: false, field: false, hair: "short", hat: false, rich: false, mexico: true, camp: true }),
    c("lupe", "Lupe", "lupe", { kid: true, family: false, field: false, hair: "short", hat: false, rich: false, mexico: true, camp: true }),
  ],
  drawCard(character) {
    return drawBookCard(character);
  },
};
