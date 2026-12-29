/** Hatchet board: people, animals, objects, and places from Gary Paulsen's novel. */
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
  ...extra,
});

export const hatchetBoard = {
  id: "hatchet",
  codePrefix: "H",
  title: "Hatchet",
  blurb: "Brian, the lake, animals, and survival gear from the novel.",
  boardSize: 24,
  questionIdeas: [
    "Is it a person? An animal? A thing you can hold?",
    "Is it a place?",
    "Can you eat it?",
    "Is it dangerous?",
    "Is it bigger than a kid?",
    "Is it made of metal?",
    "Can it fly?",
    "Does it live in or near the water?",
    "Is it alive?",
  ],
  pool: [
    c("brian", "Brian", "brian", T(true, false, false, false, { big: false })),
    c("pilot", "The Pilot", "pilot", T(true, false, false, false)),
    c("mother", "Mother", "mother", T(true, false, false, false)),
    c("father", "Father", "father", T(true, false, false, false)),
    c("rescue", "Rescue Pilot", "rescue", T(true, false, false, false)),
    c("porcupine", "Porcupine", "porcupine", T(false, true, false, false, { dangerous: true })),
    c("foolbird", "Foolbird", "foolbird", T(false, true, false, false, { food: true, fly: true })),
    c("moose", "Moose", "moose", T(false, true, false, false, { dangerous: true, big: true })),
    c("wolf", "Wolf", "wolf", T(false, true, false, false, { dangerous: true })),
    c("bear", "Bear", "bear", T(false, true, false, false, { dangerous: true, big: true })),
    c("skunk", "Skunk", "skunk", T(false, true, false, false, { dangerous: true })),
    c("rabbit", "Rabbit", "rabbit", T(false, true, false, false, { food: true })),
    c("hatchet", "Hatchet", "hatchet", T(false, false, true, false, { metal: true })),
    c("plane", "Bush Plane", "plane", T(false, false, true, false, { big: true, metal: true, fly: true, water: true })),
    c("pack", "Survival Pack", "pack", T(false, false, true, false)),
    c("transmitter", "Transmitter", "transmitter", T(false, false, true, false, { metal: true })),
    c("rifle", "Rifle", "rifle", T(false, false, true, false, { metal: true, dangerous: true })),
    c("windbreaker", "Windbreaker", "windbreaker", T(false, false, true, false)),
    c("raft", "Raft", "raft", T(false, false, true, false, { water: true, big: true })),
    c("lake", "L-Shaped Lake", "lake", T(false, false, false, true, { water: true, big: true })),
    c("shelter", "Rock Shelter", "shelter", T(false, false, false, true, { big: true })),
    c("tornado", "Tornado", "tornado", T(false, false, false, true, { dangerous: true, big: true })),
    c("fire", "Campfire", "fire", T(false, false, true, false, { dangerous: true, holdable: false })),
    c("eggs", "Turtle Eggs", "eggs", T(false, false, true, false, { food: true })),
  ],
  drawCard(character) {
    return drawBookCard(character);
  },
};
