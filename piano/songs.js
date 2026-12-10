/* Piano Club songs
   Public-domain tunes with simple original arrangements for elementary piano.

   Each song has three levels:
     easy    right hand only, kept in one five-finger position when it can be
     medium  the melody plus a single-note left hand
     hard    the same melody with a two-note left hand (a chord on every bass note)

   Notes are written with bars(hand, beatsPerBar, [one string per bar]).
   A token is pitch:finger or pitch:finger:beats. Quarter note = 1.
   C3:5+E3:3:2 is a chord: both notes start together and last 2 beats.
   Pitch names may include # or b (F#4, Bb4).

   Right-hand C position, unless a song says otherwise: C4=1 D4=2 E4=3 F4=4 G4=5.
   Left-hand C position: C3=5 D3=4 E3=3 F3=2 G3=1.
   Add a song by pushing another makeSong(...) into SONGS, with a category of
   first, christmas, hawaii, classical, or sing.
*/
(function (root) {
  'use strict';

  var PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  function midi(name) {
    var m = /^([A-G])(#|b)?(-?\d+)$/.exec(name);
    if (!m) throw new Error('Bad pitch ' + name);
    var pc = PC[m[1]];
    if (m[2] === '#') pc += 1;
    if (m[2] === 'b') pc -= 1;
    return (Number(m[3]) + 1) * 12 + pc;
  }

  function line(hand, start, spec) {
    var out = [];
    var t = start;
    String(spec).trim().split(/\s+/).forEach(function (tok) {
      if (!tok) return;
      var pieces = tok.split('+');
      var dur = 1;
      var chord = pieces.map(function (p) {
        var bits = p.split(':');
        if (bits.length > 2) dur = Number(bits[2]);
        return { name: bits[0], p: midi(bits[0]), f: Number(bits[1]) };
      });
      chord.forEach(function (n) {
        out.push({
          t: Math.round(t * 1000) / 1000,
          p: n.p,
          d: dur,
          h: hand,
          f: n.f,
          name: n.name
        });
      });
      t += dur;
    });
    return out;
  }

  var defId = '';
  function bars(hand, meter, rows) {
    var out = [];
    rows.forEach(function (spec, i) {
      var part = line(hand, i * meter, spec);
      var end = i * meter;
      part.forEach(function (n) { if (n.t + n.d > end) end = n.t + n.d; });
      var span = Math.round((end - i * meter) * 1000) / 1000;
      if (Math.abs(span - meter) > 0.001) {
        throw new Error((defId || '') + ' ' + hand + ' bar ' + i + ' is ' + span + ' beats, not ' + meter + ' (' + spec + ')');
      }
      out = out.concat(part);
    });
    return out;
  }

  function clone(list) {
    return list.map(function (n) {
      return { t: n.t, p: n.p, d: n.d, h: n.h, f: n.f, name: n.name };
    });
  }

  function lhFinger(p) {
    if (p <= 49) return 5;
    if (p <= 51) return 4;
    if (p <= 54) return 3;
    if (p <= 56) return 2;
    return 1;
  }

  /* A diatonic third above a bass note, so Hard is the Medium bass plus a chord tone. */
  function withChord(notes) {
    var up = { 0: 4, 2: 5, 4: 7, 5: 9, 7: 11, 9: 12, 11: 14 };
    var extra = [];
    notes.forEach(function (n) {
      if (n.h !== 'L') return;
      var pc = ((n.p % 12) + 12) % 12;
      var p2 = n.p + (up[pc] - pc);
      if (p2 > 64) p2 -= 12;
      if (p2 < 48 || p2 === n.p) return;
      extra.push({ t: n.t, p: p2, d: n.d, h: 'L', f: lhFinger(p2), name: null });
    });
    return notes.concat(extra);
  }

  function makeSong(def) {
    return {
      id: def.id,
      title: def.title,
      category: def.category,
      bpm: def.bpm,
      meter: def.meter || 4,
      blurb: def.blurb,
      levels: {
        easy: { notes: clone(def.easy) },
        medium: { notes: clone(def.medium) },
        hard: { notes: clone(def.hard) }
      }
    };
  }

  function pack(def) {
    defId = def.id;
    var meter = def.meter || 4;
    var rh = bars('R', meter, def.rh);
    var easy = def.easyRh ? bars('R', meter, def.easyRh) : rh;
    var lh = bars('L', meter, def.lh);
    var hardLh = def.hardLh ? bars('L', meter, def.hardLh) : withChord(lh);
    return makeSong({
      id: def.id,
      title: def.title,
      category: def.category,
      bpm: def.bpm,
      meter: meter,
      blurb: def.blurb,
      easy: easy,
      medium: rh.concat(lh),
      hard: rh.concat(hardLh)
    });
  }

  var SONGS = [
    pack({
      id: 'buns',
      title: 'Hot Cross Buns',
      category: 'first',
      bpm: 92,
      blurb: 'Three notes to start: middle finger, pointer, thumb.',
      rh: ['E4:3 D4:2 C4:1:2', 'E4:3 D4:2 C4:1:2', 'C4:1 C4:1 C4:1 C4:1', 'D4:2 D4:2 D4:2 D4:2', 'E4:3 D4:2 C4:1:2'],
      lh: ['C3:5:4', 'C3:5:4', 'C3:5:2 C3:5:2', 'G3:1:4', 'C3:5:4']
    }),

    makeSong({
      id: 'mary',
      title: 'Mary Had a Little Lamb',
      category: 'first',
      bpm: 100,
      blurb: 'Short and bouncy. Fingers stay close to home.',
      easy: only(maryNotes(), 'R'),
      medium: maryNotes(),
      hard: only(maryNotes(), 'R').concat(withChord(only(maryNotes(), 'L')))
    }),

    makeSong({
      id: 'twinkle',
      title: 'Twinkle Twinkle Little Star',
      category: 'first',
      bpm: 88,
      blurb: 'A gentle first song. Pinky plays G and reaches up to A.',
      easy: only(twinkleNotes(), 'R'),
      medium: twinkleNotes(),
      hard: only(twinkleNotes(), 'R').concat(withChord(only(twinkleNotes(), 'L')))
    }),

    pack({
      id: 'row',
      title: 'Row, Row, Row Your Boat',
      category: 'first',
      bpm: 96,
      meter: 3,
      blurb: 'A round in 6/8. Row, row, row your boat.',
      rh: [
        'C4:1:0.5 C4:1:0.5 C4:1:0.5 D4:2:0.5 E4:3:1',
        'E4:3:0.5 D4:2:0.5 E4:3:0.5 F4:4:0.5 G4:5:1',
        'C4:1:0.5 C4:1:0.5 C4:1:0.5 G4:5:0.5 E4:3:0.5 E4:3:0.5',
        'G4:5:0.5 E4:3:0.5 D4:2:0.5 C4:1:1.5'
      ],
      lh: ['C3:5:1.5 G3:1:1.5', 'C3:5:1.5 G3:1:1.5', 'C3:5:1.5 E3:3:1.5', 'G3:1:1.5 C3:5:1.5']
    }),

    pack({
      id: 'frere',
      title: 'Frère Jacques',
      category: 'first',
      bpm: 92,
      blurb: 'A round. Play it once, then try it with a friend.',
      rh: [
        'C4:1 D4:2 E4:3 C4:1',
        'C4:1 D4:2 E4:3 C4:1',
        'E4:3 F4:4 G4:5:2',
        'E4:3 F4:4 G4:5:2',
        'G4:5:0.5 A4:5:0.5 G4:5:0.5 F4:4:0.5 E4:3:1 C4:1:1',
        'G4:5:0.5 A4:5:0.5 G4:5:0.5 F4:4:0.5 E4:3:1 C4:1:1',
        'C4:1 G3:1 C4:1:2',
        'C4:1 G3:1 C4:1:2'
      ],
      easyRh: [
        'C4:1 D4:2 E4:3 C4:1',
        'C4:1 D4:2 E4:3 C4:1',
        'E4:3 F4:4 G4:5:2',
        'E4:3 F4:4 G4:5:2',
        'G4:5:0.5 A4:5:0.5 G4:5:0.5 F4:4:0.5 E4:3:1 C4:1:1',
        'G4:5:0.5 A4:5:0.5 G4:5:0.5 F4:4:0.5 E4:3:1 C4:1:1',
        'C4:1 E4:3 C4:1:2',
        'C4:1 E4:3 C4:1:2'
      ],
      lh: ['C3:5:4', 'C3:5:4', 'C3:5:2 G3:1:2', 'C3:5:2 G3:1:2', 'C3:5:2 G3:1:2', 'C3:5:4', 'C3:5:2 G3:1:2', 'C3:5:4']
    }),

    pack({
      id: 'london',
      title: 'London Bridge',
      category: 'first',
      bpm: 100,
      blurb: 'London Bridge is falling down. Pinky reaches up to A.',
      rh: [
        'G4:5 A4:5 G4:5 F4:4',
        'E4:3 F4:4 G4:5:2',
        'D4:2 E4:3 F4:4 E4:3',
        'F4:4:2 G4:5:2',
        'G4:5 A4:5 G4:5 F4:4',
        'E4:3 F4:4 G4:5:2',
        'G4:5 E4:3 F4:4 D4:2',
        'C4:1:4'
      ],
      lh: ['C3:5:4', 'C3:5:2 G3:1:2', 'G3:1:4', 'C3:5:4', 'C3:5:4', 'C3:5:2 G3:1:2', 'G3:1:2 C3:5:2', 'C3:5:4']
    }),

    pack({
      id: 'macdonald',
      title: 'Old MacDonald',
      category: 'first',
      bpm: 104,
      blurb: 'Thumb sits on D. E-I-E-I-O!',
      rh: [
        'G4:4 G4:4 G4:4 D4:1',
        'E4:2 E4:2 D4:1:2',
        'B4:5 B4:5 A4:5 G4:4',
        'D4:1:4',
        'G4:4 G4:4 G4:4 D4:1',
        'E4:2 E4:2 D4:1:2',
        'B4:5 B4:5 A4:5 G4:4',
        'G4:4:4'
      ],
      lh: ['G3:1:4', 'G3:1:4', 'G3:1:4', 'D3:4:4', 'G3:1:4', 'G3:1:4', 'D3:4:4', 'G3:1:4']
    }),

    pack({
      id: 'birthday',
      title: 'Happy Birthday',
      category: 'first',
      bpm: 96,
      blurb: 'The birthday song in 3/4. Easy keeps the leap inside one hand.',
      meter: 3,
      rh: [
        'G4:1:1.5 G4:1:0.5 A4:2:1', 'G4:1 C5:4 B4:3', 'B4:3:3',
        'G4:1:1.5 G4:1:0.5 A4:2:1', 'G4:1 D5:5 C5:4', 'C5:4:3',
        'G4:1:1.5 G4:1:0.5 G5:5:1', 'E5:3 C5:4 B4:3', 'A4:2:3',
        'F5:4:1.5 F5:4:0.5 E5:3:1', 'C5:4 D5:5 C5:4', 'C5:4:3'
      ],
      easyRh: [
        'G4:1:1.5 G4:1:0.5 A4:2:1', 'G4:1 C5:4 B4:3', 'B4:3:3',
        'G4:1:1.5 G4:1:0.5 A4:2:1', 'G4:1 D5:5 C5:4', 'C5:4:3',
        'G4:1:1.5 G4:1:0.5 D5:5:1', 'B4:3 G4:1 A4:2', 'G4:1:3',
        'A4:2:1.5 A4:2:0.5 G4:1:1', 'C5:4 D5:5 C5:4', 'C5:4:3'
      ],
      lh: [
        'C3:5:3', 'C3:5:3', 'G3:1:3',
        'C3:5:3', 'G3:1:3', 'C3:5:3',
        'C3:5:3', 'C3:5:3', 'F3:2:3',
        'F3:2:3', 'G3:1:3', 'C3:5:3'
      ]
    }),

    makeSong({
      id: 'jingle',
      title: 'Jingle Bells',
      category: 'christmas',
      bpm: 112,
      blurb: 'The chorus. Thumb jumps down to C in the third measure.',
      easy: only(jingleNotes(), 'R'),
      medium: jingleNotes(),
      hard: only(jingleNotes(), 'R').concat(withChord(only(jingleNotes(), 'L')))
    }),

    pack({
      id: 'wish',
      title: 'We Wish You a Merry Christmas',
      category: 'christmas',
      bpm: 108,
      meter: 3,
      blurb: 'A Christmas waltz. Count one, two, three.',
      rh: [
        'G4:5 E4:3 F4:4', 'G4:5 A4:5 G4:5', 'F4:4 E4:3 D4:2', 'D4:2:3',
        'G4:5 E4:3 F4:4', 'G4:5 A4:5 G4:5', 'F4:4 E4:3 D4:2', 'D4:2:3',
        'G4:5 E4:3 F4:4', 'G4:5 A4:5 G4:5', 'D4:2 D4:2 E4:3', 'C4:1:3'
      ],
      lh: [
        'C3:5:3', 'C3:5:3', 'F3:2:3', 'G3:1:3',
        'C3:5:3', 'E3:3:3', 'F3:2:3', 'G3:1:3',
        'C3:5:3', 'C3:5:3', 'G3:1:3', 'C3:5:3'
      ]
    }),

    pack({
      id: 'deck',
      title: 'Deck the Halls',
      category: 'christmas',
      bpm: 112,
      blurb: 'Fa-la-la in C position. Every note is under one hand.',
      rh: [
        'G4:5 F4:4 E4:3 D4:2', 'C4:1 D4:2 E4:3 C4:1', 'D4:2 E4:3 F4:4 G4:5', 'A4:5 G4:5 F4:4 E4:3',
        'D4:2 C4:1 D4:2 E4:3', 'F4:4 E4:3 D4:2 C4:1', 'D4:2 E4:3 F4:4 D4:2', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'C3:5:4', 'C3:5:4', 'F3:2:4', 'G3:1:4', 'C3:5:4', 'G3:1:4', 'C3:5:4']
    }),

    pack({
      id: 'nicholas',
      title: 'Jolly Old St. Nicholas',
      category: 'christmas',
      bpm: 108,
      blurb: 'Lean your ear this way. Pinky reaches up to A.',
      rh: [
        'E4:3 E4:3 F4:4 G4:5', 'A4:5 G4:5 F4:4 E4:3', 'D4:2 E4:3 F4:4 G4:5', 'E4:3:2 D4:2:2',
        'E4:3 E4:3 F4:4 G4:5', 'A4:5 G4:5 F4:4 E4:3', 'D4:2 G4:5 E4:3 C4:1', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'C3:5:2 G3:1:2', 'G3:1:4', 'G3:1:4', 'C3:5:4', 'C3:5:2 G3:1:2', 'G3:1:2 C3:5:2', 'C3:5:4']
    }),

    pack({
      id: 'housetop',
      title: 'Up on the Housetop',
      category: 'christmas',
      bpm: 116,
      blurb: 'Reindeer pause. Click, click, click.',
      rh: [
        'C4:1 E4:3 G4:5 G4:5', 'A4:5 G4:5 E4:3 C4:1', 'F4:4 A4:5 G4:5 F4:4', 'E4:3:4',
        'D4:2 F4:4 E4:3 D4:2', 'C4:1 E4:3 G4:5 E4:3', 'D4:2 F4:4 E4:3 D4:2', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'C3:5:4', 'F3:2:4', 'C3:5:4', 'G3:1:4', 'C3:5:4', 'G3:1:4', 'C3:5:4']
    }),

    pack({
      id: 'joy',
      title: 'Joy to the World',
      category: 'christmas',
      bpm: 100,
      blurb: 'Medium walks down the C scale. Easy stays in C position.',
      rh: [
        'C5:5:2 B4:4:0.5 A4:3:0.5 G4:2:1', 'F4:1 E4:3 D4:2:2', 'C4:1:4', 'C4:1 G4:5 A4:5 B4:5',
        'C5:5:2 C5:5:2', 'B4:5 A4:5 G4:5 F4:4', 'E4:3 D4:2 C4:1:2', 'C4:1:4'
      ],
      easyRh: [
        'G4:5 F4:4 E4:3 D4:2', 'C4:1:2 D4:2 E4:3', 'F4:4 G4:5 A4:5 G4:5', 'F4:4:2 E4:3 D4:2',
        'C4:1 D4:2 E4:3 F4:4', 'G4:5 A4:5 G4:5 F4:4', 'E4:3 D4:2 C4:1:2', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'G3:1:4', 'C3:5:4', 'C3:5:2 G3:1:2', 'C3:5:4', 'G3:1:4', 'C3:5:4', 'C3:5:4']
    }),

    pack({
      id: 'tree',
      title: 'O Christmas Tree',
      category: 'christmas',
      bpm: 96,
      meter: 3,
      blurb: 'How lovely are your branches. Count in three.',
      rh: [
        'G4:5 G4:5 G4:5', 'E4:3:3', 'G4:5 G4:5 G4:5', 'E4:3:3',
        'G4:5 A4:5 G4:5', 'E4:3 C4:1 E4:3', 'D4:2 D4:2 D4:2', 'C4:1:3'
      ],
      lh: ['C3:5:3', 'C3:5:3', 'C3:5:3', 'C3:5:3', 'C3:5:3', 'C3:5:3', 'G3:1:3', 'C3:5:3']
    }),

    pack({
      id: 'twelve',
      title: 'The Twelve Days of Christmas',
      category: 'christmas',
      bpm: 100,
      blurb: 'A short version that keeps five golden rings.',
      rh: [
        'C4:1 D4:2 E4:3 F4:4', 'G4:5 E4:3 C4:1:2', 'E4:3 F4:4 G4:5:2', 'E4:3 D4:2 C4:1:2',
        'G4:5:2 G4:5:2', 'G4:5:2 E4:3 C4:1', 'E4:3 D4:2 C4:1:2', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'C3:5:4', 'C3:5:2 G3:1:2', 'C3:5:4', 'C3:5:4', 'C3:5:4', 'G3:1:2 C3:5:2', 'C3:5:4']
    }),

    pack({
      id: 'wassail',
      title: 'Here We Come A-Wassailing',
      category: 'christmas',
      bpm: 104,
      blurb: 'Among the leaves so green. Love and joy come to you.',
      rh: [
        'C4:1 C4:1 C4:1 G4:5', 'E4:3 D4:2 C4:1:2', 'G4:5 G4:5 G4:5 A4:5', 'C5:5 B4:4 A4:5 G4:5',
        'C4:1 E4:3 E4:3:2', 'D4:2 C4:1 G4:5:2', 'F4:4 G4:5 A4:5 B4:4', 'C5:5:4'
      ],
      easyRh: [
        'C4:1 C4:1 C4:1 G4:5', 'E4:3 D4:2 C4:1:2', 'G4:5 G4:5 G4:5 A4:5', 'G4:5 E4:3 D4:2 C4:1',
        'C4:1 E4:3 E4:3:2', 'D4:2 C4:1 G4:5:2', 'F4:4 G4:5 A4:5 G4:5', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'C3:5:4', 'G3:1:4', 'C3:5:4', 'C3:5:4', 'G3:1:4', 'F3:2:4', 'C3:5:4']
    }),

    pack({
      id: 'wenceslas',
      title: 'Good King Wenceslas',
      category: 'christmas',
      bpm: 96,
      blurb: 'Look out on the Feast of Stephen. Steady and proud.',
      rh: [
        'G4:4 G4:4 G4:4 E4:2', 'G4:4 A4:5 G4:4 E4:2', 'D4:1 D4:1 E4:2 F#4:3', 'G4:4:4',
        'G4:4 G4:4 G4:4 E4:2', 'G4:4 A4:5 B4:5 G4:4', 'A4:5 G4:4 E4:2 F#4:3', 'G4:4:4'
      ],
      lh: ['G3:1:4', 'C3:5:4', 'D3:4:4', 'G3:1:4', 'G3:1:4', 'G3:1:4', 'D3:4:4', 'G3:1:4']
    }),

    pack({
      id: 'manger',
      title: 'Away in a Manger',
      category: 'christmas',
      bpm: 84,
      meter: 3,
      blurb: 'A lullaby. Easy stays in C position; Medium reaches up to C.',
      rh: [
        'G4:5 A4:5 G4:5', 'E4:3:3', 'G4:5 A4:5 G4:5', 'E4:3:3',
        'C5:5 C5:5 G4:5', 'E4:3 D4:2 C4:1', 'A4:5 A4:5 G4:5', 'E4:3:3',
        'G4:5 A4:5 G4:5', 'E4:3:3', 'G4:5 A4:5 G4:5', 'E4:3:3',
        'C5:5 C5:5 B4:4', 'A4:5 G4:5 E4:3', 'D4:2 D4:2 C4:1', 'C4:1:3'
      ],
      easyRh: [
        'G4:5 A4:5 G4:5', 'E4:3:3', 'G4:5 A4:5 G4:5', 'E4:3:3',
        'E4:3 F4:4 G4:5', 'E4:3 D4:2 C4:1', 'A4:5 A4:5 G4:5', 'E4:3:3',
        'G4:5 A4:5 G4:5', 'E4:3:3', 'G4:5 A4:5 G4:5', 'E4:3:3',
        'G4:5 G4:5 A4:5', 'E4:3 D4:2 C4:1', 'D4:2 D4:2 C4:1', 'C4:1:3'
      ],
      lh: [
        'C3:5:3', 'C3:5:3', 'C3:5:3', 'G3:1:3',
        'C3:5:3', 'C3:5:3', 'F3:2:3', 'C3:5:3',
        'C3:5:3', 'C3:5:3', 'C3:5:3', 'G3:1:3',
        'C3:5:3', 'C3:5:3', 'G3:1:3', 'C3:5:3'
      ]
    }),

    pack({
      id: 'kings',
      title: 'We Three Kings',
      category: 'christmas',
      bpm: 92,
      meter: 3,
      blurb: 'Of Orient are. The verse is minor; the refrain lifts up.',
      rh: [
        'E4:5 E4:5 E4:5', 'B3:2:3', 'A3:1 B3:2 C4:3', 'B3:2:3',
        'E4:5 E4:5 E4:5', 'G4:5 F4:4 E4:5', 'D4:4 E4:5 F4:4', 'E4:5:3',
        'G4:5 G4:5 G4:5', 'C5:5 B4:4 A4:3', 'G4:5 A4:5 G4:5', 'E4:5:3'
      ],
      easyRh: [
        'E4:5 E4:5 E4:5', 'B3:2:3', 'A3:1 B3:2 C4:3', 'B3:2:3',
        'E4:5 E4:5 E4:5', 'G4:5 F4:4 E4:5', 'D4:4 E4:5 F4:4', 'E4:5:3',
        'G4:5 G4:5 G4:5', 'A4:5 G4:5 E4:3', 'G4:5 A4:5 G4:5', 'E4:5:3'
      ],
      lh: [
        'E3:3:3', 'E3:3:3', 'A3:1:3', 'E3:3:3',
        'E3:3:3', 'E3:3:3', 'B3:2:3', 'E3:3:3',
        'C3:5:3', 'C3:5:3', 'G3:1:3', 'C3:5:3'
      ]
    }),

    pack({
      id: 'aloha',
      title: 'Aloha ʻOe',
      category: 'hawaii',
      bpm: 84,
      blurb: 'Queen Liliʻuokalani’s farewell song, from 1878.',
      rh: [
        'E4:3 G4:5 C5:5 C5:5', 'B4:4 A4:3 G4:2 E4:1', 'G4:5 A4:5 G4:5 E4:3', 'D4:2:4',
        'C4:1 E4:3 G4:5 C5:5', 'B4:4 A4:3 G4:2 E4:1', 'D4:2 E4:3 D4:2 C4:1', 'C4:1:4'
      ],
      easyRh: [
        'E4:3 G4:5 G4:5 E4:3', 'G4:5 E4:3 D4:2 C4:1', 'E4:3 G4:5 G4:5 E4:3', 'D4:2:4',
        'C4:1 E4:3 G4:5 G4:5', 'G4:5 E4:3 D4:2 C4:1', 'D4:2 E4:3 D4:2 C4:1', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'G3:1:4', 'C3:5:4', 'G3:1:4', 'C3:5:4', 'G3:1:4', 'G3:1:2 C3:5:2', 'C3:5:4']
    }),

    pack({
      id: 'ponoi',
      title: 'Hawaiʻi Ponoʻī',
      category: 'hawaii',
      bpm: 80,
      blurb: 'Hawaiʻi’s state song. Henri Berger wrote the melody in 1874.',
      rh: [
        'C4:1 E4:3 G4:5 C5:5', 'A4:5 G4:5 E4:3 C4:1', 'D4:2 E4:3 F4:4 D4:2', 'C4:1:4',
        'E4:3 F4:4 G4:5 A4:5', 'G4:5 F4:4 E4:3 C4:1', 'D4:2 E4:3 D4:2 C4:1', 'C4:1:4'
      ],
      easyRh: [
        'C4:1 E4:3 G4:5 E4:3', 'A4:5 G4:5 E4:3 C4:1', 'D4:2 E4:3 F4:4 D4:2', 'C4:1:4',
        'E4:3 F4:4 G4:5 A4:5', 'G4:5 F4:4 E4:3 C4:1', 'D4:2 E4:3 D4:2 C4:1', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'C3:5:4', 'G3:1:4', 'C3:5:4', 'C3:5:4', 'C3:5:2 E3:3:2', 'G3:1:2 C3:5:2', 'C3:5:4']
    }),

    makeSong({
      id: 'ode',
      title: 'Ode to Joy',
      category: 'classical',
      bpm: 96,
      blurb: 'Beethoven’s famous tune. Stay in C position.',
      easy: only(odeNotes(), 'R'),
      medium: odeNotes(),
      hard: only(odeNotes(), 'R').concat(withChord(only(odeNotes(), 'L')))
    }),

    pack({
      id: 'elise',
      title: 'Für Elise',
      category: 'classical',
      bpm: 108,
      meter: 3,
      blurb: 'The famous opening. Thumb on A, and watch for D♯.',
      rh: [
        'E4:5 D#4:4 E4:5', 'D#4:4 E4:5 B3:2', 'D4:4 C4:3 A3:1', 'A3:1:3',
        'E4:5 D#4:4 E4:5', 'D#4:4 E4:5 B3:2', 'C4:3 E4:5 A4:5', 'B4:4:3'
      ],
      lh: ['E3:3:3', 'E3:3:3', 'A3:1:3', 'E3:3:3', 'E3:3:3', 'E3:3:3', 'A3:1:3', 'E3:3:3'],
      hardLh: [
        'A3:1+C4:2:3', 'E3:3+G3:1:3', 'A3:1+C4:2:3', 'A3:1+E3:3:3',
        'A3:1+C4:2:3', 'E3:3+G3:1:3', 'A3:1+C4:2:3', 'E3:3+G#3:4:3'
      ]
    }),

    pack({
      id: 'minuet',
      title: 'Minuet in G',
      category: 'classical',
      bpm: 96,
      meter: 3,
      blurb: 'Petzold’s dance, the one from the Bach notebook. Thumb on D, and F♯ belongs.',
      rh: [
        'D4:1 G4:4 A4:5', 'B4:5 A4:5 G4:4', 'A4:5 G4:4 F#4:3', 'G4:4:2 D4:1',
        'D4:1 G4:4 A4:5', 'B4:5 A4:5 G4:4', 'A4:5 B4:5 A4:5', 'G4:4:3'
      ],
      lh: ['G3:1:3', 'G3:1:3', 'D3:4:3', 'G3:1:3', 'G3:1:3', 'D3:4:3', 'D3:4:3', 'G3:1:3']
    }),

    pack({
      id: 'mountain',
      title: 'In the Hall of the Mountain King',
      category: 'classical',
      bpm: 100,
      blurb: 'Grieg’s troll march. Easy repeats the first idea; Medium climbs the hill.',
      rh: [
        'E4:1 F4:2 E4:1 F4:2', 'E4:1 F4:2 G4:3:2',
        'B4:1 C5:2 B4:1 C5:2', 'B4:1 C5:2 D5:3:2',
        'E4:1 F4:2 E4:1 F4:2', 'E4:1 F4:2 G4:3:2',
        'D5:3 C5:2 B4:1 A4:1', 'G4:3:4'
      ],
      easyRh: [
        'E4:1 F4:2 E4:1 F4:2', 'E4:1 F4:2 G4:3:2',
        'E4:1 F4:2 E4:1 F4:2', 'E4:1 F4:2 G4:3:2',
        'E4:1 F4:2 E4:1 F4:2', 'E4:1 F4:2 G4:3:2',
        'F4:2 E4:1 D4:2 C4:1', 'E4:1:4'
      ],
      lh: ['E3:3 C3:5 E3:3 C3:5', 'E3:3:1 C3:5:1 G3:1:2', 'E3:3 C3:5 E3:3 C3:5', 'E3:3:1 G3:1:3', 'E3:3 C3:5 E3:3 C3:5', 'E3:3:1 C3:5:1 G3:1:2', 'G3:1:4', 'E3:3:4'],
      hardLh: [
        'E3:3+G3:1 E3:3 F3:2 E3:3', 'E3:3+G3:1 E3:3 F3:2 G3:1',
        'E3:3+G3:1 G3:1 A3:1 B3:1', 'E3:3+G3:1:2 G3:1:2',
        'E3:3+G3:1 E3:3 F3:2 E3:3', 'C3:5+E3:3 E3:3 G3:1:2',
        'G3:1+B3:1 G3:1 F3:2 E3:3', 'E3:3+G3:1:4'
      ]
    }),

    pack({
      id: 'cancan',
      title: 'Can-Can',
      category: 'classical',
      bpm: 126,
      blurb: 'Offenbach’s galop. Easy stays under one hand; Medium reaches the high C.',
      rh: [
        'C5:5 A4:3 A4:3 A4:3', 'G4:5 F4:4 E4:3 D4:2', 'C4:1 E4:3 G4:5 E4:3', 'C4:1:4',
        'C5:5 A4:3 A4:3 A4:3', 'G4:5 F4:4 E4:3 D4:2', 'F4:4 E4:3 D4:2 C4:1', 'C4:1:4'
      ],
      easyRh: [
        'G4:5 E4:3 E4:3 E4:3', 'G4:5 F4:4 E4:3 D4:2', 'C4:1 E4:3 G4:5 E4:3', 'C4:1:4',
        'G4:5 E4:3 E4:3 E4:3', 'G4:5 F4:4 E4:3 D4:2', 'F4:4 E4:3 D4:2 C4:1', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'G3:1:4', 'C3:5:4', 'C3:5:4', 'C3:5:4', 'G3:1:4', 'G3:1:2 C3:5:2', 'C3:5:4']
    }),

    pack({
      id: 'william',
      title: 'William Tell Overture',
      category: 'classical',
      bpm: 132,
      blurb: 'The galloping finale. Easy stays on G; Medium adds the high C.',
      rh: [
        'G4:5 G4:5 G4:5 C5:5', 'E4:3 D4:2 C4:1:2', 'G4:5 G4:5 G4:5 C5:5', 'E4:3:2 D4:2 C4:1',
        'C4:1 E4:3 G4:5 G4:5', 'A4:5 G4:5 E4:3 C4:1', 'F4:4 E4:3 D4:2 C4:1', 'C4:1:4'
      ],
      easyRh: [
        'G4:5 G4:5 E4:3 C4:1', 'E4:3 D4:2 C4:1:2', 'G4:5 G4:5 E4:3 C4:1', 'E4:3:2 D4:2 C4:1',
        'C4:1 E4:3 G4:5 G4:5', 'A4:5 G4:5 E4:3 C4:1', 'F4:4 E4:3 D4:2 C4:1', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'G3:1:2 C3:5:2', 'C3:5:4', 'G3:1:2 C3:5:2', 'C3:5:4', 'C3:5:4', 'G3:1:2 C3:5:2', 'C3:5:4']
    }),

    pack({
      id: 'canon',
      title: 'Canon in D',
      category: 'classical',
      bpm: 88,
      blurb: 'Pachelbel’s bass, written in C so the fingers can stay close.',
      rh: [
        'G4:5 E4:3 G4:5 E4:3', 'D4:2 B4:5 G4:5 D4:2', 'C4:1 E4:3 A4:5 E4:3', 'B4:5 G4:5 E4:3 B4:5',
        'A4:5 F4:4 A4:5 F4:4', 'G4:5 E4:3 G4:5 C4:1', 'A4:5 F4:4 A4:5 F4:4', 'E4:3 G4:5 E4:3 C4:1'
      ],
      easyRh: [
        'E4:3 G4:5 E4:3 G4:5', 'D4:2 G4:5 D4:2 G4:5', 'C4:1 E4:3 A4:5 E4:3', 'G4:5 E4:3 G4:5 E4:3',
        'A4:5 F4:4 A4:5 F4:4', 'G4:5 E4:3 G4:5 C4:1', 'A4:5 F4:4 A4:5 F4:4', 'E4:3 G4:5 E4:3 C4:1'
      ],
      lh: ['C3:5:4', 'G3:1:4', 'A3:1:4', 'E3:3:4', 'F3:2:4', 'C3:5:4', 'F3:2:4', 'C3:5:4'],
      hardLh: [
        'C3:5 E3:3 G3:1 E3:3', 'G3:1 B3:2 D4:4 B3:2', 'A3:1 C4:2 E4:3 C4:2', 'E3:3 G3:1 B3:2 G3:1',
        'F3:2 A3:1 C4:2 A3:1', 'C3:5 E3:3 G3:1 E3:3', 'F3:2 A3:1 C4:2 A3:1', 'C3:5 E3:3 G3:1 C3:5'
      ]
    }),

    pack({
      id: 'saints',
      title: 'When the Saints Go Marching In',
      category: 'sing',
      bpm: 108,
      blurb: 'Oh when the saints. A marching tune in C position.',
      rh: [
        'C4:1 E4:3 F4:4 G4:5', 'C4:1 E4:3 F4:4 G4:5', 'C4:1 E4:3 F4:4 G4:5', 'E4:3 C4:1 E4:3 G4:5',
        'E4:3 E4:3 D4:2 C4:1', 'E4:3:2 G4:5:2', 'G4:5 F4:4 E4:3 D4:2', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'C3:5:4', 'C3:5:2 G3:1:2', 'C3:5:4', 'C3:5:2 G3:1:2', 'C3:5:4', 'G3:1:2 C3:5:2', 'C3:5:4']
    }),

    pack({
      id: 'yankee',
      title: 'Yankee Doodle',
      category: 'sing',
      bpm: 112,
      blurb: 'Stuck a feather in his cap. Mind the piggy and the A.',
      rh: [
        'C4:1 C4:1 D4:2 E4:3', 'C4:1 E4:3 D4:2:2', 'C4:1 C4:1 D4:2 E4:3', 'D4:2:2 C4:1:2',
        'C4:1 E4:3 G4:5 G4:5', 'A4:5 G4:5 F4:4 E4:3', 'F4:4 A4:5 G4:5 F4:4', 'E4:3 D4:2 C4:1:2'
      ],
      lh: ['C3:5:4', 'C3:5:2 G3:1:2', 'C3:5:4', 'G3:1:2 C3:5:2', 'C3:5:4', 'C3:5:4', 'F3:2:4', 'C3:5:2 G3:1:2']
    }),

    pack({
      id: 'susanna',
      title: 'Oh! Susanna',
      category: 'sing',
      bpm: 112,
      blurb: 'I come from Alabama. Banjo on my knee.',
      rh: [
        'C4:1 D4:2 E4:3 G4:5', 'G4:5 E4:3 C4:1:2', 'D4:2 E4:3 G4:5 E4:3', 'D4:2:4',
        'C4:1 D4:2 E4:3 G4:5', 'G4:5 E4:3 C4:1:2', 'D4:2 D4:2 E4:3 D4:2', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'G3:1:2 C3:5:2', 'G3:1:4', 'G3:1:4', 'C3:5:4', 'G3:1:2 C3:5:2', 'G3:1:4', 'C3:5:4']
    }),

    pack({
      id: 'weasel',
      title: 'Pop Goes the Weasel',
      category: 'sing',
      bpm: 116,
      blurb: 'All around the cobbler’s bench. Easy skips the high C.',
      rh: [
        'C4:1 E4:3 G4:5 C5:5', 'A4:5 G4:5 F4:4 E4:3', 'C4:1 E4:3 G4:5 C5:5', 'A4:5 G4:5 E4:3 C4:1',
        'D4:2 F4:4 A4:5 A4:5', 'G4:5 F4:4 E4:3 D4:2', 'F4:4 E4:3 D4:2 G4:5', 'C4:1:4'
      ],
      easyRh: [
        'C4:1 E4:3 G4:5 G4:5', 'A4:5 G4:5 F4:4 E4:3', 'C4:1 E4:3 G4:5 G4:5', 'A4:5 G4:5 E4:3 C4:1',
        'D4:2 F4:4 A4:5 A4:5', 'G4:5 F4:4 E4:3 D4:2', 'F4:4 E4:3 D4:2 G4:5', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'C3:5:4', 'C3:5:4', 'C3:5:4', 'G3:1:4', 'G3:1:4', 'G3:1:2 C3:5:2', 'C3:5:4']
    }),

    pack({
      id: 'spider',
      title: 'The Itsy Bitsy Spider',
      category: 'sing',
      bpm: 100,
      blurb: 'Up the water spout, then back down again.',
      rh: [
        'C4:1 C4:1 C4:1 D4:2', 'E4:3:2 E4:3:2', 'D4:2 C4:1 D4:2 E4:3', 'C4:1:4',
        'E4:3 E4:3 F4:4 G4:5', 'E4:3:2 C4:1:2', 'D4:2 E4:3 D4:2 C4:1', 'C4:1:4'
      ],
      lh: ['C3:5:4', 'C3:5:4', 'G3:1:2 C3:5:2', 'C3:5:4', 'C3:5:2 G3:1:2', 'C3:5:4', 'G3:1:2 C3:5:2', 'C3:5:4']
    })
  ];

  function only(notes, hand) {
    return notes.filter(function (n) { return n.h === hand; });
  }

  function twinkleNotes() {
    return [].concat(
      line('R', 0, 'C4:1 C4:1 G4:5 G4:5 A4:5 A4:5 G4:5:2'),
      line('R', 8, 'F4:4 F4:4 E4:3 E4:3 D4:2 D4:2 C4:1:2'),
      line('R', 16, 'G4:5 G4:5 F4:4 F4:4 E4:3 E4:3 D4:2:2'),
      line('R', 24, 'G4:5 G4:5 F4:4 F4:4 E4:3 E4:3 D4:2:2'),
      line('R', 32, 'C4:1 C4:1 G4:5 G4:5 A4:5 A4:5 G4:5:2'),
      line('R', 40, 'F4:4 F4:4 E4:3 E4:3 D4:2 D4:2 C4:1:2'),
      line('L', 0, 'C3:5:2 G3:1:2 C3:5:2 G3:1:2'),
      line('L', 8, 'F3:2:2 F3:2:2 C3:5:2 C3:5:2'),
      line('L', 16, 'C3:5:2 C3:5:2 G3:1:2 G3:1:2'),
      line('L', 24, 'C3:5:2 C3:5:2 G3:1:2 G3:1:2'),
      line('L', 32, 'C3:5:2 G3:1:2 C3:5:2 G3:1:2'),
      line('L', 40, 'F3:2:2 F3:2:2 C3:5:2 C3:5:2')
    );
  }

  function odeNotes() {
    return [].concat(
      line('R', 0, 'E4:3 E4:3 F4:4 G4:5'),
      line('R', 4, 'G4:5 F4:4 E4:3 D4:2'),
      line('R', 8, 'C4:1 C4:1 D4:2 E4:3'),
      line('R', 12, 'E4:3:1.5 D4:2:0.5 D4:2:2'),
      line('R', 16, 'E4:3 E4:3 F4:4 G4:5'),
      line('R', 20, 'G4:5 F4:4 E4:3 D4:2'),
      line('R', 24, 'C4:1 C4:1 D4:2 E4:3'),
      line('R', 28, 'D4:2:1.5 C4:1:0.5 C4:1:2'),
      line('L', 0, 'C3:5:2 E3:3:2'),
      line('L', 4, 'G3:1:2 G3:1:2'),
      line('L', 8, 'C3:5:2 E3:3:2'),
      line('L', 12, 'G3:1:2 D3:4:2'),
      line('L', 16, 'C3:5:2 E3:3:2'),
      line('L', 20, 'G3:1:2 G3:1:2'),
      line('L', 24, 'C3:5:2 E3:3:2'),
      line('L', 28, 'G3:1:2 C3:5:2')
    );
  }

  function maryNotes() {
    return [].concat(
      line('R', 0, 'E4:3 D4:2 C4:1 D4:2'),
      line('R', 4, 'E4:3 E4:3 E4:3:2'),
      line('R', 8, 'D4:2 D4:2 D4:2:2'),
      line('R', 12, 'E4:3 G4:5 G4:5:2'),
      line('R', 16, 'E4:3 D4:2 C4:1 D4:2'),
      line('R', 20, 'E4:3 E4:3 E4:3 E4:3'),
      line('R', 24, 'D4:2 D4:2 E4:3 D4:2'),
      line('R', 28, 'C4:1:4'),
      line('L', 0, 'C3:5:2 G3:1:2'),
      line('L', 4, 'C3:5:4'),
      line('L', 8, 'C3:5:2 G3:1:2'),
      line('L', 12, 'C3:5:4'),
      line('L', 16, 'C3:5:2 G3:1:2'),
      line('L', 20, 'C3:5:4'),
      line('L', 24, 'G3:1:2 G3:1:2'),
      line('L', 28, 'C3:5:4')
    );
  }

  function jingleNotes() {
    return [].concat(
      line('R', 0, 'E4:3 E4:3 E4:3:2'),
      line('R', 4, 'E4:3 E4:3 E4:3:2'),
      line('R', 8, 'E4:3 G4:5 C4:1 D4:2'),
      line('R', 12, 'E4:3:4'),
      line('R', 16, 'F4:4 F4:4 F4:4 F4:4'),
      line('R', 20, 'F4:4 E4:3 E4:3 E4:3'),
      line('R', 24, 'E4:3 D4:2 D4:2 E4:3'),
      line('R', 28, 'D4:2:2 G4:5:2'),
      line('R', 32, 'E4:3 E4:3 E4:3:2'),
      line('R', 36, 'E4:3 E4:3 E4:3:2'),
      line('R', 40, 'E4:3 G4:5 C4:1 D4:2'),
      line('R', 44, 'E4:3:4'),
      line('R', 48, 'F4:4 F4:4 F4:4 F4:4'),
      line('R', 52, 'F4:4 E4:3 E4:3 E4:3'),
      line('R', 56, 'G4:5 G4:5 F4:4 D4:2'),
      line('R', 60, 'C4:1:4'),
      line('L', 0, 'C3:5:2 G3:1:2'),
      line('L', 4, 'C3:5:2 G3:1:2'),
      line('L', 8, 'C3:5:2 E3:3:2'),
      line('L', 12, 'C3:5:4'),
      line('L', 16, 'F3:2:2 F3:2:2'),
      line('L', 20, 'C3:5:2 E3:3:2'),
      line('L', 24, 'G3:1:2 G3:1:2'),
      line('L', 28, 'G3:1:2 D3:4:2'),
      line('L', 32, 'C3:5:2 G3:1:2'),
      line('L', 36, 'C3:5:2 G3:1:2'),
      line('L', 40, 'C3:5:2 E3:3:2'),
      line('L', 44, 'C3:5:4'),
      line('L', 48, 'F3:2:2 F3:2:2'),
      line('L', 52, 'C3:5:2 E3:3:2'),
      line('L', 56, 'G3:1:2 G3:1:2'),
      line('L', 60, 'C3:5:4')
    );
  }

  root.PIANO_SONGS = SONGS;
})(typeof window !== 'undefined' ? window : globalThis);
