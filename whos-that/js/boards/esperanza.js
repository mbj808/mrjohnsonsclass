/**
 * Esperanza Rising board. Isabel is eight; the camp babies are Lupe and Pepe.
 * Papa's ranch is El Rancho de las Rosas.
 */
import { drawBookCard } from "./book-art.js";

function c(id, name, art, traits) {
  return { id, name, art, traits };
}

const T = (person, animal, object, place, extra = {}) => ({
  person,
  animal,
  object,
  place,
  food: false,
  dangerous: false,
  big: false,
  metal: false,
  fly: false,
  water: false,
  holdable: object,
  alive: person || animal,
  mexico: false,
  camp: false,
  ...extra,
});

export const esperanzaBoard = {
  id: "esperanza",
  codePrefix: "E",
  title: "Esperanza Rising",
  blurb: "Family, the ranch, the camp, and keepsakes from the novel.",
  boardSize: 24,
  questionIdeas: [
    "Is it a person? An animal? A thing you can hold? A place?",
    "Can you eat it?",
    "Is it from Mexico, or from the California camp?",
    "Is it bigger than a kid?",
    "Does it move, like a train or a bus?",
    "Is it alive?",
    "Is it dangerous, like the dust storm or the fire?",
    "Is it a plant or fruit?",
  ],
  pool: [
    c("esperanza", "Esperanza", "esperanza", T(true, false, false, false, { mexico: true })),
    c("mama", "Mama", "mama", T(true, false, false, false, { mexico: true })),
    c("papa", "Papa", "papa", T(true, false, false, false, { mexico: true })),
    c("abuelita", "Abuelita", "abuelita", T(true, false, false, false, { mexico: true })),
    c("miguel", "Miguel", "miguel", T(true, false, false, false, { mexico: true, camp: true })),
    c("isabel", "Isabel", "isabel", T(true, false, false, false, { camp: true })),
    c("hortensia", "Hortensia", "hortensia", T(true, false, false, false, { mexico: true, camp: true })),
    c("alfonso", "Alfonso", "alfonso", T(true, false, false, false, { mexico: true, camp: true })),
    c("marta", "Marta", "marta", T(true, false, false, false, { camp: true })),
    c("luis", "Tío Luis", "luis", T(true, false, false, false, { mexico: true, dangerous: true })),
    c("lupe", "Baby Lupe", "baby", T(true, false, false, false, { camp: true })),
    c("ranch", "Las Rosas Ranch", "ranch", T(false, false, false, true, { mexico: true, big: true })),
    c("roses", "Rose Garden", "roses", T(false, false, false, true, { mexico: true })),
    c("doll", "Porcelain Doll", "doll", T(false, false, true, false, { mexico: true })),
    c("blanket", "Crochet Blanket", "blanket", T(false, false, true, false)),
    c("train", "Train", "train", T(false, false, true, false, { big: true, metal: true, holdable: false })),
    c("grapes", "Grapes", "grapes", T(false, false, true, false, { food: true, mexico: true })),
    c("potatoes", "Potato Eyes", "potatoes", T(false, false, true, false, { food: true, camp: true })),
    c("shed", "Packing Shed", "shed", T(false, false, false, true, { camp: true, big: true })),
    c("papayas", "Papayas", "papayas", T(false, false, true, false, { food: true, mexico: true })),
    c("bus", "Bus", "bus", T(false, false, true, false, { big: true, metal: true, holdable: false })),
    c("cabin", "Camp Cabin", "cabin", T(false, false, false, true, { camp: true, big: true })),
    c("dust", "Dust Storm", "dust", T(false, false, false, true, { camp: true, dangerous: true, big: true })),
    c("horse", "Ranch Horse", "horse", T(false, true, false, false, { mexico: true, big: true })),
  ],
  drawCard(character) {
    return drawBookCard(character);
  },
};
