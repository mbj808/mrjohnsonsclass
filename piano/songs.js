/* Piano Club songs
   Public-domain tunes with simple original arrangements for elementary piano.
   Right hand sits in C position (thumb on middle C). Left hand sits in C position
   with pinky on C3 and thumb on G3.

   To add a song, append one object to SONGS. Notes are written with line():
     line('R', startBeat, 'E4:3 E4:3 F4:4 G4:5:2')
   Each token is pitch:finger or pitch:finger:beats.
     pitch   scientific name, C4 = middle C
     finger  1 thumb … 5 pinky
     beats   quarter note = 1 (default), half = 2, whole = 4
   Hands are separate lists so a left-hand note can share a beat with the melody.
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
      var bits = tok.split(':');
      var dur = bits.length > 2 ? Number(bits[2]) : 1;
      out.push({
        t: Math.round(t * 1000) / 1000,
        p: midi(bits[0]),
        d: dur,
        h: hand,
        f: Number(bits[1])
      });
      t += dur;
    });
    return out;
  }

  var SONGS = [
    {
      id: 'twinkle',
      title: 'Twinkle Twinkle Little Star',
      bpm: 88,
      meter: 4,
      blurb: 'A gentle first song. Pinky plays G and reaches up to A.',
      notes: [].concat(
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
      )
    },
    {
      id: 'ode',
      title: 'Ode to Joy',
      bpm: 96,
      meter: 4,
      blurb: 'Beethoven’s famous tune. Stay in C position.',
      notes: [].concat(
        line('R', 0, 'E4:3 E4:3 F4:4 G4:5'),
        line('R', 4, 'G4:5 F4:4 E4:3 D4:2'),
        line('R', 8, 'C4:1 C4:1 D4:2 E4:3'),
        line('R', 12, 'E4:3 D4:2 D4:2:2'),
        line('R', 16, 'E4:3 E4:3 F4:4 G4:5'),
        line('R', 20, 'G4:5 F4:4 E4:3 D4:2'),
        line('R', 24, 'C4:1 C4:1 D4:2 E4:3'),
        line('R', 28, 'D4:2 C4:1 C4:1:2'),
        line('L', 0, 'C3:5:2 E3:3:2'),
        line('L', 4, 'G3:1:2 G3:1:2'),
        line('L', 8, 'C3:5:2 E3:3:2'),
        line('L', 12, 'G3:1:2 D3:4:2'),
        line('L', 16, 'C3:5:2 E3:3:2'),
        line('L', 20, 'G3:1:2 G3:1:2'),
        line('L', 24, 'C3:5:2 E3:3:2'),
        line('L', 28, 'G3:1:2 C3:5:2')
      )
    },
    {
      id: 'mary',
      title: 'Mary Had a Little Lamb',
      bpm: 100,
      meter: 4,
      blurb: 'Short and bouncy. Fingers stay close to home.',
      notes: [].concat(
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
      )
    },
    {
      id: 'jingle',
      title: 'Jingle Bells',
      bpm: 112,
      meter: 4,
      blurb: 'The chorus. Thumb jumps down to C in the third measure.',
      notes: [].concat(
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
      )
    }
  ];

  root.PIANO_SONGS = SONGS;
})(typeof window !== 'undefined' ? window : globalThis);
