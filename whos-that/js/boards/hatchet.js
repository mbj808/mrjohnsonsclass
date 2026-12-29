/**
 * Hatchet board for 5th grade. People are few, so the board mixes
 * Brian's world with the lake animals and survival objects.
 */
import { drawBookCard } from "./book-art.js";

function c(id, name, art, traits) {
  return { id, name, art, traits };
}

const T = (kind, extra = {}) => ({
  person: kind === "person",
  animal: kind === "animal",
  object: kind === "object",
  fur: false,
  feathers: false,
  fly: false,
  biteOrSting: false,
  inLake: false,
  madeByBrian: false,
  alive: kind === "person" || kind === "animal",
  kid: false,
  ...extra,
});

export const hatchetBoard = {
  id: "hatchet",
  codePrefix: "H",
  title: "Hatchet",
  blurb: "Brian, Jim, Terry, lake animals, and survival gear. 20 cards.",
  boardSize: 20,
  questionIdeas: [
    "Is it a person, an animal, or an object?",
    "Is it a kid?",
    "Does it have fur? Feathers?",
    "Can it fly?",
    "Does it bite or sting?",
    "Is it found in the lake?",
    "Did Brian make it?",
    "Is it alive?",
  ],
  pool: [
    c("brian", "Brian", "brian", T("person", { kid: true })),
    c("mom", "Mom", "mother", T("person")),
    c("dad", "Dad", "father", T("person")),
    c("jim", "Jim", "pilot", T("person")),
    c("terry", "Terry", "terry", T("person", { kid: true })),
    c("man", "The Man", "man", T("person")),
    c("moose", "Moose", "moose", T("animal", { fur: true })),
    c("wolf", "Wolf", "wolf", T("animal", { fur: true, biteOrSting: true })),
    c("bear", "Bear", "bear", T("animal", { fur: true, biteOrSting: true })),
    c("skunk", "Skunk", "skunk", T("animal", { fur: true })),
    c("porcupine", "Porcupine", "porcupine", T("animal", { fur: true, biteOrSting: true })),
    c("foolbird", "Foolbird", "foolbird", T("animal", { feathers: true, fly: true })),
    c("rabbit", "Rabbit", "rabbit", T("animal", { fur: true })),
    c("fish", "Fish", "fish", T("animal", { inLake: true })),
    c("mosquitoes", "Mosquitoes", "mosquitoes", T("animal", { fly: true, biteOrSting: true })),
    c("beaver", "Beaver", "beaver", T("animal", { fur: true, inLake: true })),
    c("hatchet", "Hatchet", "hatchet", T("object")),
    c("plane", "Plane", "plane", T("object", { fly: true, inLake: true })),
    c("pack", "Survival Pack", "pack", T("object")),
    c("shelter", "Shelter", "shelter", T("object", { madeByBrian: true })),
  ],
  drawCard(character) {
    return drawBookCard(character);
  },
};
